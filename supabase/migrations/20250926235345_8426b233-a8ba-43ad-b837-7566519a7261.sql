-- Create email templates table
CREATE TABLE public.email_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT,
  template_variables JSONB DEFAULT '[]'::jsonb,
  category TEXT NOT NULL DEFAULT 'general',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create notification campaigns table
CREATE TABLE public.notification_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  campaign_type TEXT NOT NULL, -- 'email', 'push', 'sms'
  template_id UUID REFERENCES public.email_templates(id),
  subject TEXT,
  message TEXT NOT NULL,
  target_audience JSONB NOT NULL DEFAULT '{}'::jsonb, -- filters for segmentation
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft', 'scheduled', 'running', 'completed', 'failed'
  scheduled_for TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  total_recipients INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  delivered_count INTEGER DEFAULT 0,
  opened_count INTEGER DEFAULT 0,
  clicked_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create campaign recipients table for tracking
CREATE TABLE public.campaign_recipients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES public.notification_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  recipient_email TEXT,
  recipient_phone TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'opened', 'clicked', 'failed'
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  opened_at TIMESTAMP WITH TIME ZONE,
  clicked_at TIMESTAMP WITH TIME ZONE,
  failure_reason TEXT,
  tracking_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(campaign_id, user_id)
);

-- Create webhook configurations table
CREATE TABLE public.webhook_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  secret_key TEXT,
  events TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  headers JSONB DEFAULT '{}'::jsonb,
  retry_count INTEGER DEFAULT 3,
  timeout_seconds INTEGER DEFAULT 30,
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_configs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for email_templates
CREATE POLICY "Admins can manage email templates"
ON public.email_templates
FOR ALL
TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- RLS Policies for notification_campaigns
CREATE POLICY "Admins can manage notification campaigns"
ON public.notification_campaigns
FOR ALL
TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- RLS Policies for campaign_recipients
CREATE POLICY "Admins can view campaign recipients"
ON public.campaign_recipients
FOR SELECT
TO authenticated
USING (public.is_user_admin(auth.uid()));

CREATE POLICY "System can manage campaign recipients"
ON public.campaign_recipients
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policies for webhook_configs
CREATE POLICY "Admins can manage webhook configs"
ON public.webhook_configs
FOR ALL
TO authenticated
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- Create indexes for performance
CREATE INDEX idx_email_templates_active ON public.email_templates(is_active);
CREATE INDEX idx_notification_campaigns_status ON public.notification_campaigns(status);
CREATE INDEX idx_notification_campaigns_type ON public.notification_campaigns(campaign_type);
CREATE INDEX idx_campaign_recipients_campaign ON public.campaign_recipients(campaign_id);
CREATE INDEX idx_campaign_recipients_user ON public.campaign_recipients(user_id);
CREATE INDEX idx_campaign_recipients_status ON public.campaign_recipients(status);
CREATE INDEX idx_webhook_configs_active ON public.webhook_configs(is_active);

-- Create function to get campaign statistics
CREATE OR REPLACE FUNCTION public.get_campaign_statistics(campaign_uuid UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stats JSONB;
  campaign_data RECORD;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can view campaign statistics';
  END IF;

  -- Get campaign data
  SELECT * INTO campaign_data
  FROM public.notification_campaigns
  WHERE id = campaign_uuid;

  IF campaign_data IS NULL THEN
    RAISE EXCEPTION 'Campaign not found';
  END IF;

  -- Calculate statistics
  SELECT jsonb_build_object(
    'campaign_id', campaign_data.id,
    'name', campaign_data.name,
    'status', campaign_data.status,
    'campaign_type', campaign_data.campaign_type,
    'total_recipients', campaign_data.total_recipients,
    'sent_count', campaign_data.sent_count,
    'delivered_count', campaign_data.delivered_count,
    'opened_count', campaign_data.opened_count,
    'clicked_count', campaign_data.clicked_count,
    'failed_count', campaign_data.failed_count,
    'delivery_rate', CASE 
      WHEN campaign_data.sent_count > 0 
      THEN ROUND((campaign_data.delivered_count::NUMERIC / campaign_data.sent_count::NUMERIC) * 100, 2)
      ELSE 0
    END,
    'open_rate', CASE 
      WHEN campaign_data.delivered_count > 0 
      THEN ROUND((campaign_data.opened_count::NUMERIC / campaign_data.delivered_count::NUMERIC) * 100, 2)
      ELSE 0
    END,
    'click_rate', CASE 
      WHEN campaign_data.opened_count > 0 
      THEN ROUND((campaign_data.clicked_count::NUMERIC / campaign_data.opened_count::NUMERIC) * 100, 2)
      ELSE 0
    END,
    'failure_rate', CASE 
      WHEN campaign_data.total_recipients > 0 
      THEN ROUND((campaign_data.failed_count::NUMERIC / campaign_data.total_recipients::NUMERIC) * 100, 2)
      ELSE 0
    END,
    'created_at', campaign_data.created_at,
    'started_at', campaign_data.started_at,
    'completed_at', campaign_data.completed_at
  ) INTO stats;

  RETURN stats;
END;
$$;

-- Create function to send campaign
CREATE OR REPLACE FUNCTION public.launch_campaign(campaign_uuid UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  campaign_data RECORD;
  recipients_count INTEGER;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can launch campaigns';
  END IF;

  -- Get campaign data
  SELECT * INTO campaign_data
  FROM public.notification_campaigns
  WHERE id = campaign_uuid AND status = 'draft';

  IF campaign_data IS NULL THEN
    RAISE EXCEPTION 'Campaign not found or not in draft status';
  END IF;

  -- Count target recipients based on audience filters
  SELECT COUNT(*) INTO recipients_count
  FROM public.profiles p
  WHERE CASE 
    WHEN campaign_data.target_audience->>'user_type' = 'all' THEN true
    WHEN campaign_data.target_audience->>'user_type' = 'verified' THEN p.is_verified = true
    WHEN campaign_data.target_audience->>'user_type' = 'admins' THEN p.is_admin = true
    ELSE true
  END;

  -- Update campaign status and recipient count
  UPDATE public.notification_campaigns
  SET 
    status = 'running',
    started_at = now(),
    total_recipients = recipients_count,
    updated_at = now()
  WHERE id = campaign_uuid;

  -- Create recipient records
  INSERT INTO public.campaign_recipients (campaign_id, user_id, recipient_email, status)
  SELECT 
    campaign_uuid,
    p.user_id,
    au.email,
    'pending'
  FROM public.profiles p
  JOIN auth.users au ON p.user_id = au.id
  WHERE CASE 
    WHEN campaign_data.target_audience->>'user_type' = 'all' THEN true
    WHEN campaign_data.target_audience->>'user_type' = 'verified' THEN p.is_verified = true
    WHEN campaign_data.target_audience->>'user_type' = 'admins' THEN p.is_admin = true
    ELSE true
  END;

  -- Log the campaign launch
  PERFORM public.log_system_event(
    'info',
    'campaign_manager',
    format('Campaign "%s" launched with %s recipients', campaign_data.name, recipients_count),
    jsonb_build_object(
      'campaign_id', campaign_uuid,
      'campaign_type', campaign_data.campaign_type,
      'recipients_count', recipients_count
    ),
    auth.uid()
  );

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Campaign launched successfully to %s recipients', recipients_count),
    'recipients_count', recipients_count
  );
END;
$$;

-- Create function to update campaign recipient status
CREATE OR REPLACE FUNCTION public.update_recipient_status(
  p_campaign_id UUID,
  p_user_id UUID,
  p_status TEXT,
  p_tracking_data JSONB DEFAULT '{}'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.campaign_recipients
  SET 
    status = p_status,
    tracking_data = p_tracking_data,
    sent_at = CASE WHEN p_status = 'sent' THEN now() ELSE sent_at END,
    delivered_at = CASE WHEN p_status = 'delivered' THEN now() ELSE delivered_at END,
    opened_at = CASE WHEN p_status = 'opened' THEN now() ELSE opened_at END,
    clicked_at = CASE WHEN p_status = 'clicked' THEN now() ELSE clicked_at END,
    updated_at = now()
  WHERE campaign_id = p_campaign_id AND user_id = p_user_id;

  -- Update campaign counters
  UPDATE public.notification_campaigns
  SET 
    sent_count = (SELECT COUNT(*) FROM public.campaign_recipients WHERE campaign_id = p_campaign_id AND status IN ('sent', 'delivered', 'opened', 'clicked')),
    delivered_count = (SELECT COUNT(*) FROM public.campaign_recipients WHERE campaign_id = p_campaign_id AND status IN ('delivered', 'opened', 'clicked')),
    opened_count = (SELECT COUNT(*) FROM public.campaign_recipients WHERE campaign_id = p_campaign_id AND status IN ('opened', 'clicked')),
    clicked_count = (SELECT COUNT(*) FROM public.campaign_recipients WHERE campaign_id = p_campaign_id AND status = 'clicked'),
    failed_count = (SELECT COUNT(*) FROM public.campaign_recipients WHERE campaign_id = p_campaign_id AND status = 'failed'),
    updated_at = now()
  WHERE id = p_campaign_id;
END;
$$;

-- Create triggers for timestamp updates
CREATE OR REPLACE FUNCTION public.update_campaigns_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_templates_timestamp
  BEFORE UPDATE ON public.email_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_campaigns_timestamp();

CREATE TRIGGER update_notification_campaigns_timestamp
  BEFORE UPDATE ON public.notification_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_campaigns_timestamp();

CREATE TRIGGER update_campaign_recipients_timestamp
  BEFORE UPDATE ON public.campaign_recipients
  FOR EACH ROW EXECUTE FUNCTION public.update_campaigns_timestamp();

CREATE TRIGGER update_webhook_configs_timestamp
  BEFORE UPDATE ON public.webhook_configs
  FOR EACH ROW EXECUTE FUNCTION public.update_campaigns_timestamp();