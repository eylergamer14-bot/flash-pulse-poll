-- Verificar datos huérfanos antes de agregar FKs
DO $$
DECLARE
  orphan_count INTEGER;
BEGIN
  -- Verificar polls.user_id
  SELECT COUNT(*) INTO orphan_count
  FROM polls p
  WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE user_id = p.user_id);
  
  IF orphan_count > 0 THEN
    RAISE NOTICE 'Found % orphan records in polls.user_id', orphan_count;
    -- Eliminar o actualizar registros huérfanos si es necesario
  END IF;
  
  -- Verificar comments.user_id
  SELECT COUNT(*) INTO orphan_count
  FROM comments c
  WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE user_id = c.user_id);
  
  IF orphan_count > 0 THEN
    RAISE NOTICE 'Found % orphan records in comments.user_id', orphan_count;
  END IF;
  
  -- Verificar comments.poll_id
  SELECT COUNT(*) INTO orphan_count
  FROM comments c
  WHERE NOT EXISTS (SELECT 1 FROM polls WHERE id = c.poll_id);
  
  IF orphan_count > 0 THEN
    RAISE NOTICE 'Found % orphan records in comments.poll_id', orphan_count;
  END IF;
  
  -- Verificar content_reports.reported_user_id
  SELECT COUNT(*) INTO orphan_count
  FROM content_reports cr
  WHERE cr.reported_user_id IS NOT NULL 
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE user_id = cr.reported_user_id);
  
  IF orphan_count > 0 THEN
    RAISE NOTICE 'Found % orphan records in content_reports.reported_user_id', orphan_count;
  END IF;
END $$;

-- ==========================================
-- FOREIGN KEYS para POLLS
-- ==========================================

-- FK: polls.user_id -> profiles.user_id
ALTER TABLE polls 
  ADD CONSTRAINT fk_polls_user 
  FOREIGN KEY (user_id) 
  REFERENCES profiles(user_id) 
  ON DELETE CASCADE;

-- ==========================================
-- FOREIGN KEYS para COMMENTS
-- ==========================================

-- FK: comments.poll_id -> polls.id
ALTER TABLE comments 
  ADD CONSTRAINT fk_comments_poll 
  FOREIGN KEY (poll_id) 
  REFERENCES polls(id) 
  ON DELETE CASCADE;

-- FK: comments.user_id -> profiles.user_id
ALTER TABLE comments 
  ADD CONSTRAINT fk_comments_user 
  FOREIGN KEY (user_id) 
  REFERENCES profiles(user_id) 
  ON DELETE CASCADE;

-- ==========================================
-- FOREIGN KEYS para CONTENT_REPORTS
-- ==========================================

-- FKs para el contenido reportado
ALTER TABLE content_reports 
  ADD CONSTRAINT fk_content_reports_poll 
  FOREIGN KEY (poll_id) 
  REFERENCES polls(id) 
  ON DELETE CASCADE;

ALTER TABLE content_reports 
  ADD CONSTRAINT fk_content_reports_comment 
  FOREIGN KEY (comment_id) 
  REFERENCES comments(id) 
  ON DELETE CASCADE;

ALTER TABLE content_reports 
  ADD CONSTRAINT fk_content_reports_profile 
  FOREIGN KEY (profile_id) 
  REFERENCES profiles(user_id) 
  ON DELETE CASCADE;

-- FK para el usuario reportado (LA MÁS IMPORTANTE)
ALTER TABLE content_reports 
  ADD CONSTRAINT fk_content_reports_reported_user 
  FOREIGN KEY (reported_user_id) 
  REFERENCES profiles(user_id) 
  ON DELETE SET NULL;

-- FK para el usuario que reporta
ALTER TABLE content_reports 
  ADD CONSTRAINT fk_content_reports_reporter 
  FOREIGN KEY (reporter_id) 
  REFERENCES profiles(user_id) 
  ON DELETE SET NULL;

-- FK para el moderador que resuelve
ALTER TABLE content_reports 
  ADD CONSTRAINT fk_content_reports_moderator 
  FOREIGN KEY (moderator_id) 
  REFERENCES profiles(user_id) 
  ON DELETE SET NULL;

-- ==========================================
-- ÍNDICES para mejor performance
-- ==========================================

-- Índices en polls
CREATE INDEX IF NOT EXISTS idx_polls_user_id ON polls(user_id);

-- Índices en comments
CREATE INDEX IF NOT EXISTS idx_comments_poll_id ON comments(poll_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);

-- Índices en content_reports
CREATE INDEX IF NOT EXISTS idx_content_reports_poll_id ON content_reports(poll_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_comment_id ON content_reports(comment_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_profile_id ON content_reports(profile_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_reported_user_id ON content_reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_reporter_id ON content_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_moderator_id ON content_reports(moderator_id);