-- Fix RLS policies for campaign_recipients and push_subscriptions tables
-- These tables contain sensitive user data (emails, phone numbers, encryption keys)

-- ============================================
-- campaign_recipients: Protect customer contact information
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Admins can view campaign recipients" ON public.campaign_recipients;
DROP POLICY IF EXISTS "System can manage campaign recipients" ON public.campaign_recipients;

-- Create restrictive policies
-- Only admins can view recipient data
CREATE POLICY "Admins can view campaign recipients"
ON public.campaign_recipients
FOR SELECT
TO authenticated
USING (public.is_user_admin(auth.uid()));

-- Only admins can insert recipients (for campaign creation)
CREATE POLICY "Admins can insert campaign recipients"
ON public.campaign_recipients
FOR INSERT
TO authenticated
WITH CHECK (public.is_user_admin(auth.uid()));

-- Only admins and the system can update recipient status
CREATE POLICY "Admins can update campaign recipients"
ON public.campaign_recipients
FOR UPDATE
TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- Only admins can delete recipients
CREATE POLICY "Admins can delete campaign recipients"
ON public.campaign_recipients
FOR DELETE
TO authenticated
USING (public.is_user_admin(auth.uid()));

-- ============================================
-- push_subscriptions: Protect push notification keys
-- ============================================

-- Drop existing overly permissive policy
DROP POLICY IF EXISTS "Users can manage their own push subscriptions" ON public.push_subscriptions;

-- Create granular policies
-- Users can only view their own subscriptions
CREATE POLICY "Users can view own push subscriptions"
ON public.push_subscriptions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Users can only insert their own subscriptions
CREATE POLICY "Users can insert own push subscriptions"
ON public.push_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can only update their own subscriptions
CREATE POLICY "Users can update own push subscriptions"
ON public.push_subscriptions
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own subscriptions
CREATE POLICY "Users can delete own push subscriptions"
ON public.push_subscriptions
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Admins can view all subscriptions (for debugging/support)
CREATE POLICY "Admins can view all push subscriptions"
ON public.push_subscriptions
FOR SELECT
TO authenticated
USING (public.is_user_admin(auth.uid()));

-- Log security fix
DO $$
BEGIN
  PERFORM public.log_system_event(
    'info',
    'security_hardening',
    'Fixed RLS policies for campaign_recipients and push_subscriptions tables',
    jsonb_build_object(
      'tables_affected', ARRAY['campaign_recipients', 'push_subscriptions'],
      'security_issue', 'Sensitive data exposure',
      'fix_applied', 'Granular RLS policies with admin-only and user-specific access'
    )
  );
END $$;