import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { RayoBrand } from './RayoBrand';
import { useRayoEnhanced } from '@/hooks/useRayoEnhanced';
import { useSubscription } from '@/hooks/useSubscription';
import { 
  TrendingUp, 
  Clock, 
  Users, 
  Target, 
  Sparkles, 
  Loader2, 
  Crown,
  BarChart3,
  Brain,
  Rocket
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface RayoAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pollData?: {
    title: string;
    description?: string;
    options: string[];
    category: string;
  };
}

export function RayoAnalyticsModal({ 
  isOpen, 
  onClose, 
  pollData 
}: RayoAnalyticsModalProps) {
  const [activeTab, setActiveTab] = useState('trends');
  const [analytics, setAnalytics] = useState<any>({});
  const { 
    loading, 
    analyzeTrends, 
    optimizeTiming, 
    analyzeAudience, 
    predictPopularity,
    optimizeContent 
  } = useRayoEnhanced();
  const { isPro } = useSubscription();
  const { toast } = useToast();

  const runAnalysis = async (type: string) => {
    if (!isPro) {
      toast({
        title: "⚡ Función Pro",
        description: "Necesitas ser Pro para análisis avanzados",
        variant: "destructive"
      });
      return;
    }

    try {
      let result;
      switch (type) {
        case 'trends':
          result = await analyzeTrends(pollData);
          break;
        case 'timing':
          result = await optimizeTiming(
            pollData?.title || '', 
            'poll', 
            'general', 
            'latinoamerica'
          );
          break;
        case 'audience':
          result = await analyzeAudience(pollData);
          break;
        case 'popularity':
          result = await predictPopularity(
            pollData?.title || '',
            'poll',
            pollData?.category || 'general',
            pollData?.options || []
          );
          break;
        case 'optimization':
          result = await optimizeContent(
            pollData?.title || '',
            pollData?.description || '',
            pollData?.options || []
          );
          break;
      }

      if (result) {
        setAnalytics(prev => ({ ...prev, [type]: result }));
        toast({
          title: "⚡ Análisis completado",
          description: "Nuevos insights disponibles",
        });
      }
    } catch (error) {
      toast({
        title: "Error en análisis",
        description: "No se pudo completar el análisis",
        variant: "destructive"
      });
    }
  };

  const TrendsAnalysis = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Análisis de Tendencias</h3>
        <Button 
          onClick={() => runAnalysis('trends')} 
          disabled={loading}
          size="sm"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
          Analizar
        </Button>
      </div>

      {analytics.trends && (
        <div className="grid gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Tendencias Actuales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {analytics.trends.trending_topics?.map((topic: string, index: number) => (
                <Badge key={index} variant="secondary" className="mr-2 mb-1">
                  🔥 {topic}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Predicciones Virales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {analytics.trends.viral_predictions?.map((prediction: string, index: number) => (
                <div key={index} className="flex items-center gap-2">
                  <Rocket className="w-3 h-3 text-primary" />
                  <span className="text-sm">{prediction}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Recomendaciones</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm font-medium">📅 Timing: {analytics.trends.timing_recommendations}</p>
                <div className="flex flex-wrap gap-1">
                  {analytics.trends.hashtag_recommendations?.map((tag: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  const TimingOptimization = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Optimización de Timing</h3>
        <Button 
          onClick={() => runAnalysis('timing')} 
          disabled={loading}
          size="sm"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clock className="w-4 h-4" />}
          Analizar
        </Button>
      </div>

      {analytics.timing && (
        <div className="grid gap-4">
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Momento Óptimo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary mb-2">
                {analytics.timing.optimal_time}
              </div>
              <p className="text-sm text-muted-foreground">
                {analytics.timing.hour_reasoning}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Horarios por Región</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(analytics.timing.timezone_recommendations || {}).map(([country, time]) => (
                <div key={country} className="flex justify-between">
                  <span className="capitalize">{country}:</span>
                  <span className="font-mono">{time as string}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Mejora Esperada
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold text-green-600 mb-2">
                +{analytics.timing.engagement_boost} engagement
              </div>
              <Progress 
                value={parseInt(analytics.timing.engagement_boost) || 0} 
                className="h-2"
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  const PopularityPrediction = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Predicción de Popularidad</h3>
        <Button 
          onClick={() => runAnalysis('popularity')} 
          disabled={loading}
          size="sm"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
          Predecir
        </Button>
      </div>

      {analytics.popularity && (
        <div className="grid gap-4">
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-600" />
                Score Viral
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-3xl font-bold text-yellow-600">
                  {analytics.popularity.viral_score}
                </span>
                <span className="text-yellow-600">/100</span>
              </div>
              <Progress 
                value={analytics.popularity.viral_score} 
                className="h-3 mb-2"
              />
              <Badge variant={
                analytics.popularity.viral_score > 70 ? 'default' : 
                analytics.popularity.viral_score > 40 ? 'secondary' : 'outline'
              }>
                {analytics.popularity.popularity_prediction}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Proyección de Alcance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span>Engagement estimado:</span>
                <span className="font-semibold">{analytics.popularity.estimated_engagement}</span>
              </div>
              <div className="flex justify-between">
                <span>Alcance proyectado:</span>
                <span className="font-semibold">{analytics.popularity.reach_projection}</span>
              </div>
              <div className="flex justify-between">
                <span>Pico esperado:</span>
                <span className="font-semibold">{analytics.popularity.peak_time}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Factores de Éxito</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {analytics.popularity.viral_factors?.map((factor: string, index: number) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">{factor}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" aria-describedby="rayo-analytics-description">
        <DialogHeader className="space-y-3">
          <DialogTitle className="flex items-center gap-2">
            <RayoBrand variant="default" size="lg" />
            <span>Analytics Avanzado</span>
            {isPro && <Badge className="bg-yellow-500 text-black"><Crown className="w-3 h-3 mr-1" />Pro</Badge>}
          </DialogTitle>
          <DialogDescription id="rayo-analytics-description">
            Análisis avanzado con inteligencia artificial para optimizar tus encuestas y maximizar su impacto
          </DialogDescription>
        </DialogHeader>

        {!isPro && (
          <Card className="border-yellow-400 bg-yellow-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-5 h-5 text-yellow-600" />
                <span className="font-semibold text-yellow-800">Analytics Pro Exclusivo</span>
              </div>
              <p className="text-sm text-yellow-700">
                Accede a análisis avanzados de IA con una suscripción Pro
              </p>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="trends" className="text-xs">
              <TrendingUp className="w-3 h-3 mr-1" />
              Tendencias
            </TabsTrigger>
            <TabsTrigger value="timing" className="text-xs">
              <Clock className="w-3 h-3 mr-1" />
              Timing
            </TabsTrigger>
            <TabsTrigger value="popularity" className="text-xs">
              <Sparkles className="w-3 h-3 mr-1" />
              Popularidad
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trends" className="mt-4">
            <TrendsAnalysis />
          </TabsContent>

          <TabsContent value="timing" className="mt-4">
            <TimingOptimization />
          </TabsContent>

          <TabsContent value="popularity" className="mt-4">
            <PopularityPrediction />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={onClose} variant="outline">
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}