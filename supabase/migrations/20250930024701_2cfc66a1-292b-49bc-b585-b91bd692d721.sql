-- ==========================================
-- Corrección de Vistas con Privilegios Elevados
-- ==========================================

-- Eliminar las vistas existentes
DROP VIEW IF EXISTS v_votes_aggregated CASCADE;
DROP VIEW IF EXISTS v_poll_results_by_country CASCADE;
DROP VIEW IF EXISTS v_poll_winner_by_country CASCADE;
DROP VIEW IF EXISTS v_poll_winner_by_us_state CASCADE;

-- Recrear v_votes_aggregated
CREATE VIEW v_votes_aggregated AS
SELECT 
  v.poll_id,
  v.option_id,
  DATE(v.created_at) as vote_date,
  v.country_code,
  v.country,
  v.state_code,
  v.city as city_aggregated,
  COUNT(*) as votes_by_country
FROM votes v
GROUP BY 
  v.poll_id, 
  v.option_id, 
  DATE(v.created_at),
  v.country_code,
  v.country,
  v.state_code,
  v.city;

-- Recrear v_poll_results_by_country
CREATE VIEW v_poll_results_by_country AS
SELECT 
  v.poll_id,
  v.option_id,
  po.text as option_text,
  v.country_code,
  COUNT(*) as votes
FROM votes v
JOIN poll_options po ON po.id = v.option_id
WHERE v.country_code IS NOT NULL
GROUP BY v.poll_id, v.option_id, po.text, v.country_code;

-- Recrear v_poll_winner_by_country
CREATE VIEW v_poll_winner_by_country AS
WITH country_votes AS (
  SELECT 
    v.poll_id,
    v.country_code,
    v.option_id,
    po.text as option_text,
    COUNT(*) as votes
  FROM votes v
  JOIN poll_options po ON po.id = v.option_id
  WHERE v.country_code IS NOT NULL
  GROUP BY v.poll_id, v.country_code, v.option_id, po.text
),
country_totals AS (
  SELECT 
    poll_id,
    country_code,
    SUM(votes) as total_votes
  FROM country_votes
  GROUP BY poll_id, country_code
),
ranked_options AS (
  SELECT 
    cv.*,
    ct.total_votes,
    ROW_NUMBER() OVER (PARTITION BY cv.poll_id, cv.country_code ORDER BY cv.votes DESC) as rank
  FROM country_votes cv
  JOIN country_totals ct ON cv.poll_id = ct.poll_id AND cv.country_code = ct.country_code
)
SELECT 
  poll_id,
  country_code,
  option_id as winner_option_id,
  option_text as winner_option_text,
  votes as winner_votes,
  total_votes,
  ROUND((votes::numeric / total_votes::numeric) * 100, 2) as winner_pct
FROM ranked_options
WHERE rank = 1;

-- Recrear v_poll_winner_by_us_state
CREATE VIEW v_poll_winner_by_us_state AS
WITH state_votes AS (
  SELECT 
    v.poll_id,
    v.state_code,
    v.option_id,
    po.text as option_text,
    COUNT(*) as votes
  FROM votes v
  JOIN poll_options po ON po.id = v.option_id
  WHERE v.country_code = 'US' AND v.state_code IS NOT NULL
  GROUP BY v.poll_id, v.state_code, v.option_id, po.text
),
state_totals AS (
  SELECT 
    poll_id,
    state_code,
    SUM(votes) as total_votes
  FROM state_votes
  GROUP BY poll_id, state_code
),
ranked_options AS (
  SELECT 
    sv.*,
    st.total_votes,
    ROW_NUMBER() OVER (PARTITION BY sv.poll_id, sv.state_code ORDER BY sv.votes DESC) as rank
  FROM state_votes sv
  JOIN state_totals st ON sv.poll_id = st.poll_id AND sv.state_code = st.state_code
)
SELECT 
  poll_id,
  state_code,
  option_id as winner_option_id,
  option_text as winner_option_text,
  votes as winner_votes,
  total_votes,
  ROUND((votes::numeric / total_votes::numeric) * 100, 2) as winner_pct
FROM ranked_options
WHERE rank = 1;

-- Otorgar permisos explícitos a las vistas
GRANT SELECT ON v_votes_aggregated TO anon, authenticated;
GRANT SELECT ON v_poll_results_by_country TO anon, authenticated;
GRANT SELECT ON v_poll_winner_by_country TO anon, authenticated;
GRANT SELECT ON v_poll_winner_by_us_state TO anon, authenticated;

-- ==========================================
-- Asegurar que todas las funciones SECURITY DEFINER
-- tengan search_path configurado
-- ==========================================

-- Verificar y actualizar funciones críticas
CREATE OR REPLACE FUNCTION public.fn_poll_choropleth_geojson(p_poll_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.fn_poll_region_details(p_poll_id uuid, p_region_code text, p_is_us_state boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_result JSONB;
  v_region_name TEXT;
  v_total_votes INTEGER;
BEGIN
  -- Get region name
  IF p_is_us_state THEN
    SELECT name INTO v_region_name
    FROM public.us_states
    WHERE state_abbr = p_region_code;
  ELSE
    SELECT name INTO v_region_name
    FROM public.world_countries
    WHERE iso_a2 = p_region_code;
  END IF;

  -- Count total votes in region
  SELECT COUNT(*) INTO v_total_votes
  FROM public.votes
  WHERE poll_id = p_poll_id
    AND (
      (p_is_us_state AND state_code = p_region_code) OR
      (NOT p_is_us_state AND country_code = p_region_code)
    );

  -- Build detailed results
  SELECT jsonb_build_object(
    'region_code', p_region_code,
    'region_name', COALESCE(v_region_name, p_region_code),
    'is_us_state', p_is_us_state,
    'total_votes', v_total_votes,
    'options', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'option_id', po.id,
            'option_text', po.text,
            'option_image', po.image_url,
            'votes', COALESCE(vote_counts.count, 0),
            'percentage', CASE 
              WHEN v_total_votes > 0 THEN ROUND((COALESCE(vote_counts.count, 0)::NUMERIC / v_total_votes::NUMERIC) * 100, 2)
              ELSE 0
            END
          )
          ORDER BY COALESCE(vote_counts.count, 0) DESC
        )
        FROM public.poll_options po
        LEFT JOIN (
          SELECT option_id, COUNT(*) as count
          FROM public.votes
          WHERE poll_id = p_poll_id
            AND (
              (p_is_us_state AND state_code = p_region_code) OR
              (NOT p_is_us_state AND country_code = p_region_code)
            )
          GROUP BY option_id
        ) vote_counts ON vote_counts.option_id = po.id
        WHERE po.poll_id = p_poll_id
      ),
      '[]'::jsonb
    )
  ) INTO v_result;

  RETURN v_result;
END;
$function$;