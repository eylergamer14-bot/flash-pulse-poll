-- ==========================================
-- Corregir ambigüedad en content_reports
-- Eliminar columnas duplicadas que causan PGRST201
-- ==========================================

-- 1. Eliminar todos los triggers relacionados
DROP TRIGGER IF EXISTS sync_content_reports_trigger ON content_reports;
DROP TRIGGER IF EXISTS sync_content_reports_on_insert ON content_reports;

-- 2. Ahora eliminar la función con CASCADE por si acaso
DROP FUNCTION IF EXISTS sync_content_reports_references() CASCADE;

-- 3. Eliminar columnas ambiguas (ya no se usan)
ALTER TABLE content_reports 
  DROP COLUMN IF EXISTS content_type,
  DROP COLUMN IF EXISTS content_id;

-- Ahora content_reports solo usa foreign keys específicos:
-- - poll_id (FK a polls)
-- - comment_id (FK a comments)  
-- - profile_id (FK a profiles)
-- Esto elimina la ambigüedad en PostgREST