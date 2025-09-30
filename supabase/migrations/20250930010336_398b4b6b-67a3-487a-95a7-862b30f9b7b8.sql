-- =====================================================
-- CORRECCIÓN DE PROBLEMAS DE SEGURIDAD DETECTADOS POR LINTER
-- =====================================================

-- 1. REMOVER SECURITY DEFINER DE VISTAS
-- =====================================================
-- Las vistas no deberían usar SECURITY DEFINER según el linter de Supabase
-- En su lugar, usaremos RLS policies adecuadas

-- Recrear v_votes_aggregated sin security_barrier
DROP VIEW IF EXISTS public.v_votes_aggregated CASCADE;

CREATE VIEW public.v_votes_aggregated AS
SELECT 
  poll_id,
  option_id,
  country_code,
  country,
  state_code,
  CASE 
    WHEN COUNT(*) OVER (PARTITION BY poll_id, city) > 10 THEN city
    ELSE NULL
  END as city_aggregated,
  created_at::date as vote_date,
  COUNT(*) OVER (PARTITION BY poll_id, option_id, country_code) as votes_by_country
FROM public.votes
WHERE user_id IS NOT NULL OR device_id IS NOT NULL;

-- Permitir lectura pública de la vista agregada (datos ya anonimizados)
GRANT SELECT ON public.v_votes_aggregated TO anon, authenticated;

-- 2. ACTUALIZAR VISTAS EXISTENTES PARA REMOVER SECURITY DEFINER
-- =====================================================

-- Las vistas v_poll_winner_by_country, v_poll_winner_by_us_state, 
-- v_poll_results_by_country ya existen pero el linter las detecta como SECURITY DEFINER
-- Vamos a recrearlas sin esa propiedad

-- v_poll_results_by_country
DROP VIEW IF EXISTS public.v_poll_results_by_country CASCADE;

CREATE VIEW public.v_poll_results_by_country AS
SELECT 
  v.poll_id,
  v.option_id,
  po.text as option_text,
  v.country_code,
  COUNT(*) as votes
FROM public.votes v
JOIN public.poll_options po ON po.id = v.option_id
WHERE v.country_code IS NOT NULL
GROUP BY v.poll_id, v.option_id, po.text, v.country_code;

GRANT SELECT ON public.v_poll_results_by_country TO anon, authenticated;

-- v_poll_winner_by_country
DROP VIEW IF EXISTS public.v_poll_winner_by_country CASCADE;

CREATE VIEW public.v_poll_winner_by_country AS
WITH ranked_options AS (
  SELECT 
    v.poll_id,
    v.country_code,
    v.option_id,
    po.text as option_text,
    COUNT(*) as votes,
    ROW_NUMBER() OVER (PARTITION BY v.poll_id, v.country_code ORDER BY COUNT(*) DESC) as rank
  FROM public.votes v
  JOIN public.poll_options po ON po.id = v.option_id
  WHERE v.country_code IS NOT NULL
  GROUP BY v.poll_id, v.country_code, v.option_id, po.text
),
total_votes_by_country AS (
  SELECT 
    poll_id,
    country_code,
    SUM(votes) as total_votes
  FROM ranked_options
  GROUP BY poll_id, country_code
)
SELECT 
  r.poll_id,
  r.country_code,
  r.option_id as winner_option_id,
  r.option_text as winner_option_text,
  r.votes as winner_votes,
  t.total_votes,
  ROUND((r.votes::numeric / t.total_votes::numeric) * 100, 2) as winner_pct
FROM ranked_options r
JOIN total_votes_by_country t ON t.poll_id = r.poll_id AND t.country_code = r.country_code
WHERE r.rank = 1;

GRANT SELECT ON public.v_poll_winner_by_country TO anon, authenticated;

-- v_poll_winner_by_us_state
DROP VIEW IF EXISTS public.v_poll_winner_by_us_state CASCADE;

CREATE VIEW public.v_poll_winner_by_us_state AS
WITH ranked_options AS (
  SELECT 
    v.poll_id,
    v.state_code,
    v.option_id,
    po.text as option_text,
    COUNT(*) as votes,
    ROW_NUMBER() OVER (PARTITION BY v.poll_id, v.state_code ORDER BY COUNT(*) DESC) as rank
  FROM public.votes v
  JOIN public.poll_options po ON po.id = v.option_id
  WHERE v.state_code IS NOT NULL AND v.country_code = 'US'
  GROUP BY v.poll_id, v.state_code, v.option_id, po.text
),
total_votes_by_state AS (
  SELECT 
    poll_id,
    state_code,
    SUM(votes) as total_votes
  FROM ranked_options
  GROUP BY poll_id, state_code
)
SELECT 
  r.poll_id,
  r.state_code,
  r.option_id as winner_option_id,
  r.option_text as winner_option_text,
  r.votes as winner_votes,
  t.total_votes,
  ROUND((r.votes::numeric / t.total_votes::numeric) * 100, 2) as winner_pct
FROM ranked_options r
JOIN total_votes_by_state t ON t.poll_id = r.poll_id AND t.state_code = r.state_code
WHERE r.rank = 1;

GRANT SELECT ON public.v_poll_winner_by_us_state TO anon, authenticated;

-- 3. FIJAR SEARCH_PATH EN FUNCIONES RESTANTES QUE NO LO TIENEN
-- =====================================================

-- Buscar y actualizar funciones que aún no tienen search_path fijado
-- Actualizar todas las funciones SECURITY DEFINER restantes

-- award_poll_creation_points
CREATE OR REPLACE FUNCTION public.award_poll_creation_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  -- Award 10 points for creating a poll
  PERFORM public.award_points_and_achievements(NEW.user_id, 'poll_created', 10);
  
  -- Check if it's their first poll
  IF NOT EXISTS (
    SELECT 1 FROM public.polls 
    WHERE user_id = NEW.user_id AND id != NEW.id
  ) THEN
    PERFORM public.award_points_and_achievements(NEW.user_id, 'first_poll', 5);
  END IF;
  
  RETURN NEW;
END;
$function$;

-- notify_new_message
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  sender_username TEXT;
  recipient_user RECORD;
BEGIN
  -- Obtener información del remitente
  SELECT username, display_name INTO sender_username
  FROM public.profiles 
  WHERE user_id = NEW.sender_id;
  
  -- Obtener información del destinatario
  SELECT user_id INTO recipient_user
  FROM public.profiles 
  WHERE user_id = NEW.recipient_id;
  
  -- Crear notificación para el destinatario
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_user_id,
    is_read,
    created_at
  ) VALUES (
    NEW.recipient_id,
    'message',
    'Nuevo mensaje',
    COALESCE(sender_username, 'Alguien') || ' te ha enviado un mensaje',
    NEW.sender_id,
    false,
    now()
  );
  
  RETURN NEW;
END;
$function$;

-- update_conversation_last_message
CREATE OR REPLACE FUNCTION public.update_conversation_last_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  UPDATE public.conversations
  SET 
    last_message_id = NEW.id,
    last_message_at = NEW.created_at,
    updated_at = now()
  WHERE id = NEW.conversation_id;

  UPDATE public.conversations
  SET 
    user1_unread_count = CASE 
      WHEN user1_id != NEW.sender_id THEN user1_unread_count + 1
      ELSE user1_unread_count
    END,
    user2_unread_count = CASE 
      WHEN user2_id != NEW.sender_id THEN user2_unread_count + 1
      ELSE user2_unread_count
    END
  WHERE id = NEW.conversation_id;

  RETURN NEW;
END;
$function$;

-- update_comment_counts_trigger
CREATE OR REPLACE FUNCTION public.update_comment_counts_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.polls 
    SET comments_count = comments_count + 1,
        updated_at = now()
    WHERE id = NEW.poll_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.polls 
    SET comments_count = GREATEST(0, comments_count - 1),
        updated_at = now()
    WHERE id = OLD.poll_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

-- ban_user
CREATE OR REPLACE FUNCTION public.ban_user(
  target_user_id uuid,
  ban_duration text DEFAULT 'temporary'::text,
  ban_reason text DEFAULT 'Banned by admin'::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  ban_expires timestamp with time zone;
  admin_user_id uuid;
BEGIN
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can ban users';
  END IF;
  
  admin_user_id := auth.uid();
  
  IF ban_duration = 'temporary' THEN
    ban_expires := now() + INTERVAL '24 hours';
  ELSIF ban_duration = 'permanent' THEN
    ban_expires := NULL;
  ELSE
    RAISE EXCEPTION 'Invalid ban duration. Use "temporary" or "permanent"';
  END IF;
  
  UPDATE public.profiles 
  SET 
    is_banned = true,
    ban_expires_at = ban_expires,
    ban_reason = ban_user.ban_reason,
    banned_by = admin_user_id,
    banned_at = now(),
    updated_at = now()
  WHERE user_id = target_user_id;
  
  INSERT INTO public.admin_access_log (user_id, action, resource, details)
  VALUES (
    admin_user_id, 
    'user_banned', 
    'user_management',
    jsonb_build_object(
      'target_user_id', target_user_id,
      'ban_duration', ban_duration,
      'ban_reason', ban_user.ban_reason,
      'ban_expires_at', ban_expires
    )
  );
END;
$function$;

-- unban_user
CREATE OR REPLACE FUNCTION public.unban_user(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  admin_user_id uuid;
BEGIN
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can unban users';
  END IF;
  
  admin_user_id := auth.uid();
  
  UPDATE public.profiles 
  SET 
    is_banned = false,
    ban_expires_at = NULL,
    ban_reason = NULL,
    banned_by = NULL,
    banned_at = NULL,
    updated_at = now()
  WHERE user_id = target_user_id;
  
  INSERT INTO public.admin_access_log (user_id, action, resource, details)
  VALUES (
    admin_user_id, 
    'user_unbanned', 
    'user_management',
    jsonb_build_object('target_user_id', target_user_id)
  );
END;
$function$;

-- update_poll_count
CREATE OR REPLACE FUNCTION public.update_poll_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles 
    SET polls_created = polls_created + 1,
        updated_at = now()
    WHERE user_id = NEW.user_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles 
    SET polls_created = GREATEST(0, polls_created - 1),
        updated_at = now()
    WHERE user_id = OLD.user_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

-- recalculate_poll_counts
CREATE OR REPLACE FUNCTION public.recalculate_poll_counts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  UPDATE public.poll_options
  SET votes_count = (
    SELECT COALESCE(COUNT(*), 0)
    FROM public.votes
    WHERE votes.option_id = poll_options.id
  );
  
  UPDATE public.polls
  SET 
    votes_count = (
      SELECT COALESCE(COUNT(*), 0)
      FROM public.votes
      WHERE votes.poll_id = polls.id
    ),
    likes_count = (
      SELECT COALESCE(COUNT(*), 0)
      FROM public.likes
      WHERE likes.poll_id = polls.id
    ),
    comments_count = (
      SELECT COALESCE(COUNT(*), 0)
      FROM public.comments
      WHERE comments.poll_id = polls.id
    ),
    trending_score = GREATEST(0, 
      (SELECT COALESCE(COUNT(*), 0) FROM public.votes WHERE votes.poll_id = polls.id) +
      (SELECT COALESCE(COUNT(*), 0) * 2 FROM public.likes WHERE likes.poll_id = polls.id) +
      (SELECT COALESCE(COUNT(*), 0) * 0.5 FROM public.comments WHERE comments.poll_id = polls.id)
    ),
    updated_at = now();
    
  RAISE NOTICE 'Poll counts recalculated successfully';
END;
$function$;

-- check_guest_daily_votes
CREATE OR REPLACE FUNCTION public.check_guest_daily_votes(guest_device_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    daily_limit constant integer := 10;
    votes_today integer := 0;
    result json;
BEGIN
    IF guest_device_id IS NULL OR guest_device_id = '' THEN
        RETURN json_build_object(
            'can_vote', false,
            'votes_used', 0,
            'votes_remaining', 0,
            'daily_limit', daily_limit,
            'message', 'Device ID is required'
        );
    END IF;
    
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
$function$;

-- =====================================================
-- FIN DE CORRECCIONES DE SEGURIDAD
-- =====================================================