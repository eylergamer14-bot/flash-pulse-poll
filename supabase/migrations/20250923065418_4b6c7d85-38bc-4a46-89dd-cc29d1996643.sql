-- Verificar manualmente el email del usuario eylergamer14@gmail.com
-- Actualizar email_confirmed_at en auth.users
UPDATE auth.users 
SET email_confirmed_at = now()
WHERE email = 'eylergamer14@gmail.com' 
AND email_confirmed_at IS NULL;

-- Asegurar que el perfil esté sincronizado  
UPDATE public.profiles
SET is_verified = true,
    updated_at = now()
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'eylergamer14@gmail.com'
);

-- Log de la acción para auditoría
INSERT INTO public.admin_access_log (user_id, action, resource)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'eylergamer14@gmail.com'),
  'manual_email_verification',
  'user_management'
);