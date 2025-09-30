-- Create Rayo AI cache table for cost optimization
CREATE TABLE IF NOT EXISTS public.rayo_ai_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  input_data JSONB NOT NULL,
  output_data JSONB NOT NULL,
  tokens_saved INTEGER DEFAULT 0,
  hit_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_rayo_cache_hash ON public.rayo_ai_cache(input_hash);
CREATE INDEX IF NOT EXISTS idx_rayo_cache_type ON public.rayo_ai_cache(request_type);
CREATE INDEX IF NOT EXISTS idx_rayo_cache_expires ON public.rayo_ai_cache(expires_at);

-- Enable RLS
ALTER TABLE public.rayo_ai_cache ENABLE ROW LEVEL SECURITY;

-- Allow system to manage cache
CREATE POLICY "System can manage cache"
  ON public.rayo_ai_cache
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Allow admins to view cache
CREATE POLICY "Admins can view cache"
  ON public.rayo_ai_cache
  FOR SELECT
  USING (is_user_admin(auth.uid()));

COMMENT ON TABLE public.rayo_ai_cache IS 'Cache for Rayo AI responses to reduce token usage and costs';