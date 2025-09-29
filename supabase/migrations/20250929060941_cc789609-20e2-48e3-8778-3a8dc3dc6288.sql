-- Habilitar replica identity completa para capturar datos completos en tiempo real
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;

-- Agregar las tablas a la publicación de real-time para habilitar transmisión instantánea
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;