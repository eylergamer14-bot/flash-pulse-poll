import { Card, CardContent } from '@/components/ui/card';
import { RayoBrand } from './RayoBrand';
import { TrendingUp, Users, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRayoAI } from '@/hooks/useRayoAI';
import { Skeleton } from '@/components/ui/skeleton';

interface PostVoteInsightProps {
  pollData: {
    id: string;
    title: string;
    results: Array<{
      option: string;
      votes: number;
      percentage: number;
    }>;
  };
  userVote: string;
  demographics?: {
    country?: string;
    age_group?: string;
    gender?: string;
  };
  className?: string;
}

export function PostVoteInsight({ 
  pollData, 
  userVote, 
  demographics, 
  className = '' 
}: PostVoteInsightProps) {
  const [insight, setInsight] = useState<string>('');
  const { generatePostVoteInsight, loading } = useRayoAI();

  useEffect(() => {
    const fetchInsight = async () => {
      const result = await generatePostVoteInsight(pollData, userVote, demographics);
      if (result?.insight) {
        setInsight(result.insight);
      }
    };

    fetchInsight();
  }, [pollData.id, userVote]);

  if (loading) {
    return (
      <Card className={`mt-4 border-2 border-blue-600/20 bg-gradient-to-r from-blue-50/50 to-yellow-50/50 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <RayoBrand variant="compact" size="sm" />
            <span className="text-sm font-medium text-muted-foreground">Analizando resultados...</span>
          </div>
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4" />
        </CardContent>
      </Card>
    );
  }

  if (!insight) return null;

  return (
    <Card className={`mt-4 border-2 border-blue-600/20 bg-gradient-to-r from-blue-50/50 to-yellow-50/50 hover:shadow-lg transition-all duration-200 ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-yellow-300" />
            </div>
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <RayoBrand variant="compact" size="sm" />
              <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                Insight Personalizado
              </span>
            </div>
            
            <p className="text-sm text-gray-700 leading-relaxed">
              {insight}
            </p>
            
            <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>Análisis en tiempo real</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>Basado en {pollData.results?.reduce((sum, r) => sum + (r.votes || 0), 0)?.toLocaleString() || '0'} votos</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}