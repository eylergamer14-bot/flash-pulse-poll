-- Create user achievements and points system
CREATE TABLE public.user_achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  achievement_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  points_awarded INTEGER DEFAULT 0,
  achieved_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Achievements are viewable by everyone" 
ON public.user_achievements 
FOR SELECT 
USING (true);

CREATE POLICY "System can create achievements" 
ON public.user_achievements 
FOR INSERT 
WITH CHECK (true);

-- Create user points table
CREATE TABLE public.user_points (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  total_points INTEGER NOT NULL DEFAULT 0,
  daily_points INTEGER NOT NULL DEFAULT 0,
  last_daily_reset DATE DEFAULT CURRENT_DATE,
  level_number INTEGER NOT NULL DEFAULT 1,
  points_to_next_level INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Points are viewable by everyone" 
ON public.user_points 
FOR SELECT 
USING (true);

CREATE POLICY "Users can view their own points" 
ON public.user_points 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "System can manage points" 
ON public.user_points 
FOR ALL 
USING (true);

-- Create content reports table
CREATE TABLE public.content_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id UUID,
  reported_user_id UUID,
  content_type TEXT NOT NULL, -- 'poll', 'comment', 'profile'
  content_id UUID NOT NULL,
  report_reason TEXT NOT NULL,
  report_description TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'reviewed', 'resolved', 'dismissed'
  moderator_id UUID,
  moderator_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can create reports" 
ON public.content_reports 
FOR INSERT 
WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins can view all reports" 
ON public.content_reports 
FOR SELECT 
USING (is_user_admin(auth.uid()));

CREATE POLICY "Admins can update reports" 
ON public.content_reports 
FOR UPDATE 
USING (is_user_admin(auth.uid()));

-- Create poll analytics table
CREATE TABLE public.poll_analytics_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL,
  user_id UUID,
  event_type TEXT NOT NULL, -- 'view', 'vote', 'like', 'share', 'comment'
  event_data JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  country_code TEXT,
  device_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.poll_analytics_events ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Analytics events are readable by poll owners" 
ON public.poll_analytics_events 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.polls 
    WHERE polls.id = poll_analytics_events.poll_id 
    AND polls.user_id = auth.uid()
  )
);

CREATE POLICY "System can insert analytics events" 
ON public.poll_analytics_events 
FOR INSERT 
WITH CHECK (true);

-- Function to award points and achievements
CREATE OR REPLACE FUNCTION public.award_points_and_achievements(
  target_user_id UUID,
  action_type TEXT,
  points_to_award INTEGER DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  current_points INTEGER;
  new_total INTEGER;
  new_level INTEGER;
BEGIN
  -- Insert or update user points
  INSERT INTO public.user_points (user_id, total_points, daily_points)
  VALUES (target_user_id, points_to_award, points_to_award)
  ON CONFLICT (user_id) DO UPDATE SET
    total_points = user_points.total_points + points_to_award,
    daily_points = CASE 
      WHEN user_points.last_daily_reset = CURRENT_DATE 
      THEN user_points.daily_points + points_to_award
      ELSE points_to_award
    END,
    last_daily_reset = CURRENT_DATE,
    updated_at = now();
  
  -- Get updated points
  SELECT total_points INTO current_points
  FROM public.user_points
  WHERE user_id = target_user_id;
  
  -- Calculate level (every 100 points = new level)
  new_level := (current_points / 100) + 1;
  
  -- Update level
  UPDATE public.user_points
  SET 
    level_number = new_level,
    points_to_next_level = (new_level * 100) - current_points
  WHERE user_id = target_user_id;
  
  -- Award achievements based on action
  IF action_type = 'first_poll' AND NOT EXISTS (
    SELECT 1 FROM public.user_achievements 
    WHERE user_id = target_user_id AND achievement_type = 'first_poll'
  ) THEN
    INSERT INTO public.user_achievements (user_id, achievement_type, title, description, points_awarded)
    VALUES (target_user_id, 'first_poll', 'Primera Encuesta', 'Has creado tu primera encuesta', 10);
  END IF;
  
  IF action_type = 'first_vote' AND NOT EXISTS (
    SELECT 1 FROM public.user_achievements 
    WHERE user_id = target_user_id AND achievement_type = 'first_vote'
  ) THEN
    INSERT INTO public.user_achievements (user_id, achievement_type, title, description, points_awarded)
    VALUES (target_user_id, 'first_vote', 'Primer Voto', 'Has votado en tu primera encuesta', 5);
  END IF;
  
END;
$$;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers
CREATE TRIGGER update_user_points_updated_at
  BEFORE UPDATE ON public.user_points
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_content_reports_updated_at
  BEFORE UPDATE ON public.content_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();