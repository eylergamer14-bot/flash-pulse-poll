-- Advanced search function with multiple filters
CREATE OR REPLACE FUNCTION public.advanced_search_polls(
  search_query text DEFAULT '',
  category_filter poll_category DEFAULT NULL,
  poll_type_filter poll_type DEFAULT NULL,
  date_from date DEFAULT NULL,
  date_to date DEFAULT NULL,
  sort_by text DEFAULT 'trending',
  limit_count integer DEFAULT 20,
  offset_param integer DEFAULT 0
)
RETURNS TABLE(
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
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path TO 'public'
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
    -- Apply temporal decay for trending score
    (
      (p.votes_count * 3 + p.likes_count * 2 + p.comments_count * 2 + p.shares_count * 4)::numeric
      * EXP(-EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400.0)
    ) AS trending_score,
    p.created_at,
    p.updated_at
  FROM public.polls p
  WHERE p.is_active = true
    AND p.is_global = false
    -- Search query filter (title, description, category)
    AND (
      search_query = '' OR
      p.title ILIKE '%' || search_query || '%' OR
      p.description ILIKE '%' || search_query || '%'
    )
    -- Category filter
    AND (category_filter IS NULL OR p.category = category_filter)
    -- Poll type filter
    AND (poll_type_filter IS NULL OR p.type = poll_type_filter)
    -- Date range filter
    AND (date_from IS NULL OR p.created_at::date >= date_from)
    AND (date_to IS NULL OR p.created_at::date <= date_to)
  ORDER BY 
    CASE 
      WHEN sort_by = 'trending' THEN (
        (p.votes_count * 3 + p.likes_count * 2 + p.comments_count * 2 + p.shares_count * 4)::numeric
        * EXP(-EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400.0)
      )
      WHEN sort_by = 'newest' THEN EXTRACT(EPOCH FROM p.created_at)
      WHEN sort_by = 'popular' THEN (p.votes_count + p.likes_count * 2)::numeric
      ELSE (
        (p.votes_count * 3 + p.likes_count * 2 + p.comments_count * 2 + p.shares_count * 4)::numeric
        * EXP(-EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400.0)
      )
    END DESC,
    p.created_at DESC
  LIMIT limit_count
  OFFSET offset_param;
$$;