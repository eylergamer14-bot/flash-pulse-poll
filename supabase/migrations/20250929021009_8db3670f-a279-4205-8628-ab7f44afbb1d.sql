-- Final security fix: Set search_path for remaining function
-- This completes the security optimization

-- Fix the remaining function that doesn't have search_path set
ALTER FUNCTION public.handle_new_user() SET search_path = public;