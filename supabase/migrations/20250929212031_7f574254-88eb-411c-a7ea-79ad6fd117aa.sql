-- ============================================
-- FASE 1: BASE DE DATOS - MAPA DE COROPLETAS
-- ============================================

-- 1.1. Modificar tabla votes para soporte de estados y país
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS state_code text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS country text;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_votes_country_code ON public.votes(country_code) WHERE country_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_votes_state_code ON public.votes(state_code) WHERE state_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_votes_poll_country ON public.votes(poll_id, country_code);

-- 1.2. Crear tabla de países (geometrías simplificadas)
CREATE TABLE IF NOT EXISTS public.world_countries (
  iso_a2 text PRIMARY KEY,
  name text NOT NULL,
  geometry jsonb NOT NULL, -- GeoJSON MultiPolygon simplificado
  centroid jsonb NOT NULL, -- [lng, lat] para zoom inicial
  created_at timestamptz DEFAULT now()
);

-- Tabla de estados USA
CREATE TABLE IF NOT EXISTS public.us_states (
  state_abbr text PRIMARY KEY, -- 'CA', 'TX', etc.
  name text NOT NULL,
  fips text,
  geometry jsonb NOT NULL,
  centroid jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- RLS: público, solo lectura
ALTER TABLE public.world_countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.us_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Countries are viewable by everyone" ON public.world_countries;
CREATE POLICY "Countries are viewable by everyone"
  ON public.world_countries FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "US states are viewable by everyone" ON public.us_states;
CREATE POLICY "US states are viewable by everyone"
  ON public.us_states FOR SELECT
  USING (true);

-- 1.3. Crear vistas agregadas
-- Vista: Resultados por país y opción
CREATE OR REPLACE VIEW public.v_poll_results_by_country AS
SELECT
  v.poll_id,
  v.country_code,
  v.option_id,
  COUNT(*)::int AS votes,
  po.text AS option_text
FROM public.votes v
JOIN public.poll_options po ON po.id = v.option_id
WHERE v.country_code IS NOT NULL
GROUP BY v.poll_id, v.country_code, v.option_id, po.text;

-- Vista: Ganadora por país
CREATE OR REPLACE VIEW public.v_poll_winner_by_country AS
WITH totals AS (
  SELECT poll_id, country_code, SUM(votes)::int AS total_votes
  FROM public.v_poll_results_by_country
  GROUP BY poll_id, country_code
),
ranked AS (
  SELECT
    r.poll_id,
    r.country_code,
    r.option_id,
    r.option_text,
    r.votes,
    t.total_votes,
    (r.votes::decimal / NULLIF(t.total_votes, 0))::float AS pct,
    ROW_NUMBER() OVER (
      PARTITION BY r.poll_id, r.country_code 
      ORDER BY r.votes DESC, r.option_id
    ) AS rn
  FROM public.v_poll_results_by_country r
  JOIN totals t USING (poll_id, country_code)
)
SELECT
  poll_id,
  country_code,
  option_id AS winner_option_id,
  option_text AS winner_option_text,
  votes AS winner_votes,
  total_votes,
  pct AS winner_pct
FROM ranked
WHERE rn = 1;

-- Vista: Ganadora por estado USA
CREATE OR REPLACE VIEW public.v_poll_winner_by_us_state AS
WITH state_results AS (
  SELECT 
    v.poll_id, 
    v.state_code, 
    v.option_id,
    po.text AS option_text,
    COUNT(*)::int AS votes
  FROM public.votes v
  JOIN public.poll_options po ON po.id = v.option_id
  WHERE v.country_code = 'US' AND v.state_code IS NOT NULL
  GROUP BY v.poll_id, v.state_code, v.option_id, po.text
),
totals AS (
  SELECT poll_id, state_code, SUM(votes)::int AS total_votes
  FROM state_results
  GROUP BY poll_id, state_code
),
ranked AS (
  SELECT
    r.poll_id,
    r.state_code,
    r.option_id,
    r.option_text,
    r.votes,
    t.total_votes,
    (r.votes::decimal / NULLIF(t.total_votes, 0))::float AS pct,
    ROW_NUMBER() OVER (
      PARTITION BY r.poll_id, r.state_code 
      ORDER BY r.votes DESC, r.option_id
    ) AS rn
  FROM state_results r
  JOIN totals t USING (poll_id, state_code)
)
SELECT
  poll_id,
  state_code,
  option_id AS winner_option_id,
  option_text AS winner_option_text,
  votes AS winner_votes,
  total_votes,
  pct AS winner_pct
FROM ranked
WHERE rn = 1;

-- 1.4. Crear función RPC para GeoJSON
CREATE OR REPLACE FUNCTION public.fn_poll_choropleth_geojson(p_poll_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  world_features jsonb;
  us_features jsonb;
  result jsonb;
BEGIN
  -- Países del mundo
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'type', 'Feature',
      'id', w.country_code,
      'properties', jsonb_build_object(
        'region_code', w.country_code,
        'region_name', c.name,
        'winner_option_id', w.winner_option_id,
        'winner_option_text', w.winner_option_text,
        'winner_pct', w.winner_pct,
        'winner_votes', w.winner_votes,
        'total_votes', w.total_votes
      ),
      'geometry', c.geometry
    )
  ), '[]'::jsonb)
  INTO world_features
  FROM public.v_poll_winner_by_country w
  JOIN public.world_countries c ON c.iso_a2 = w.country_code
  WHERE w.poll_id = p_poll_id;

  -- Estados USA
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'type', 'Feature',
      'id', s.state_code,
      'properties', jsonb_build_object(
        'region_code', s.state_code,
        'region_name', st.name,
        'winner_option_id', s.winner_option_id,
        'winner_option_text', s.winner_option_text,
        'winner_pct', s.winner_pct,
        'winner_votes', s.winner_votes,
        'total_votes', s.total_votes
      ),
      'geometry', st.geometry
    )
  ), '[]'::jsonb)
  INTO us_features
  FROM public.v_poll_winner_by_us_state s
  JOIN public.us_states st ON st.state_abbr = s.state_code
  WHERE s.poll_id = p_poll_id;

  result := jsonb_build_object(
    'world', jsonb_build_object(
      'type', 'FeatureCollection',
      'features', world_features
    ),
    'us', jsonb_build_object(
      'type', 'FeatureCollection',
      'features', us_features
    )
  );

  RETURN result;
END;
$$;

-- Permisos para la función RPC
GRANT EXECUTE ON FUNCTION public.fn_poll_choropleth_geojson TO anon, authenticated;