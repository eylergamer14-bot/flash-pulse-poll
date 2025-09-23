-- Crear encuestas de demostración para resolver el error de carga

-- Crear un usuario demo para las encuestas
INSERT INTO public.profiles (user_id, username, display_name, avatar_url, bio, is_verified) 
SELECT 
  gen_random_uuid(),
  'demo_user',
  'Usuario Demo',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
  'Creador de encuestas de demostración',
  true
WHERE NOT EXISTS (SELECT 1 FROM public.profiles WHERE username = 'demo_user');

-- Obtener el user_id del usuario demo
WITH demo_user AS (
  SELECT user_id FROM public.profiles WHERE username = 'demo_user' LIMIT 1
)

-- Insertar encuesta global diaria
INSERT INTO public.polls (
  id, user_id, type, title, description, category, is_global, is_sponsored, 
  votes_count, likes_count, trending_score, created_at
)
SELECT 
  gen_random_uuid(),
  demo_user.user_id,
  'poll',
  '🌟 ¿Cuál es tu red social favorita en 2024?',
  'Descubre cuál es la plataforma que más conquista corazones este año',
  'tech',
  true,
  false,
  128,
  45,
  95.5,
  now() - interval '2 hours'
FROM demo_user;

-- Insertar encuestas comunitarias
INSERT INTO public.polls (
  id, user_id, type, title, description, category, is_global, is_sponsored,
  votes_count, likes_count, trending_score, created_at
)
SELECT 
  gen_random_uuid(),
  demo_user.user_id,
  'versus',
  '⚽ Champions League: ¿Quién llega a la final?',
  'El duelo más esperado del fútbol europeo',
  'sports',
  false,
  false,
  89,
  23,
  87.2,
  now() - interval '4 hours'
FROM demo_user
WHERE EXISTS (SELECT 1 FROM demo_user);

INSERT INTO public.polls (
  id, user_id, type, title, description, category, is_global, is_sponsored,
  votes_count, likes_count, trending_score, created_at
)
SELECT 
  gen_random_uuid(),
  demo_user.user_id,
  'poll',
  '🎬 Mejor película del año',
  '¿Cuál merece el Oscar a mejor película?',
  'entertainment',
  false,
  false,
  156,
  67,
  92.8,
  now() - interval '6 hours'
FROM demo_user
WHERE EXISTS (SELECT 1 FROM demo_user);

INSERT INTO public.polls (
  id, user_id, type, title, description, category, is_global, is_sponsored,
  votes_count, likes_count, trending_score, created_at
)
SELECT 
  gen_random_uuid(),
  demo_user.user_id,
  'poll',
  '☕ ¿Cómo prefieres tu café?',
  'La eterna pregunta matutina',
  'lifestyle',
  false,
  false,
  203,
  78,
  88.4,
  now() - interval '1 day'
FROM demo_user
WHERE EXISTS (SELECT 1 FROM demo_user);

-- Ahora insertar las opciones para cada encuesta

-- Opciones para encuesta global (redes sociales)
WITH global_poll AS (
  SELECT id FROM public.polls WHERE title LIKE '%red social favorita%' LIMIT 1
)
INSERT INTO public.poll_options (poll_id, text, image_url, order_index, votes_count)
SELECT 
  global_poll.id,
  option_data.text,
  option_data.image_url,
  option_data.order_index,
  option_data.votes_count
FROM global_poll,
(VALUES 
  ('Instagram', 'https://images.unsplash.com/photo-1611262588024-d12430b98920?w=200&h=150&fit=crop', 0, 48),
  ('TikTok', 'https://images.unsplash.com/photo-1611605698335-8b1569810432?w=200&h=150&fit=crop', 1, 35),
  ('Twitter/X', 'https://images.unsplash.com/photo-1609572316743-e865e87f8d9b?w=200&h=150&fit=crop', 2, 28),
  ('LinkedIn', 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=200&h=150&fit=crop', 3, 17)
) AS option_data(text, image_url, order_index, votes_count);

-- Opciones para Champions League (versus)
WITH champions_poll AS (
  SELECT id FROM public.polls WHERE title LIKE '%Champions League%' LIMIT 1
)
INSERT INTO public.poll_options (poll_id, text, image_url, order_index, votes_count)
SELECT 
  champions_poll.id,
  option_data.text,
  option_data.image_url,
  option_data.order_index,
  option_data.votes_count
FROM champions_poll,
(VALUES 
  ('Real Madrid', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=200&h=150&fit=crop', 0, 52),
  ('Manchester City', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=200&h=150&fit=crop', 1, 37)
) AS option_data(text, image_url, order_index, votes_count);

-- Opciones para películas del año
WITH movie_poll AS (
  SELECT id FROM public.polls WHERE title LIKE '%película del año%' LIMIT 1
)
INSERT INTO public.poll_options (poll_id, text, image_url, order_index, votes_count)
SELECT 
  movie_poll.id,
  option_data.text,
  option_data.image_url,
  option_data.order_index,
  option_data.votes_count
FROM movie_poll,
(VALUES 
  ('Oppenheimer', 'https://images.unsplash.com/photo-1594736797933-d0401ba2fe65?w=200&h=150&fit=crop', 0, 67),
  ('Barbie', 'https://images.unsplash.com/photo-1515405295579-ba7b45403062?w=200&h=150&fit=crop', 1, 45),
  ('Dune: Parte Dos', 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=200&h=150&fit=crop', 2, 28),
  ('Spider-Man: Across the Spider-Verse', 'https://images.unsplash.com/photo-1635863138275-d9864d3e8598?w=200&h=150&fit=crop', 3, 16)
) AS option_data(text, image_url, order_index, votes_count);

-- Opciones para café
WITH coffee_poll AS (
  SELECT id FROM public.polls WHERE title LIKE '%café%' LIMIT 1
)
INSERT INTO public.poll_options (poll_id, text, image_url, order_index, votes_count)
SELECT 
  coffee_poll.id,
  option_data.text,
  option_data.image_url,
  option_data.order_index,
  option_data.votes_count
FROM coffee_poll,
(VALUES 
  ('Espresso solo', 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=200&h=150&fit=crop', 0, 78),
  ('Cappuccino', 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=200&h=150&fit=crop', 1, 65),
  ('Latte', 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=200&h=150&fit=crop', 2, 42),
  ('Americano', 'https://images.unsplash.com/photo-1497636577773-f1231844b336?w=200&h=150&fit=crop', 3, 18)
) AS option_data(text, image_url, order_index, votes_count);