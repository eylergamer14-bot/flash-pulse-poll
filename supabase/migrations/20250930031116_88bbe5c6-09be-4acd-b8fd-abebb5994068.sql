-- ==========================================
-- Eliminar Foreign Keys Duplicadas
-- Resolver PGRST201 por ambigüedad en relaciones
-- ==========================================

-- POLLS: Eliminar FKs duplicadas, mantener solo fk_polls_user
ALTER TABLE polls 
  DROP CONSTRAINT IF EXISTS fk_polls_user_id,
  DROP CONSTRAINT IF EXISTS polls_user_id_fkey;

-- COMMENTS: Eliminar FKs duplicadas, mantener solo fk_comments_poll y fk_comments_user
ALTER TABLE comments
  DROP CONSTRAINT IF EXISTS fk_comments_poll_id,
  DROP CONSTRAINT IF EXISTS comments_poll_id_fkey,
  DROP CONSTRAINT IF EXISTS fk_comments_user_id,
  DROP CONSTRAINT IF EXISTS comments_user_id_fkey;

-- CONTENT_REPORTS: Eliminar FKs duplicadas, mantener solo fk_content_reports_*
ALTER TABLE content_reports
  DROP CONSTRAINT IF EXISTS content_reports_poll_id_fkey,
  DROP CONSTRAINT IF EXISTS content_reports_comment_id_fkey,
  DROP CONSTRAINT IF EXISTS content_reports_profile_id_fkey,
  DROP CONSTRAINT IF EXISTS content_reports_reported_user_id_fkey;

-- Verificación: Ahora cada tabla tiene solo UNA FK por relación
-- polls -> profiles (fk_polls_user)
-- comments -> polls (fk_comments_poll)
-- comments -> profiles (fk_comments_user)
-- content_reports -> polls (fk_content_reports_poll)
-- content_reports -> comments (fk_content_reports_comment)
-- content_reports -> profiles (fk_content_reports_profile)