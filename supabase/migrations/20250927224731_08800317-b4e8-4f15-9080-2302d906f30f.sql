-- FASE 1: Correcciones Críticas para Sistema de Votos de Invitados

-- 1. Crear tabla guest_devices faltante
CREATE TABLE IF NOT EXISTS public.guest_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text UNIQUE NOT NULL,
  daily_votes integer NOT NULL DEFAULT 0,
  last_vote_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.guest_devices ENABLE ROW LEVEL SECURITY;

-- Allow system to manage guest devices
CREATE POLICY "System can manage guest devices" ON public.guest_devices
FOR ALL USING (true);

-- 2. Corregir función check_guest_daily_votes para usar tabla votes con device_id
CREATE OR REPLACE FUNCTION public.check_guest_daily_votes(guest_device_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    daily_limit constant integer := 10;
    votes_today integer := 0;
    result json;
BEGIN
    -- Return error if no device_id provided
    IF guest_device_id IS NULL OR guest_device_id = '' THEN
        RETURN json_build_object(
            'can_vote', false,
            'votes_used', 0,
            'votes_remaining', 0,
            'daily_limit', daily_limit,
            'message', 'Device ID is required'
        );
    END IF;
    
    -- Count votes for this device today from the votes table
    SELECT COUNT(*)::integer INTO votes_today
    FROM public.votes
    WHERE device_id = guest_device_id
    AND DATE(created_at) = CURRENT_DATE;
    
    result := json_build_object(
        'can_vote', votes_today < daily_limit,
        'votes_used', votes_today,
        'votes_remaining', greatest(0, daily_limit - votes_today),
        'daily_limit', daily_limit,
        'reset_time', (CURRENT_DATE + INTERVAL '1 day')::text
    );
    
    RETURN result;
END;
$$;

-- 3. Corregir constraint único para votos para permitir 1 voto por poll por usuario O por device_id
-- Primero eliminar constraint existente si existe
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'unique_user_poll_vote' 
        AND table_name = 'votes'
    ) THEN
        ALTER TABLE public.votes DROP CONSTRAINT unique_user_poll_vote;
    END IF;
END $$;

-- Crear nuevo constraint que permite 1 voto por poll por usuario autenticado O por device_id invitado
CREATE UNIQUE INDEX unique_authenticated_user_poll_vote 
ON public.votes (poll_id, user_id) 
WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX unique_guest_device_poll_vote 
ON public.votes (poll_id, device_id) 
WHERE user_id IS NULL AND device_id IS NOT NULL;

-- 4. Crear función mejorada para record_guest_vote
CREATE OR REPLACE FUNCTION public.record_guest_vote(
    device_id_param text, 
    poll_id_param uuid, 
    option_id_param uuid, 
    ip_address_param inet DEFAULT NULL::inet, 
    country_code_param text DEFAULT NULL::text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  daily_limit CONSTANT INTEGER := 10;
  votes_today INTEGER;
BEGIN
  -- Check daily limit
  SELECT COUNT(*) INTO votes_today
  FROM public.votes
  WHERE device_id = device_id_param
    AND DATE(created_at) = CURRENT_DATE;
  
  IF votes_today >= daily_limit THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Límite diario de votos alcanzado',
      'votes_remaining', 0
    );
  END IF;
  
  -- Check if already voted on this poll
  IF EXISTS (
    SELECT 1 FROM public.votes
    WHERE poll_id = poll_id_param
      AND device_id = device_id_param
      AND user_id IS NULL
  ) THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Ya votaste en esta encuesta'
    );
  END IF;
  
  -- Record the vote
  INSERT INTO public.votes (
    poll_id, option_id, device_id, ip_address, country_code
  ) VALUES (
    poll_id_param, option_id_param, device_id_param, 
    ip_address_param, country_code_param
  );
  
  -- Update guest device tracking
  INSERT INTO public.guest_devices (device_id, daily_votes, last_vote_date)
  VALUES (device_id_param, 1, CURRENT_DATE)
  ON CONFLICT (device_id) DO UPDATE SET
    daily_votes = CASE 
      WHEN guest_devices.last_vote_date = CURRENT_DATE 
      THEN guest_devices.daily_votes + 1
      ELSE 1
    END,
    last_vote_date = CURRENT_DATE,
    updated_at = now();
  
  -- Update poll and option counts (will be handled by existing triggers)
  
  RETURN json_build_object(
    'success', true,
    'message', 'Voto registrado exitosamente',
    'votes_remaining', daily_limit - votes_today - 1
  );
END;
$$;

-- 5. Corregir threshold de tendencias (muy alto actualmente: 2)
-- Actualizar función trending para usar threshold más bajo
CREATE OR REPLACE FUNCTION public.get_trending_polls(
    threshold_score numeric DEFAULT 0.5,
    limit_count integer DEFAULT 20, 
    offset_param integer DEFAULT 0
)
RETURNS TABLE(
    id uuid, user_id uuid, type poll_type, title text, description text, 
    category poll_category, image_url text, is_global boolean, is_sponsored boolean, 
    is_active boolean, expires_at timestamp with time zone, votes_count integer, 
    likes_count integer, comments_count integer, shares_count integer, 
    trending_score numeric, created_at timestamp with time zone, updated_at timestamp with time zone
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    p.id, p.user_id, p.type, p.title, p.description, p.category, p.image_url,
    p.is_global, p.is_sponsored, p.is_active, p.expires_at, p.votes_count,
    p.likes_count, p.comments_count, p.shares_count,
    -- Apply temporal decay for trending score
    (
      (p.votes_count * 3 + p.likes_count * 2 + p.comments_count * 2 + p.shares_count * 4)::numeric
      * EXP(-EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400.0)
    ) AS trending_score,
    p.created_at, p.updated_at
  FROM public.polls p
  WHERE p.is_active = true
    AND p.is_global = false
    AND (
      (p.votes_count * 3 + p.likes_count * 2 + p.comments_count * 2 + p.shares_count * 4)::numeric
      * EXP(-EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400.0)
    ) >= threshold_score
  ORDER BY trending_score DESC, p.created_at DESC
  LIMIT limit_count
  OFFSET offset_param;
$$;