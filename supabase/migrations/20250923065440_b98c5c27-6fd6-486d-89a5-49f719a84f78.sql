-- Primero, corregir el trigger problemático que causa el error
DROP TRIGGER IF EXISTS sync_email_verification_trigger ON auth.users;

-- Recrear la función sin la columna email_verification_status que no existe
CREATE OR REPLACE FUNCTION public.sync_email_verification_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
    -- Actualizar profiles cuando auth.users.email_confirmed_at cambie
    IF OLD.email_confirmed_at IS DISTINCT FROM NEW.email_confirmed_at THEN
        UPDATE public.profiles
        SET 
            is_verified = (NEW.email_confirmed_at IS NOT NULL),
            updated_at = now()
        WHERE user_id = NEW.id;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Recrear el trigger
CREATE TRIGGER sync_email_verification_trigger
    AFTER UPDATE ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_email_verification_status();

-- Ahora verificar manualmente el email del usuario
UPDATE auth.users 
SET email_confirmed_at = now()
WHERE email = 'eylergamer14@gmail.com' 
AND email_confirmed_at IS NULL;