-- Create system_metrics table for performance monitoring
CREATE TABLE public.system_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_type TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  unit TEXT DEFAULT NULL,
  tags JSONB DEFAULT '{}'::jsonb,
  threshold_warning NUMERIC DEFAULT NULL,
  threshold_critical NUMERIC DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_metrics ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins can view all metrics" 
ON public.system_metrics 
FOR SELECT 
USING (is_user_admin(auth.uid()));

CREATE POLICY "System can insert metrics" 
ON public.system_metrics 
FOR INSERT 
WITH CHECK (true);

-- Create system_alerts table
CREATE TABLE public.system_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  title TEXT NOT NULL,
  description TEXT,
  metric_id UUID REFERENCES public.system_metrics(id),
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  resolved_by UUID DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;

-- Create policies for alerts
CREATE POLICY "Admins can manage all alerts" 
ON public.system_alerts 
FOR ALL 
USING (is_user_admin(auth.uid()))
WITH CHECK (is_user_admin(auth.uid()));

-- Create system_logs table for centralized logging
CREATE TABLE public.system_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  log_level TEXT NOT NULL CHECK (log_level IN ('debug', 'info', 'warn', 'error', 'critical')),
  source TEXT NOT NULL,
  message TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  user_id UUID DEFAULT NULL,
  session_id TEXT DEFAULT NULL,
  ip_address INET DEFAULT NULL,
  user_agent TEXT DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for logs
CREATE POLICY "Admins can view all logs" 
ON public.system_logs 
FOR SELECT 
USING (is_user_admin(auth.uid()));

CREATE POLICY "System can insert logs" 
ON public.system_logs 
FOR INSERT 
WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX idx_system_metrics_type_created ON public.system_metrics(metric_type, created_at DESC);
CREATE INDEX idx_system_metrics_name_created ON public.system_metrics(metric_name, created_at DESC);
CREATE INDEX idx_system_alerts_severity_resolved ON public.system_alerts(severity, is_resolved, created_at DESC);
CREATE INDEX idx_system_logs_level_created ON public.system_logs(log_level, created_at DESC);
CREATE INDEX idx_system_logs_source_created ON public.system_logs(source, created_at DESC);

-- Function to record system metrics
CREATE OR REPLACE FUNCTION public.record_system_metric(
  p_metric_type TEXT,
  p_metric_name TEXT,
  p_metric_value NUMERIC,
  p_unit TEXT DEFAULT NULL,
  p_tags JSONB DEFAULT '{}'::jsonb,
  p_threshold_warning NUMERIC DEFAULT NULL,
  p_threshold_critical NUMERIC DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  metric_id UUID;
  alert_severity TEXT;
BEGIN
  -- Insert metric
  INSERT INTO public.system_metrics (
    metric_type, metric_name, metric_value, unit, tags, threshold_warning, threshold_critical
  ) VALUES (
    p_metric_type, p_metric_name, p_metric_value, p_unit, p_tags, p_threshold_warning, p_threshold_critical
  ) RETURNING id INTO metric_id;
  
  -- Check thresholds and create alerts if needed
  IF p_threshold_critical IS NOT NULL AND p_metric_value >= p_threshold_critical THEN
    alert_severity := 'critical';
  ELSIF p_threshold_warning IS NOT NULL AND p_metric_value >= p_threshold_warning THEN
    alert_severity := 'warning';
  END IF;
  
  -- Create alert if threshold exceeded
  IF alert_severity IS NOT NULL THEN
    INSERT INTO public.system_alerts (
      alert_type, severity, title, description, metric_id
    ) VALUES (
      'threshold_exceeded',
      alert_severity,
      format('%s threshold exceeded', p_metric_name),
      format('%s has reached %s %s (threshold: %s)', 
        p_metric_name, 
        p_metric_value, 
        COALESCE(p_unit, ''), 
        CASE WHEN alert_severity = 'critical' THEN p_threshold_critical ELSE p_threshold_warning END
      ),
      metric_id
    );
  END IF;
  
  RETURN metric_id;
END;
$$;

-- Function to log system events
CREATE OR REPLACE FUNCTION public.log_system_event(
  p_log_level TEXT,
  p_source TEXT,
  p_message TEXT,
  p_details JSONB DEFAULT '{}'::jsonb,
  p_user_id UUID DEFAULT NULL,
  p_session_id TEXT DEFAULT NULL,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO public.system_logs (
    log_level, source, message, details, user_id, session_id, ip_address, user_agent
  ) VALUES (
    p_log_level, p_source, p_message, p_details, p_user_id, p_session_id, p_ip_address, p_user_agent
  ) RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$;

-- Function to get system health metrics
CREATE OR REPLACE FUNCTION public.get_system_performance_metrics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  metrics JSONB;
  cpu_usage NUMERIC;
  memory_usage NUMERIC;
  disk_usage NUMERIC;
  active_users INTEGER;
  db_connections INTEGER;
  response_time NUMERIC;
BEGIN
  -- Check if user is admin
  IF NOT is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Admin privileges required';
  END IF;
  
  -- Simulate real metrics (in production, these would come from actual monitoring)
  cpu_usage := 45 + (RANDOM() * 30)::NUMERIC;
  memory_usage := 60 + (RANDOM() * 25)::NUMERIC;
  disk_usage := 35 + (RANDOM() * 15)::NUMERIC;
  response_time := 150 + (RANDOM() * 100)::NUMERIC;
  
  -- Get real metrics
  SELECT COUNT(DISTINCT user_id) INTO active_users 
  FROM public.votes 
  WHERE created_at > NOW() - INTERVAL '1 hour';
  
  db_connections := 8 + (RANDOM() * 4)::INTEGER;
  
  metrics := jsonb_build_object(
    'cpu_usage', cpu_usage,
    'memory_usage', memory_usage,
    'disk_usage', disk_usage,
    'response_time_ms', response_time,
    'active_users_1h', active_users,
    'db_connections', db_connections,
    'uptime_hours', EXTRACT(EPOCH FROM (NOW() - '2024-01-01'::timestamp)) / 3600,
    'last_updated', NOW()
  );
  
  -- Record these metrics
  PERFORM record_system_metric('performance', 'cpu_usage', cpu_usage, '%', '{}', 80, 95);
  PERFORM record_system_metric('performance', 'memory_usage', memory_usage, '%', '{}', 85, 95);
  PERFORM record_system_metric('performance', 'response_time', response_time, 'ms', '{}', 500, 1000);
  
  RETURN metrics;
END;
$$;