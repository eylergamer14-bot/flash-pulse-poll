-- Insertar datos de prueba para FlashPolls

-- Primero, insertar usuarios de prueba en profiles
INSERT INTO public.profiles (user_id, username, display_name, bio, avatar_url, is_verified, is_admin) VALUES 
  (gen_random_uuid(), 'admin_flash', 'Admin FlashPolls', 'Administrador oficial de FlashPolls', 'https://ui-avatars.com/api/?name=Admin&background=007BFF&color=fff', true, true),
  (gen_random_uuid(), 'maria_polls', 'María González', 'Creadora de encuestas divertidas 🎊', 'https://ui-avatars.com/api/?name=Maria&background=FF5C00&color=fff', true, false),
  (gen_random_uuid(), 'tech_guru', 'Tech Guru', 'Experto en tecnología y gadgets', 'https://ui-avatars.com/api/?name=Tech&background=28A745&color=fff', true, false),
  (gen_random_uuid(), 'sports_fan', 'Deportes Fan', 'Todo sobre deportes y competencias', 'https://ui-avatars.com/api/?name=Sports&background=DC3545&color=fff', false, false);

-- Insertar Global Daily Poll
WITH admin_user AS (
  SELECT user_id FROM public.profiles WHERE username = 'admin_flash' LIMIT 1
),
global_poll AS (
  INSERT INTO public.polls (user_id, title, description, category, type, is_global, is_active, expires_at)
  SELECT 
    admin_user.user_id,
    '🚀 ¿Cuál será la próxima gran innovación tecnológica?',
    'Vota por la tecnología que crees que cambiará más nuestras vidas en los próximos 5 años',
    'tech',
    'poll',
    true,
    true,
    NOW() + INTERVAL '23 hours 50 minutes'
  FROM admin_user
  RETURNING id, user_id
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

-- Insertar encuestas de ejemplo
WITH users AS (
  SELECT user_id, username FROM public.profiles WHERE username IN ('maria_polls', 'tech_guru', 'sports_fan')
),
sample_polls AS (
  INSERT INTO public.polls (user_id, title, description, category, type, is_global, trending_score, votes_count, likes_count)
  VALUES 
    (
      (SELECT user_id FROM users WHERE username = 'maria_polls'),
      '🎵 ¿Cuál es tu género musical favorito?',
      'Descubramos qué tipo de música prefiere nuestra comunidad',
      'music',
      'poll',
      false,
      95.5,
      234,
      45
    ),
    (
      (SELECT user_id FROM users WHERE username = 'tech_guru'),
      '📱 iPhone vs Android: La batalla definitiva',
      'El eterno debate: ¿iOS o Android? ¿Cuál prefieres y por qué?',
      'tech',
      'versus',
      false,
      87.2,
      189,
      32
    ),
    (
      (SELECT user_id FROM users WHERE username = 'sports_fan'),
      '⚽ ¿Quién ganará el próximo mundial?',
      'Predicciones para la próxima Copa Mundial de Fútbol',
      'sports',
      'poll',
      false,
      76.8,
      156,
      28
    ),
    (
      (SELECT user_id FROM users WHERE username = 'maria_polls'),
      '🍕 Pizza vs Hamburguesa',
      '¿Cuál es la comida rápida suprema? El debate que divide generaciones',
      'food',
      'versus',
      false,
      82.1,
      198,
      38
    )
  RETURNING id, title, type
)
SELECT * FROM sample_polls;

-- Insertar opciones para las encuestas
WITH poll_data AS (
  SELECT p.id, p.title, p.type, pr.user_id
  FROM public.polls p
  JOIN public.profiles pr ON p.user_id = pr.user_id
  WHERE pr.username IN ('maria_polls', 'tech_guru', 'sports_fan')
)
INSERT INTO public.poll_options (poll_id, text, order_index, votes_count)
SELECT 
  poll_data.id,
  CASE poll_data.title
    WHEN '🎵 ¿Cuál es tu género musical favorito?' THEN 
      unnest(ARRAY['Rock/Metal', 'Pop/Reggaeton', 'Jazz/Blues', 'Electrónica/EDM', 'Hip-Hop/Rap', 'Clásica/Instrumental'])
    WHEN '📱 iPhone vs Android: La batalla definitiva' THEN 
      unnest(ARRAY['iPhone (iOS)', 'Android'])
    WHEN '⚽ ¿Quién ganará el próximo mundial?' THEN 
      unnest(ARRAY['Brasil', 'Argentina', 'Francia', 'España', 'Inglaterra', 'Alemania'])
    WHEN '🍕 Pizza vs Hamburguesa' THEN 
      unnest(ARRAY['Pizza 🍕', 'Hamburguesa 🍔'])
  END,
  CASE poll_data.title
    WHEN '🎵 ¿Cuál es tu género musical favorito?' THEN 
      generate_series(0, 5)
    WHEN '📱 iPhone vs Android: La batalla definitiva' THEN 
      generate_series(0, 1)
    WHEN '⚽ ¿Quién ganará el próximo mundial?' THEN 
      generate_series(0, 5)
    WHEN '🍕 Pizza vs Hamburguesa' THEN 
      generate_series(0, 1)
  END,
  CASE poll_data.title
    WHEN '🎵 ¿Cuál es tu género musical favorito?' THEN 
      unnest(ARRAY[65, 78, 23, 45, 18, 5])
    WHEN '📱 iPhone vs Android: La batalla definitiva' THEN 
      unnest(ARRAY[89, 100])
    WHEN '⚽ ¿Quién ganará el próximo mundial?' THEN 
      unnest(ARRAY[45, 38, 28, 25, 15, 5])
    WHEN '🍕 Pizza vs Hamburguesa' THEN 
      unnest(ARRAY[120, 78])
  END
FROM poll_data
WHERE 
  (poll_data.title = '🎵 ¿Cuál es tu género musical favorito?' AND generate_series(0, 5) IS NOT NULL) OR
  (poll_data.title = '📱 iPhone vs Android: La batalla definitiva' AND generate_series(0, 1) IS NOT NULL) OR
  (poll_data.title = '⚽ ¿Quién ganará el próximo mundial?' AND generate_series(0, 5) IS NOT NULL) OR
  (poll_data.title = '🍕 Pizza vs Hamburguesa' AND generate_series(0, 1) IS NOT NULL);

-- Actualizar contadores de polls en profiles basado en polls creados
UPDATE public.profiles 
SET polls_count = (
  SELECT COUNT(*) 
  FROM public.polls 
  WHERE polls.user_id = profiles.user_id
);

-- Insertar algunos likes de ejemplo
WITH poll_ids AS (
  SELECT id FROM public.polls WHERE is_global = false
),
user_ids AS (
  SELECT user_id FROM public.profiles WHERE username != 'admin_flash'
)
INSERT INTO public.likes (poll_id, user_id)
SELECT 
  poll_ids.id,
  user_ids.user_id
FROM poll_ids, user_ids
WHERE random() > 0.6; -- Solo algunos likes aleatorios