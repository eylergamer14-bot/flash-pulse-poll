-- Eliminar la función obsoleta get_trending_polls_with_decay que solo acepta limit_count
-- Esta función está causando el error PGRST23 debido a sobrecarga de funciones
DROP FUNCTION IF EXISTS public.get_trending_polls_with_decay(integer);

-- La función con ambos parámetros (limit_count y offset_param) se mantiene intacta
-- Verificar que la función completa existe
SELECT proname, proargtypes 
FROM pg_proc 
WHERE proname = 'get_trending_polls_with_decay' 
AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');