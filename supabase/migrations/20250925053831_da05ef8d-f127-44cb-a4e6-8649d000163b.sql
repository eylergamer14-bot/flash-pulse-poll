-- Crear función RPC para trending con decaimiento temporal
CREATE OR REPLACE FUNCTION public.get_trending_polls_with_decay(limit_count int DEFAULT 10)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  type poll_type,
  title text,
  description text,
  category poll_category,
  image_url text,
  is_global boolean,
  is_sponsored boolean,
  is_active boolean,
  expires_at timestamp with time zone,
  votes_count integer,
  likes_count integer,
  comments_count integer,
  shares_count integer,
  trending_score numeric,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.user_id,
    p.type,
    p.title,
    p.description,
    p.category,
    p.image_url,
    p.is_global,
    p.is_sponsored,
    p.is_active,
    p.expires_at,
    p.votes_count,
    p.likes_count,
    p.comments_count,
    p.shares_count,
    -- Aplicar decaimiento temporal: score base * decaimiento exponencial (1 día)
    (
      (p.votes_count * 3 + p.likes_count * 2 + p.comments_count * 2 + p.shares_count * 4)::numeric
      * EXP(-EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400.0)
    ) AS trending_score,
    p.created_at,
    p.updated_at
  FROM public.polls p
  WHERE p.is_active = true
    AND p.is_global = false
  ORDER BY trending_score DESC, p.created_at DESC
  LIMIT limit_count;
$$;