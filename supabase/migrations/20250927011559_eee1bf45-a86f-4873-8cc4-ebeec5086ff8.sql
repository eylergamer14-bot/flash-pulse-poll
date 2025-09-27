-- Update subscription_plans table to support USD pricing
ALTER TABLE public.subscription_plans 
ADD COLUMN IF NOT EXISTS price_monthly_usd NUMERIC DEFAULT NULL,
ADD COLUMN IF NOT EXISTS price_yearly_usd NUMERIC DEFAULT NULL,
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS stripe_price_id TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS wompi_plan_id TEXT DEFAULT NULL;

-- Add unique constraint on name if it doesn't exist
ALTER TABLE public.subscription_plans 
ADD CONSTRAINT unique_plan_name UNIQUE (name);

-- Insert default subscription plans with USD pricing
INSERT INTO public.subscription_plans (name, description, price_monthly_usd, price_yearly_usd, currency, features, is_active) 
VALUES 
  ('Free', 'Plan gratuito con funciones básicas', 0, 0, 'USD', 
   '["Votar en encuestas", "Crear encuestas básicas", "Ver estadísticas básicas", "5 usos de Rayo AI por día"]'::jsonb, 
   true),
  ('Pro', 'Plan premium con todas las funciones avanzadas', 9.99, 99.99, 'USD',
   '["Todas las funciones gratuitas", "Encuestas ilimitadas", "Rayo AI ilimitado", "Análisis avanzados", "Estadísticas detalladas", "Soporte prioritario", "Sin anuncios", "Encuestas premium"]'::jsonb,
   true),
  ('Business', 'Plan para equipos y organizaciones', 19.99, 199.99, 'USD',
   '["Todas las funciones Pro", "Panel de administración", "Múltiples usuarios", "API access", "Integraciones personalizadas", "Soporte dedicado", "Analytics empresariales"]'::jsonb,
   true)
ON CONFLICT (name) DO UPDATE SET
  price_monthly_usd = EXCLUDED.price_monthly_usd,
  price_yearly_usd = EXCLUDED.price_yearly_usd,
  currency = EXCLUDED.currency,
  features = EXCLUDED.features,
  updated_at = now();

-- Add payment_provider field to user_subscriptions
ALTER TABLE public.user_subscriptions 
ADD COLUMN IF NOT EXISTS payment_provider TEXT DEFAULT 'wompi',
ADD COLUMN IF NOT EXISTS wompi_subscription_id TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS payment_method_id TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS next_billing_date TIMESTAMP WITH TIME ZONE DEFAULT NULL,
ADD COLUMN IF NOT EXISTS billing_cycle TEXT DEFAULT 'monthly',
ADD COLUMN IF NOT EXISTS amount_usd NUMERIC DEFAULT NULL;