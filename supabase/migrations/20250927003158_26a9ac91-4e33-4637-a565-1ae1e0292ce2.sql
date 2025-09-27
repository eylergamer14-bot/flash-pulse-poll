-- Advanced Audit & Logs System Implementation

-- Create security_events table for comprehensive security monitoring
CREATE TABLE IF NOT EXISTS public.security_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  user_id uuid,
  ip_address inet,
  user_agent text,
  description text NOT NULL,
  metadata jsonb DEFAULT '{}',
  location_data jsonb DEFAULT '{}',
  risk_score integer DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
  is_resolved boolean DEFAULT false,
  resolved_by uuid,
  resolved_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on security_events
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

-- Create policy for security_events - only admins can view/manage
CREATE POLICY "Admins can manage security events" ON public.security_events
FOR ALL TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- Create audit_trail table for detailed admin action tracking
CREATE TABLE IF NOT EXISTS public.audit_trail (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id uuid NOT NULL,
  action_type text NOT NULL,
  target_resource text NOT NULL,
  target_id text,
  old_values jsonb DEFAULT '{}',
  new_values jsonb DEFAULT '{}',
  ip_address inet,
  user_agent text,
  session_id text,
  risk_assessment text DEFAULT 'low' CHECK (risk_assessment IN ('low', 'medium', 'high', 'critical')),
  additional_context jsonb DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on audit_trail
ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;

-- Create policy for audit_trail - only admins can view
CREATE POLICY "Admins can view audit trail" ON public.audit_trail
FOR SELECT TO authenticated
USING (public.is_user_admin(auth.uid()));

-- Create system can insert audit trail
CREATE POLICY "System can insert audit trail" ON public.audit_trail
FOR INSERT TO authenticated
WITH CHECK (true);

-- Create performance_metrics table for system performance tracking
CREATE TABLE IF NOT EXISTS public.performance_metrics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_category text NOT NULL,
  metric_name text NOT NULL,
  metric_value numeric NOT NULL,
  unit text,
  threshold_warning numeric,
  threshold_critical numeric,
  tags jsonb DEFAULT '{}',
  measured_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on performance_metrics
ALTER TABLE public.performance_metrics ENABLE ROW LEVEL SECURITY;

-- Create policy for performance_metrics - only admins can view/manage
CREATE POLICY "Admins can manage performance metrics" ON public.performance_metrics
FOR ALL TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- Create real_time_alerts table for immediate notifications
CREATE TABLE IF NOT EXISTS public.real_time_alerts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  alert_type text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  title text NOT NULL,
  message text NOT NULL,
  source_table text,
  source_id uuid,
  metadata jsonb DEFAULT '{}',
  is_read boolean DEFAULT false,
  is_resolved boolean DEFAULT false,
  resolved_by uuid,
  resolved_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on real_time_alerts
ALTER TABLE public.real_time_alerts ENABLE ROW LEVEL SECURITY;

-- Create policy for real_time_alerts - only admins can view/manage
CREATE POLICY "Admins can manage real time alerts" ON public.real_time_alerts
FOR ALL TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- Create function to log audit actions automatically
CREATE OR REPLACE FUNCTION public.log_audit_action(
  p_admin_user_id uuid,
  p_action_type text,
  p_target_resource text,
  p_target_id text DEFAULT NULL,
  p_old_values jsonb DEFAULT '{}',
  p_new_values jsonb DEFAULT '{}',
  p_additional_context jsonb DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  audit_id uuid;
BEGIN
  INSERT INTO public.audit_trail (
    admin_user_id, action_type, target_resource, target_id, 
    old_values, new_values, additional_context
  ) VALUES (
    p_admin_user_id, p_action_type, p_target_resource, p_target_id,
    p_old_values, p_new_values, p_additional_context
  ) RETURNING id INTO audit_id;
  
  RETURN audit_id;
END;
$$;

-- Create function to record security event
CREATE OR REPLACE FUNCTION public.record_security_event(
  p_event_type text,
  p_severity text,
  p_description text,
  p_user_id uuid DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}',
  p_risk_score integer DEFAULT 0
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  event_id uuid;
BEGIN
  INSERT INTO public.security_events (
    event_type, severity, description, user_id, metadata, risk_score
  ) VALUES (
    p_event_type, p_severity, p_description, p_user_id, p_metadata, p_risk_score
  ) RETURNING id INTO event_id;
  
  -- Create alert for high/critical events
  IF p_severity IN ('high', 'critical') THEN
    INSERT INTO public.real_time_alerts (
      alert_type, severity, title, message, source_table, source_id, metadata
    ) VALUES (
      'security_event',
      p_severity,
      format('Security Event: %s', p_event_type),
      p_description,
      'security_events',
      event_id,
      p_metadata
    );
  END IF;
  
  RETURN event_id;
END;
$$;

-- Create function to get system health overview
CREATE OR REPLACE FUNCTION public.get_system_health_overview()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
  critical_alerts integer;
  security_score numeric;
  performance_score numeric;
  recent_errors integer;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Admin privileges required';
  END IF;
  
  -- Count critical alerts
  SELECT COUNT(*) INTO critical_alerts
  FROM public.real_time_alerts
  WHERE severity = 'critical' AND is_resolved = false;
  
  -- Calculate security score
  SELECT COALESCE(AVG(100 - risk_score), 95) INTO security_score
  FROM public.security_events
  WHERE created_at > now() - INTERVAL '7 days';
  
  -- Calculate performance score (mock for now)
  performance_score := 92.5;
  
  -- Count recent errors
  SELECT COUNT(*) INTO recent_errors
  FROM public.system_logs
  WHERE log_level IN ('error', 'critical') 
    AND created_at > now() - INTERVAL '1 hour';
  
  result := jsonb_build_object(
    'security_score', ROUND(security_score, 1),
    'performance_score', performance_score,
    'critical_alerts', critical_alerts,
    'recent_errors', recent_errors,
    'uptime_percent', 99.9,
    'last_updated', now()
  );
  
  RETURN result;
END;
$$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON public.security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON public.security_events(severity);
CREATE INDEX IF NOT EXISTS idx_audit_trail_created_at ON public.audit_trail(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_trail_admin_user ON public.audit_trail(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_created_at ON public.performance_metrics(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_real_time_alerts_severity ON public.real_time_alerts(severity, is_resolved);

-- Create trigger to update updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_security_events_updated_at ON public.security_events;
CREATE TRIGGER update_security_events_updated_at
    BEFORE UPDATE ON public.security_events
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_real_time_alerts_updated_at ON public.real_time_alerts;
CREATE TRIGGER update_real_time_alerts_updated_at
    BEFORE UPDATE ON public.real_time_alerts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();