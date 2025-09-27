import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface EnhancedRayoRequest {
  type: 'trend_analysis' | 'timing_optimization' | 'audience_analysis' | 'popularity_prediction' | 'content_optimization' | 'competitive_analysis' | 'demographic_insights' | 'engagement_prediction' | 'content_clustering' | 'influence_mapping';
  data: any;
}

interface TrendAnalysis {
  trending_topics: string[];
  emerging_trends: string[];
  viral_predictions: string[];
  seasonal_opportunities: string[];
  demographic_insights: Record<string, string>;
  content_suggestions: string[];
  timing_recommendations: string;
  hashtag_recommendations: string[];
  engagement_forecast: string;
}

interface TimingOptimization {
  optimal_time: string;
  timezone_recommendations: Record<string, string>;
  day_analysis: string;
  hour_reasoning: string;
  alternative_times: string[];
  avoid_times: string[];
  engagement_boost: string;
  competition_level: 'low' | 'medium' | 'high';
  audience_activity: string;
}

interface AudienceAnalysis {
  demographic_breakdown: Record<string, number>;
  psychological_profiles: string[];
  voting_motivations: string[];
  emotional_triggers: string[];
  cultural_factors: string[];
  engagement_patterns: string;
  content_preferences: string[];
  decision_psychology: string;
  influence_factors: string[];
  personalization_tips: string;
}

interface PopularityPrediction {
  viral_score: number;
  popularity_prediction: 'Alto' | 'Medio' | 'Bajo';
  estimated_engagement: string;
  reach_projection: string;
  peak_time: string;
  longevity: string;
  viral_factors: string[];
  risk_factors: string[];
  optimization_suggestions: string[];
  similar_viral_content: string[];
  confidence_level: string;
}

interface ContentOptimization {
  optimized_title: string;
  engagement_hooks: string[];
  psychological_triggers: string[];
  improved_options: string[];
  call_to_action: string;
  visual_suggestions: string;
  hashtag_strategy: string[];
  description_enhancement: string;
  urgency_elements: string;
  social_proof: string;
  improvement_score: string;
}

interface CompetitiveAnalysis {
  competitor_polls: string[];
  market_gaps: string[];
  differentiation_opportunities: string[];
  competitive_advantages: string[];
  market_position: string;
  recommendation_strategy: string;
}

interface DemographicInsights {
  age_groups: Record<string, string>;
  geographic_distribution: Record<string, string>;
  interest_correlation: string[];
  behavioral_patterns: string[];
  engagement_preferences: string;
  optimal_content_style: string;
}

interface EngagementPrediction {
  predicted_engagement_rate: number;
  peak_engagement_time: string;
  engagement_drivers: string[];
  potential_reach: string;
  interaction_patterns: string[];
  virality_factors: string[];
}

interface ContentClustering {
  similar_content: string[];
  content_category: string;
  thematic_tags: string[];
  content_difficulty: string;
  target_demographics: string[];
  optimization_cluster: string;
}

interface InfluenceMapping {
  influence_score: number;
  key_influencers: string[];
  spread_patterns: string[];
  network_effects: string[];
  amplification_potential: string;
  collaboration_opportunities: string[];
}

export function useRayoEnhanced() {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const callRayoEnhanced = async (request: EnhancedRayoRequest): Promise<any | null> => {
    if (!user) {
      toast({
        title: "⚡ Acceso requerido",
        description: "Inicia sesión para usar funciones avanzadas de Rayo",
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
      toast({
        title: "⚡ Error de Rayo Avanzado",
        description: error instanceof Error ? error.message : "Error en funciones avanzadas de IA",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Analyze current trends and emerging topics
  const analyzeTrends = async (context?: any): Promise<TrendAnalysis | null> => {
    return callRayoEnhanced({
      type: 'trend_analysis',
      data: { context }
    });
  };

  // Optimize posting timing for maximum engagement
  const optimizeTiming = async (content: string, type?: string, audience?: string, region?: string): Promise<TimingOptimization | null> => {
    return callRayoEnhanced({
      type: 'timing_optimization',
      data: { content, type, audience, region }
    });
  };

  // Deep audience analysis and insights
  const analyzeAudience = async (pollData: any): Promise<AudienceAnalysis | null> => {
    return callRayoEnhanced({
      type: 'audience_analysis',
      data: pollData
    });
  };

  // Predict content popularity and viral potential
  const predictPopularity = async (title: string, type: string, category: string, options: string[], context?: any): Promise<PopularityPrediction | null> => {
    return callRayoEnhanced({
      type: 'popularity_prediction',
      data: { title, type, category, options, context }
    });
  };

  // Optimize content for maximum engagement
  const optimizeContent = async (title: string, description: string, options: string[], goal?: string, audience?: string): Promise<ContentOptimization | null> => {
    return callRayoEnhanced({
      type: 'content_optimization',
      data: { title, description, options, goal, audience }
    });
  };

  // Analyze competitors and market position
  const analyzeCompetition = async (category: string, pollData?: any): Promise<CompetitiveAnalysis | null> => {
    return callRayoEnhanced({
      type: 'competitive_analysis',
      data: { category, pollData }
    });
  };

  // Get deep demographic insights
  const getDemographicInsights = async (pollData: any, userBase?: any): Promise<DemographicInsights | null> => {
    return callRayoEnhanced({
      type: 'demographic_insights',
      data: { pollData, userBase }
    });
  };

  // Predict engagement metrics
  const predictEngagement = async (pollData: any, context?: any): Promise<EngagementPrediction | null> => {
    return callRayoEnhanced({
      type: 'engagement_prediction',
      data: { pollData, context }
    });
  };

  // Cluster similar content
  const clusterContent = async (pollData: any, existingPolls?: any[]): Promise<ContentClustering | null> => {
    return callRayoEnhanced({
      type: 'content_clustering',
      data: { pollData, existingPolls }
    });
  };

  // Map influence networks
  const mapInfluence = async (pollData: any, userNetwork?: any): Promise<InfluenceMapping | null> => {
    return callRayoEnhanced({
      type: 'influence_mapping',
      data: { pollData, userNetwork }
    });
  };

  return {
    loading,
    analyzeTrends,
    optimizeTiming,
    analyzeAudience,
    predictPopularity,
    optimizeContent,
    analyzeCompetition,
    getDemographicInsights,
    predictEngagement,
    clusterContent,
    mapInfluence
  };
}