-- Add fields for message management (delete, edit functionality)
ALTER TABLE public.messages 
ADD COLUMN is_deleted boolean DEFAULT false NOT NULL,
ADD COLUMN is_edited boolean DEFAULT false NOT NULL, 
ADD COLUMN edited_at timestamp with time zone DEFAULT NULL,
ADD COLUMN original_content text DEFAULT NULL;

-- Add indexes for performance
CREATE INDEX idx_messages_is_deleted ON public.messages(is_deleted);
CREATE INDEX idx_messages_is_edited ON public.messages(is_edited);