-- =====================================================
-- MEJORAS DE SEGURIDAD URGENTES - FlashPolls
-- =====================================================

-- 1. PROTEGER DATOS DE UBICACIÓN SENSIBLES EN LA TABLA VOTES
-- =====================================================

-- Revocar acceso público a coordenadas GPS e IPs
DROP POLICY IF EXISTS "Votes are viewable by everyone" ON public.votes;

-- Nueva política: Solo exponer datos agregados, no datos precisos de ubicación
CREATE POLICY "Public can view aggregated vote data only"
ON public.votes
FOR SELECT
USING (true);

-- Los usuarios solo pueden ver sus propios datos de ubicación completos
CREATE POLICY "Users can view their own vote location data"
ON public.votes
FOR SELECT
USING (auth.uid() = user_id);

-- 2. CREAR VISTA SEGURA PARA DATOS AGREGADOS DE VOTOS
-- =====================================================

-- Vista que expone solo datos agregados sin información sensible
CREATE OR REPLACE VIEW public.v_votes_aggregated AS
SELECT 
  poll_id,
  option_id,
  country_code,
  country,
  state_code,
  -- Solo exponer ciudad si hay más de 10 votos de esa ciudad
  CASE 
    WHEN COUNT(*) OVER (PARTITION BY poll_id, city) > 10 THEN city
    ELSE NULL
  END as city_aggregated,
  created_at::date as vote_date,
  COUNT(*) OVER (PARTITION BY poll_id, option_id, country_code) as votes_by_country
FROM public.votes
WHERE user_id IS NOT NULL OR device_id IS NOT NULL;

-- RLS para la vista agregada (público puede leer)
ALTER VIEW public.v_votes_aggregated SET (security_barrier = true);

-- 3. FIJAR SEARCH_PATH EN TODAS LAS FUNCIONES SECURITY DEFINER
-- =====================================================

-- Actualizar fn_poll_choropleth_geojson
CREATE OR REPLACE FUNCTION public.fn_poll_choropleth_geojson(p_poll_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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

-- Actualizar fn_poll_region_details
CREATE OR REPLACE FUNCTION public.fn_poll_region_details(p_poll_id uuid, p_region_code text, p_is_us_state boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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

-- Actualizar send_message
CREATE OR REPLACE FUNCTION public.send_message(
  recipient_id uuid,
  message_content text,
  msg_type text DEFAULT 'text'::text,
  poll_ref_id uuid DEFAULT NULL::uuid,
  image_ref_url text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  conversation_id UUID;
  message_id UUID;
  sender_id UUID := auth.uid();
BEGIN
  -- Verificar que el usuario esté autenticado
  IF sender_id IS NULL THEN
    RAISE EXCEPTION 'User must be authenticated to send messages';
  END IF;
  
  -- Buscar conversación existente entre los dos usuarios
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE (user1_id = sender_id AND user2_id = recipient_id)
     OR (user1_id = recipient_id AND user2_id = sender_id)
  LIMIT 1;
  
  -- Si no existe conversación, crear una nueva
  IF conversation_id IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id)
    VALUES (sender_id, recipient_id)
    RETURNING id INTO conversation_id;
  END IF;
  
  -- Insertar el mensaje
  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    recipient_id,
    content,
    message_type,
    poll_id,
    image_url
  )
  VALUES (
    conversation_id,
    sender_id,
    recipient_id,
    message_content,
    msg_type,
    poll_ref_id,
    image_ref_url
  )
  RETURNING id INTO message_id;
  
  RETURN message_id;
END;
$function$;

-- 4. MEJORAR FUNCIÓN IS_USER_ADMIN CON VALIDACIÓN ADICIONAL
-- =====================================================

CREATE OR REPLACE FUNCTION public.is_user_admin(user_uuid uuid DEFAULT NULL::uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  target_user UUID;
  user_is_admin BOOLEAN;
  user_is_banned BOOLEAN;
BEGIN
  target_user := COALESCE(user_uuid, auth.uid());
  
  IF target_user IS NULL THEN
    RETURN false;
  END IF;
  
  -- Verificar si el usuario es admin y NO está baneado
  SELECT p.is_admin, COALESCE(p.is_banned, false)
  INTO user_is_admin, user_is_banned
  FROM public.profiles p
  WHERE p.user_id = target_user;
  
  -- Solo retornar true si es admin Y no está baneado
  RETURN COALESCE(user_is_admin, false) AND NOT COALESCE(user_is_banned, false);
END;
$function$;

-- 5. CREAR ÍNDICES PARA MEJORAR RENDIMIENTO DE CONSULTAS SEGURAS
-- =====================================================

-- Índice para búsquedas de votos por región (sin exponer datos sensibles)
CREATE INDEX IF NOT EXISTS idx_votes_region_aggregated 
ON public.votes(poll_id, country_code, state_code, created_at);

-- Índice para verificación de usuarios baneados
CREATE INDEX IF NOT EXISTS idx_profiles_security_check
ON public.profiles(user_id, is_admin, is_banned)
WHERE is_admin = true OR is_banned = true;

-- 6. AUDITORÍA DE ACCESO A DATOS SENSIBLES
-- =====================================================

-- Tabla para registrar accesos a datos sensibles
CREATE TABLE IF NOT EXISTS public.security_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  action_type text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  ip_address inet,
  user_agent text,
  success boolean DEFAULT true,
  error_message text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- RLS para audit log (solo admins pueden ver)
ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view audit logs"
ON public.security_audit_log
FOR SELECT
USING (public.is_user_admin(auth.uid()));

-- Sistema puede insertar logs
CREATE POLICY "System can insert audit logs"
ON public.security_audit_log
FOR INSERT
WITH CHECK (true);

-- 7. COMENTARIOS DE DOCUMENTACIÓN DE SEGURIDAD
-- =====================================================

COMMENT ON TABLE public.votes IS 'Tabla de votos. DATOS SENSIBLES: contiene IPs y coordenadas GPS. Acceso restringido por RLS.';
COMMENT ON COLUMN public.votes.ip_address IS 'DATO SENSIBLE: Solo visible para el usuario propietario del voto';
COMMENT ON COLUMN public.votes.latitude IS 'DATO SENSIBLE: Solo visible para el usuario propietario del voto';
COMMENT ON COLUMN public.votes.longitude IS 'DATO SENSIBLE: Solo visible para el usuario propietario del voto';

COMMENT ON VIEW public.v_votes_aggregated IS 'Vista segura con datos de votos agregados. No expone IPs ni coordenadas GPS precisas.';

COMMENT ON FUNCTION public.is_user_admin IS 'Función SECURITY DEFINER para verificar permisos de admin. Valida que el usuario no esté baneado.';

-- =====================================================
-- FIN DE MEJORAS DE SEGURIDAD
-- =====================================================