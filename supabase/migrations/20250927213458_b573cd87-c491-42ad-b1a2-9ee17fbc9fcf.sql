-- Fase 1: Preparación de Base de Datos para Mapa de Votación Global
-- Agregar columnas de geolocalización a la tabla votes

ALTER TABLE public.votes 
ADD COLUMN IF NOT EXISTS latitude NUMERIC,
ADD COLUMN IF NOT EXISTS longitude NUMERIC,
ADD COLUMN IF NOT EXISTS country_code TEXT,
ADD COLUMN IF NOT EXISTS city TEXT;

-- Crear índices para consultas geográficas eficientes
CREATE INDEX IF NOT EXISTS idx_votes_location ON public.votes (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_votes_country ON public.votes (country_code) WHERE country_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_votes_poll_location ON public.votes (poll_id, latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;