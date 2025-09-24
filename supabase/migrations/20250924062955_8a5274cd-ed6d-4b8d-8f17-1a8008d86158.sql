-- Crear suscripción Pro para el usuario de prueba
INSERT INTO public.user_subscriptions (
  user_id,
  plan_id,
  status,
  starts_at,
  expires_at
) VALUES (
  'b213edfc-b3b2-413f-9b00-48f5c014abb8'::uuid,
  '3be5ca5a-d84f-4e22-b3cf-47ba03dd5c01'::uuid,
  'active',
  now(),
  now() + interval '30 days'
);

-- Verificar la suscripción creada
SELECT 
  us.id,
  us.user_id,
  us.status,
  us.starts_at,
  us.expires_at,
  sp.name as plan_name,
  sp.features
FROM public.user_subscriptions us
JOIN public.subscription_plans sp ON us.plan_id = sp.id
WHERE us.user_id = 'b213edfc-b3b2-413f-9b00-48f5c014abb8'::uuid;