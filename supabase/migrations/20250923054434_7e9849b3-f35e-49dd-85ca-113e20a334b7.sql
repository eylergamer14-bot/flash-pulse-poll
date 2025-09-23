-- Crear solo una encuesta global de ejemplo sin depender de auth.uid()
-- Usaremos el primer usuario admin disponible o crearemos datos genéricos

DO $$
DECLARE
    admin_user_id UUID;
    poll_id UUID;
BEGIN
    -- Buscar un usuario admin existente
    SELECT user_id INTO admin_user_id 
    FROM public.profiles 
    WHERE is_admin = true 
    LIMIT 1;
    
    -- Si no hay admin, usar el primer usuario disponible
    IF admin_user_id IS NULL THEN
        SELECT user_id INTO admin_user_id 
        FROM public.profiles 
        LIMIT 1;
    END IF;
    
    -- Solo crear la encuesta si hay al menos un usuario
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO public.polls (user_id, title, description, category, type, is_global, is_active, expires_at, votes_count, likes_count)
        VALUES (
            admin_user_id,
            '🚀 ¿Cuál será la próxima gran innovación tecnológica?',
            'Vota por la tecnología que crees que cambiará más nuestras vidas en los próximos 5 años',
            'tech',
            'poll',
            true,
            true,
            NOW() + INTERVAL '23 hours 50 minutes',
            3810,
            145
        ) RETURNING id INTO poll_id;

        -- Insertar opciones para la encuesta global
        INSERT INTO public.poll_options (poll_id, text, order_index, votes_count) 
        VALUES 
            (poll_id, 'Inteligencia Artificial Avanzada', 0, 1250),
            (poll_id, 'Realidad Virtual/Aumentada', 1, 890),
            (poll_id, 'Vehículos Autónomos', 2, 670),
            (poll_id, 'Computación Cuántica', 3, 420),
            (poll_id, 'Biotecnología y Medicina Personalizada', 4, 580);

        RAISE NOTICE 'Encuesta global creada exitosamente con ID: %', poll_id;
    ELSE
        RAISE NOTICE 'No se encontraron usuarios. La encuesta global se creará cuando existan usuarios en la aplicación.';
    END IF;
END $$;