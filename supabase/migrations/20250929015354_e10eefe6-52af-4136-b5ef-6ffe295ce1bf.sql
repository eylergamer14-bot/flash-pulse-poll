-- Fix security issues: Set search_path for functions without it
-- This addresses the "Function Search Path Mutable" warnings

-- Update functions that don't have search_path set
ALTER FUNCTION public.recalculate_poll_counts() SET search_path = public;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;