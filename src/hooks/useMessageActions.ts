import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useMessageActions = () => {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const canEditMessage = (messageCreatedAt: string, senderId: string) => {
    if (!user || senderId !== user.id) return false;
    
    const messageTime = new Date(messageCreatedAt);
    const now = new Date();
    const timeDiff = now.getTime() - messageTime.getTime();
    const fiveMinutes = 5 * 60 * 1000; // 5 minutes in milliseconds
    
    return timeDiff <= fiveMinutes;
  };

  const canDeleteMessage = (messageCreatedAt: string, senderId: string) => {
    if (!user || senderId !== user.id) return false;
    
    const messageTime = new Date(messageCreatedAt);
    const now = new Date();
    const timeDiff = now.getTime() - messageTime.getTime();
    const tenMinutes = 10 * 60 * 1000; // 10 minutes in milliseconds
    
    return timeDiff <= tenMinutes;
  };

  const editMessage = async (messageId: string, newContent: string) => {
    if (!user || !newContent.trim()) {
      throw new Error('Contenido inválido');
    }

    setLoading(true);
    
    try {
      // Get current message to store as original content if not already edited
      const { data: currentMessage, error: fetchError } = await supabase
        .from('messages')
        .select('content, is_edited, original_content')
        .eq('id', messageId)
        .single();

      if (fetchError) throw fetchError;

      const updateData: any = {
        content: newContent.trim(),
        is_edited: true,
        edited_at: new Date().toISOString(),
      };

      // Store original content only if this is the first edit
      if (!currentMessage.is_edited) {
        updateData.original_content = currentMessage.content;
      }

      const { error } = await supabase
        .from('messages')
        .update(updateData)
        .eq('id', messageId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error editing message:', error);
      throw new Error('Error al editar el mensaje');
    } finally {
      setLoading(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!user) {
      throw new Error('Usuario no autenticado');
    }

    setLoading(true);
    
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_deleted: true })
        .eq('id', messageId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error deleting message:', error);
      throw new Error('Error al eliminar el mensaje');
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    canEditMessage,
    canDeleteMessage,
    editMessage,
    deleteMessage,
  };
};