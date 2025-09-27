import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface RayoRequest {
  type: 'global_question' | 'poll_suggestion' | 'post_vote_insight' | 'moderation' | 'share_enhancement' | 'trend_analysis' | 'timing_optimization' | 'audience_analysis' | 'popularity_prediction' | 'content_optimization' | 'image_analysis' | 'sentiment_analysis' | 'hashtag_generation' | 'performance_optimization' | 'safety_scoring' | 'viral_prediction' | 'behavior_analysis';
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

  const analyzeImage = async (imageUrl: string, context?: string) => {
    return callRayo({
      type: 'image_analysis',
      data: { imageUrl, context }
    });
  };

  const analyzeSentiment = async (text: string, context?: string) => {
    return callRayo({
      type: 'sentiment_analysis',
      data: { text, context }
    });
  };

  const generateHashtags = async (title: string, description?: string, category?: string) => {
    return callRayo({
      type: 'hashtag_generation',
      data: { title, description, category }
    });
  };

  const optimizePerformance = async (pollData: any, metrics: any) => {
    return callRayo({
      type: 'performance_optimization',
      data: { pollData, metrics }
    });
  };

  const scoreSafety = async (content: string, type: 'poll' | 'comment' | 'message') => {
    return callRayo({
      type: 'safety_scoring',
      data: { content, type }
    });
  };

  const predictViral = async (pollData: any, userMetrics?: any) => {
    return callRayo({
      type: 'viral_prediction',
      data: { pollData, userMetrics }
    });
  };

  const analyzeBehavior = async (userActions: any[], pollData?: any) => {
    return callRayo({
      type: 'behavior_analysis',
      data: { userActions, pollData }
    });
  };

  return {
    loading,
    generateGlobalQuestion,
    generatePollSuggestion,
    generatePostVoteInsight,
    moderateContent,
    enhanceShareText,
    analyzeImage,
    analyzeSentiment,
    generateHashtags,
    optimizePerformance,
    scoreSafety,
    predictViral,
    analyzeBehavior
  };
}