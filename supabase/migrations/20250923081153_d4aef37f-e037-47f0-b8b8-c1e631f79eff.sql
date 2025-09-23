-- Create function to increment shares count
CREATE OR REPLACE FUNCTION public.increment_shares_count(poll_id uuid)
RETURNS integer AS $$
DECLARE
    new_count integer;
BEGIN
    UPDATE public.polls 
    SET shares_count = shares_count + 1,
        updated_at = now()
    WHERE id = poll_id
    RETURNING shares_count INTO new_count;
    
    RETURN COALESCE(new_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;