-- PASO 1: Corrección inmediata de todos los contadores desincronizados
SELECT recalculate_poll_counts();

-- PASO 2: Crear trigger faltante para mantener comments_count sincronizado
-- Este trigger se dispara automáticamente en INSERT/DELETE de comentarios
DROP TRIGGER IF EXISTS update_comment_counts ON public.comments;

CREATE TRIGGER update_comment_counts
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_comment_counts_trigger();

-- PASO 3: Función de auditoría para detectar futuras discrepancias
CREATE OR REPLACE FUNCTION public.audit_poll_counts()
RETURNS TABLE(
  poll_id uuid, 
  expected_comments bigint, 
  actual_comments integer, 
  difference integer,
  poll_title text
) 
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.id as poll_id,
    (SELECT COUNT(*) FROM public.comments WHERE poll_id = p.id) as expected_comments,
    p.comments_count as actual_comments,
    (p.comments_count - (SELECT COUNT(*) FROM public.comments WHERE poll_id = p.id)::integer) as difference,
    p.title as poll_title
  FROM public.polls p
  WHERE p.comments_count != (SELECT COUNT(*) FROM public.comments WHERE poll_id = p.id)
  ORDER BY ABS(p.comments_count - (SELECT COUNT(*) FROM public.comments WHERE poll_id = p.id)::integer) DESC;
$$;

-- Verificar que el trigger quedó activo
DO $$
DECLARE
  trigger_count integer;
BEGIN
  SELECT COUNT(*) INTO trigger_count
  FROM pg_trigger 
  WHERE tgname = 'update_comment_counts' AND tgenabled = 'O';
  
  IF trigger_count = 0 THEN
    RAISE EXCEPTION 'Trigger update_comment_counts no se creó correctamente';
  END IF;
  
  RAISE NOTICE 'Trigger update_comment_counts creado y activo correctamente';
END $$;