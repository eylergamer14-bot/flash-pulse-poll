import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface RayoRequest {
  type: 'global_question' | 'poll_suggestion' | 'post_vote_insight' | 'moderation' | 'share_enhancement' | 'trend_analysis' | 'timing_optimization' | 'audience_analysis' | 'popularity_prediction' | 'content_optimization';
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
    if (!user) {
      toast({
        title: "⚡ Acceso requerido",
        description: "Inicia sesión para usar Rayo ⚡ AI",
        variant: "destructive"
      });
      return null;
    }

    setLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('rayo-ai', {
        body: {
          ...request,
          userId: user.id
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      return data;
    } catch (error) {
      
      // Enhanced error messages
      const errorMessage = error instanceof Error ? error.message : "Error desconocido";
      let userMessage = "No se pudo conectar con Rayo ⚡";
      
      if (errorMessage.includes('rate limit')) {
        userMessage = "Demasiadas solicitudes. Intenta en unos minutos ⏰";
      } else if (errorMessage.includes('timeout')) {
        userMessage = "Rayo está sobrecargado. Intenta de nuevo 🔄";
      } else if (errorMessage.includes('unauthorized')) {
        userMessage = "Necesitas una suscripción activa para usar Rayo ⚡";
      }
      
      toast({
        title: "⚡ Error de Rayo",
        description: userMessage,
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

  const generatePollSuggestionStream = async (
    userIdea: string,
    onToken: (token: string) => void,
    onComplete: () => void,
    onError?: (error: string) => void
  ) => {
    if (!user) {
      toast({
        title: "⚡ Acceso requerido",
        description: "Inicia sesión para usar Rayo ⚡ AI",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const response = await fetch(
        `https://hcwrwxqrupnhtflndxsv.supabase.co/functions/v1/rayo-ai-streaming`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            userIdea,
            userId: user.id
          })
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No reader available');
      }

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === 'data: [DONE]') continue;
          if (!trimmed.startsWith('data: ')) continue;

          try {
            const json = JSON.parse(trimmed.slice(6));
            if (json.token) {
              onToken(json.token);
            }
          } catch (e) {
            console.error('Parse error:', e);
          }
        }
      }

      onComplete();
    } catch (error) {
      console.error('Streaming error:', error);
      
      // Fallback: usar método tradicional
      if (onError) {
        onError('Usando método alternativo...');
      }
      
      const fallbackResult = await generatePollSuggestion(userIdea);
      if (fallbackResult) {
        const text = JSON.stringify(fallbackResult, null, 2);
        for (const char of text) {
          onToken(char);
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        onComplete();
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    generateGlobalQuestion,
    generatePollSuggestion,
    generatePostVoteInsight,
    moderateContent,
    enhanceShareText,
    generatePollSuggestionStream
  };
}