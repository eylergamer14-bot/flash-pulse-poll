# Configuración de Seguridad Supabase - FlashPolls

## 🔒 Configuraciones Críticas de Seguridad

### 1. Protección contra Contraseñas Filtradas

⚠️ **ACCIÓN REQUERIDA**: Configurar protección contra contraseñas comprometidas

1. Ve al Dashboard de Supabase: https://supabase.com/dashboard/project/hcwrwxqrupnhtflndxsv
2. Navega a **Authentication > Settings**
3. En **Security**, habilita:
   - **Enable Breach Password Protection**: ✅ ACTIVAR
   - **Minimum Password Strength**: Configurar a "Strong"
   - **Password Requirements**: 
     - Mínimo 8 caracteres
     - Al menos 1 mayúscula
     - Al menos 1 número
     - Al menos 1 símbolo especial

### 2. Rate Limiting

Configurar límites de velocidad para evitar ataques:

```sql
-- Ejecutar en SQL Editor
CREATE OR REPLACE FUNCTION auth.check_rate_limit(
  identifier text,
  max_attempts int DEFAULT 5,
  window_seconds int DEFAULT 300
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  attempts_count int;
BEGIN
  -- Check attempts in the last window
  SELECT COUNT(*) INTO attempts_count
  FROM auth.rate_limits
  WHERE user_identifier = identifier
  AND created_at > now() - (window_seconds || ' seconds')::interval;
  
  IF attempts_count >= max_attempts THEN
    RETURN false;
  END IF;
  
  -- Log this attempt
  INSERT INTO auth.rate_limits (user_identifier, created_at)
  VALUES (identifier, now());
  
  RETURN true;
END;
$$;
```

### 3. Configuración de Dominios Permitidos

En **Authentication > URL Configuration**:

- **Site URL**: https://43238625-1dfe-401f-ae6c-713030588075.lovableproject.com
- **Redirect URLs**:
  - https://43238625-1dfe-401f-ae6c-713030588075.lovableproject.com/**
  - https://flashpolls.app/** (cuando tengas dominio personalizado)

### 4. Configuración de Providers Sociales

Para Google OAuth (recomendado para producción):

1. Ve a **Authentication > Providers**
2. Configura Google OAuth:
   - Client ID: `TU_GOOGLE_CLIENT_ID`
   - Client Secret: `TU_GOOGLE_CLIENT_SECRET`
   - Redirect URL: `https://hcwrwxqrupnhtflndxsv.supabase.co/auth/v1/callback`

### 5. Políticas de Seguridad Adicionales

```sql
-- Ejecutar estas políticas de seguridad adicionales

-- 1. Logging de accesos admin
CREATE TABLE IF NOT EXISTS public.admin_access_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Función para logging automático
CREATE OR REPLACE FUNCTION log_admin_action()
RETURNS TRIGGER AS $$
BEGIN
  IF public.is_user_admin(auth.uid()) THEN
    INSERT INTO public.admin_access_log (user_id, action, resource)
    VALUES (auth.uid(), TG_OP, TG_TABLE_NAME);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Aplicar logging a tablas críticas
CREATE TRIGGER log_polls_admin_actions
  AFTER UPDATE OR DELETE ON public.polls
  FOR EACH ROW EXECUTE FUNCTION log_admin_action();

CREATE TRIGGER log_users_admin_actions  
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION log_admin_action();
```

### 6. Monitoreo y Alertas

Configurar alertas en Supabase Dashboard:

1. **Database > Logs**: Monitorear errores de RLS
2. **Authentication > Logs**: Revisar intentos de login fallidos
3. **API > Logs**: Supervisar tráfico anómalo

### 7. Backup y Recovery

```sql
-- Configurar backup automático diario
-- Esto se configura en Dashboard > Settings > Database > Backups
-- Habilitar:
-- ✅ Point-in-time Recovery (PITR)
-- ✅ Daily backups at 03:00 UTC
-- ✅ Retain backups for 7 days minimum
```

## 🚨 Checklist de Seguridad Pre-Producción

- [ ] Contraseñas filtradas protegidas
- [ ] Rate limiting configurado  
- [ ] URLs de redirect configuradas
- [ ] RLS habilitado en todas las tablas
- [ ] Logs de admin configurados
- [ ] Backups automáticos habilitados
- [ ] Políticas de acceso revisadas
- [ ] Certificados SSL configurados
- [ ] Variables de entorno seguras
- [ ] Monitoring activo

## 📞 Contactos de Emergencia

Si hay problemas de seguridad:
1. Revisar logs en tiempo real
2. Desactivar funcionalidades problemáticas
3. Contactar soporte de Supabase si es crítico

---

**⚠️ IMPORTANTE**: Todas estas configuraciones deben aplicarse ANTES del lanzamiento en producción.