-- Crear datos de prueba simplificados para FlashPolls
-- Solo crear una encuesta global de prueba sin necesidad de usuarios específicos

-- Insertar Global Daily Poll con usuario existente (el que esté creando esta migration)
INSERT INTO public.polls (user_id, title, description, category, type, is_global, is_active, expires_at, votes_count, likes_count)
VALUES (
  auth.uid(),
  '🚀 ¿Cuál será la próxima gran innovación tecnológica?',
  'Vota por la tecnología que crees que cambiará más nuestras vidas en los próximos 5 años',
  'tech',
  'poll',
  true,
  true,
  NOW() + INTERVAL '23 hours 50 minutes',
  3810,
  145
);

-- Obtener el ID de la poll recién creada e insertar opciones
WITH global_poll AS (
  SELECT id FROM public.polls 
  WHERE is_global = true 
  AND user_id = auth.uid() 
  ORDER BY created_at DESC 
  LIMIT 1
)
INSERT INTO public.poll_options (poll_id, text, order_index, votes_count) 
SELECT 
  global_poll.id,
  unnest(ARRAY[
    'Inteligencia Artificial Avanzada',
    'Realidad Virtual/Aumentada',
    'Vehículos Autónomos',
    'Computación Cuántica',
    'Biotecnología y Medicina Personalizada'
  ]),
  generate_series(0, 4),
  unnest(ARRAY[1250, 890, 670, 420, 580])
FROM global_poll;