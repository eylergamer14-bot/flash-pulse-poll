-- Add location columns to votes table for global poll mapping
ALTER TABLE public.votes 
ADD COLUMN latitude NUMERIC,
ADD COLUMN longitude NUMERIC,
ADD COLUMN country_code TEXT,
ADD COLUMN city TEXT;

-- Create spatial index for efficient location queries
CREATE INDEX idx_votes_location ON public.votes USING btree(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Create index for country queries
CREATE INDEX idx_votes_country ON public.votes(country_code) WHERE country_code IS NOT NULL;