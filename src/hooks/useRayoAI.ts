import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface RayoRequest {
  type: 'global_question' | 'poll_suggestion' | 'post_vote_insight' | 'moderation' | 'share_enhancement';
  data: any;
}

export interface RayoResponse {
  [key: string]: any;
}

export function useRayoAI() {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const callRayo = async (request: RayoRequest): Promise<RayoResponse | null> => {
    setLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('rayo-ai', {
        body: {
          ...request,
          userId: user?.id
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      return data;
    } catch (error) {
      console.error('Error calling Rayo AI:', error);
      toast({
        title: "⚡ Error de Rayo",
        description: error instanceof Error ? error.message : "No se pudo conectar con Rayo ⚡",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const generateGlobalQuestion = async (topic?: string) => {
    return callRayo({
      type: 'global_question',
      data: { topic }
    });
  };

  const generatePollSuggestion = async (userIdea: string) => {
    return callRayo({
      type: 'poll_suggestion',
      data: { userIdea }
    });
  };

  const generatePostVoteInsight = async (pollData: any, userVote: string, demographics?: any) => {
    return callRayo({
      type: 'post_vote_insight',
      data: { pollData, userVote, demographics }
    });
  };

  const moderateContent = async (title: string, description?: string, options?: string[]) => {
    return callRayo({
      type: 'moderation',
      data: { title, description, options }
    });
  };

  const enhanceShareText = async (pollTitle: string, platform?: string) => {
    return callRayo({
      type: 'share_enhancement',
      data: { pollTitle, platform }
    });
  };

  return {
    loading,
    generateGlobalQuestion,
    generatePollSuggestion,
    generatePostVoteInsight,
    moderateContent,
    enhanceShareText
  };
}