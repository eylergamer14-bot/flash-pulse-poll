-- Fix function search path security warnings
DROP FUNCTION IF EXISTS assign_user_role(UUID, user_role);
DROP FUNCTION IF EXISTS get_user_roles(UUID);

-- Recreate functions with proper search_path security
CREATE OR REPLACE FUNCTION assign_user_role(target_user_id UUID, new_role user_role)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user is admin
  IF NOT is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can assign roles';
  END IF;
  
  -- Insert or update user role
  INSERT INTO public.user_roles (user_id, role, assigned_by)
  VALUES (target_user_id, new_role, auth.uid())
  ON CONFLICT (user_id, role) DO UPDATE SET
    assigned_by = auth.uid(),
    assigned_at = now();
    
  -- Update profile admin status if assigning admin role
  IF new_role = 'admin' THEN
    UPDATE public.profiles 
    SET is_admin = true, updated_at = now()
    WHERE user_id = target_user_id;
  END IF;
END;
$$;

-- Function to get user roles with proper search_path
CREATE OR REPLACE FUNCTION get_user_roles(target_user_id UUID)
RETURNS TABLE(role user_role, assigned_at TIMESTAMP WITH TIME ZONE)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user is admin
  IF NOT is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can view user roles';
  END IF;
  
  RETURN QUERY
  SELECT ur.role, ur.assigned_at
  FROM public.user_roles ur
  WHERE ur.user_id = target_user_id
  ORDER BY ur.assigned_at DESC;
END;
$$;