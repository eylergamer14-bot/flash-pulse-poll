-- Create user_roles table for advanced role management
CREATE TYPE public.user_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_roles
CREATE POLICY "Admins can view all user roles" ON public.user_roles
FOR SELECT USING (is_user_admin(auth.uid()));

CREATE POLICY "Admins can manage user roles" ON public.user_roles
FOR ALL USING (is_user_admin(auth.uid()));

-- Add additional fields to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS admin_notes TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'banned', 'inactive'));

-- Create user_ban_history table for tracking ban history
CREATE TABLE public.user_ban_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  banned_by UUID NOT NULL,
  ban_reason TEXT NOT NULL,
  ban_duration TEXT NOT NULL,
  ban_start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ban_end_date TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on user_ban_history
ALTER TABLE public.user_ban_history ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_ban_history
CREATE POLICY "Admins can view ban history" ON public.user_ban_history
FOR SELECT USING (is_user_admin(auth.uid()));

CREATE POLICY "Admins can manage ban history" ON public.user_ban_history
FOR ALL USING (is_user_admin(auth.uid()));

-- Function to assign role to user
CREATE OR REPLACE FUNCTION assign_user_role(target_user_id UUID, new_role user_role)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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

-- Function to get user roles
CREATE OR REPLACE FUNCTION get_user_roles(target_user_id UUID)
RETURNS TABLE(role user_role, assigned_at TIMESTAMP WITH TIME ZONE)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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