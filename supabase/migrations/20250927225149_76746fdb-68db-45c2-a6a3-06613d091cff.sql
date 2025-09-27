-- FASE 1 CONTINUACIÓN: Arreglar función existente increment_shares_count

-- 1. Recrear función increment_shares_count (DROP y CREATE)
DROP FUNCTION IF EXISTS public.increment_shares_count(uuid);

CREATE OR REPLACE FUNCTION public.increment_shares_count(poll_id uuid)
RETURNS void
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.polls 
  SET shares_count = shares_count + 1,
      trending_score = trending_score + 4.0,
      updated_at = now()
  WHERE id = poll_id;
END;
$$;

-- 2. Crear función check_guest_vote_limit (alias para compatibilidad)
CREATE OR REPLACE FUNCTION public.check_guest_vote_limit(guest_device_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Redirigir a la función principal
  RETURN public.check_guest_daily_votes(guest_device_id);
END;
$$;