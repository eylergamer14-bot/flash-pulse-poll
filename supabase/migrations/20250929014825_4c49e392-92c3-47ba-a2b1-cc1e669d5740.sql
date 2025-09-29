-- Fix and recalculate all poll counters
SELECT public.recalculate_poll_counts();

-- Update profiles polls_count based on actual polls
UPDATE public.profiles 
SET polls_count = (
  SELECT COALESCE(COUNT(*), 0) 
  FROM public.polls 
  WHERE polls.user_id = profiles.user_id AND polls.is_active = true
),
updated_at = now()
WHERE profiles.polls_count != (
  SELECT COALESCE(COUNT(*), 0) 
  FROM public.polls 
  WHERE polls.user_id = profiles.user_id AND polls.is_active = true
);

-- Update profiles votes_count based on actual votes
UPDATE public.profiles 
SET votes_count = (
  SELECT COALESCE(COUNT(*), 0) 
  FROM public.votes 
  WHERE votes.user_id = profiles.user_id
),
updated_at = now()
WHERE profiles.votes_count != (
  SELECT COALESCE(COUNT(*), 0) 
  FROM public.votes 
  WHERE votes.user_id = profiles.user_id
);

-- Ensure poll vote counts match poll_options vote counts
UPDATE public.polls 
SET votes_count = (
  SELECT COALESCE(SUM(po.votes_count), 0)
  FROM public.poll_options po
  WHERE po.poll_id = polls.id
),
updated_at = now()
WHERE polls.votes_count != (
  SELECT COALESCE(SUM(po.votes_count), 0)
  FROM public.poll_options po
  WHERE po.poll_id = polls.id
);