import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Zap, 
  Brain, 
  Target, 
  TrendingUp, 
  Users, 
  Shield, 
  Eye, 
  Hash,
  BarChart3,
  Network,
  Sparkles,
  Crown
} from 'lucide-react';
import { useRayoAI } from '@/hooks/useRayoAI';
import { useRayoEnhanced } from '@/hooks/useRayoEnhanced';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface RayoAdvancedPanelProps {
  pollData?: {
    title: string;
    description?: string;
    options: string[];
    category: string;
    image_url?: string;
  };
  onAnalysisComplete?: (analysis: any) => void;
}

export const RayoAdvancedPanel = ({ pollData, onAnalysisComplete }: RayoAdvancedPanelProps) => {
  const [activeAnalysis, setActiveAnalysis] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<Record<string, any>>({});
  
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { 
    loading: basicLoading,
    analyzeImage,
    analyzeSentiment,
    generateHashtags,
    optimizePerformance,
    scoreSafety,
    predictViral,
    analyzeBehavior
  } = useRayoAI();
  
  const {
    loading: enhancedLoading,
    analyzeCompetition,
    getDemographicInsights,
    predictEngagement,
    clusterContent,
    mapInfluence
  } = useRayoEnhanced();

  const loading = basicLoading || enhancedLoading;

  const runAnalysis = async (type: string, analysisFunction: () => Promise<any>) => {
    if (!user) {
      toast.info('Inicia sesión para usar Rayo ⚡ AI Avanzado');
      return;
    }

    if (!isPro) {
      toast.info('Funciones avanzadas requieren Pro ⚡', {
        description: 'Actualiza tu plan para acceso completo a IA'
      });
      return;
    }

    setActiveAnalysis(type);
    
    try {
      const result = await analysisFunction();
      if (result) {
        setAnalysisResults(prev => ({ ...prev, [type]: result }));
        onAnalysisComplete?.(result);
        toast.success(`✨ Análisis ${type} completado!`);
      }
    } catch (error) {
      toast.error(`Error en análisis ${type}`, {
        description: 'Intenta de nuevo en unos momentos'
      });
    } finally {
      setActiveAnalysis(null);
    }
  };

  const renderAnalysisCard = (
    type: string,
    title: string,
    description: string,
    icon: React.ReactNode,
    analysisFunction: () => Promise<any>,
    resultComponent: (result: any) => React.ReactNode
  ) => {
    const result = analysisResults[type];
    const isActive = activeAnalysis === type;

    return (
      <Card className="glass-card h-full">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            {icon}
            {title}
            {isPro && <Badge variant="secondary" className="text-xs">Pro</Badge>}
          </CardTitle>
          <CardDescription className="text-sm">{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => runAnalysis(type, analysisFunction)}
            disabled={loading || !pollData}
            variant={isPro ? "default" : "outline"}
            className="w-full"
            size="sm"
          >
            {isActive ? (
              <>
                <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                Analizando...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 mr-2" />
                Ejecutar Análisis
              </>
            )}
          </Button>
          
          {result && (
            <div className="mt-4">
              {resultComponent(result)}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (!user) {
    return (
      <Card className="glass-card">
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Crown className="w-12 h-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Rayo ⚡ AI Avanzado</h3>
          <p className="text-muted-foreground mb-4">
            Inicia sesión para acceder a funciones avanzadas de IA
          </p>
          <Button variant="outline">Iniciar Sesión</Button>
        </CardContent>
      </Card>
    );
  }

  if (!isPro) {
    return (
      <Card className="glass-card">
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Crown className="w-12 h-12 text-primary mb-4" />
          <h3 className="text-lg font-semibold mb-2">Rayo ⚡ AI Avanzado</h3>
          <p className="text-muted-foreground mb-4">
            Actualiza a Pro para acceder a análisis avanzados de IA
          </p>
          <Button>Actualizar a Pro</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Brain className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-bold">Rayo ⚡ AI Avanzado</h2>
        <Badge className="bg-primary/20 text-primary">Pro</Badge>
      </div>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic">Análisis Básico</TabsTrigger>
          <TabsTrigger value="advanced">Análisis Avanzado</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pollData?.image_url && renderAnalysisCard(
              'image',
              'Análisis de Imagen',
              'Analiza elementos visuales y su impacto',
              <Eye className="w-4 h-4" />,
              () => analyzeImage(pollData.image_url!, pollData.title),
              (result) => (
                <div className="space-y-2 text-sm">
                  <p><strong>Descripción:</strong> {result.description}</p>
                  <p><strong>Potencial viral:</strong> {result.viral_potential}%</p>
                  <div className="flex flex-wrap gap-1">
                    {result.hashtags?.map((tag: string, i: number) => (
                      <Badge key={i} variant="outline" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )
            )}

            {renderAnalysisCard(
              'sentiment',
              'Análisis de Sentimiento',
              'Evalúa el tono y emociones del contenido',
              <Target className="w-4 h-4" />,
              () => analyzeSentiment(pollData?.title || '', pollData?.description),
              (result) => (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={result.sentiment === 'positivo' ? 'default' : result.sentiment === 'negativo' ? 'destructive' : 'secondary'}>
                      {result.sentiment}
                    </Badge>
                    <span>{Math.round(result.confidence * 100)}% confianza</span>
                  </div>
                  <p><strong>Tono:</strong> {result.tone}</p>
                  <p><strong>Engagement:</strong> {result.engagement_prediction}%</p>
                </div>
              )
            )}

            {renderAnalysisCard(
              'hashtags',
              'Generación de Hashtags',
              'Crea hashtags optimizados para máximo alcance',
              <Hash className="w-4 h-4" />,
              () => generateHashtags(pollData?.title || '', pollData?.description, pollData?.category),
              (result) => (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {result.best_combination?.map((tag: string, i: number) => (
                      <Badge key={i} variant="default" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Boost esperado: {result.engagement_boost}%
                  </p>
                </div>
              )
            )}

            {renderAnalysisCard(
              'safety',
              'Puntuación de Seguridad',
              'Evalúa la seguridad y apropiedad del contenido',
              <Shield className="w-4 h-4" />,
              () => scoreSafety(pollData?.title || '', 'poll'),
              (result) => (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={result.risk_level === 'bajo' ? 'default' : result.risk_level === 'alto' ? 'destructive' : 'secondary'}>
                      {result.risk_level}
                    </Badge>
                    <span>{Math.round(result.safety_score * 100)}%</span>
                  </div>
                  <p><strong>Estado:</strong> {result.approved ? '✅ Aprobado' : '❌ Revisar'}</p>
                  <p><strong>Guías:</strong> {result.community_guidelines}</p>
                </div>
              )
            )}

            {renderAnalysisCard(
              'viral',
              'Predicción Viral',
              'Predice el potencial de viralización',
              <TrendingUp className="w-4 h-4" />,
              () => predictViral(pollData || {}, {}),
              (result) => (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{Math.round(result.viral_score * 100)}%</Badge>
                    <span>{result.viral_probability}</span>
                  </div>
                  <p><strong>Alcance:</strong> {result.expected_reach}</p>
                  <p><strong>Pico:</strong> {result.peak_time_prediction}</p>
                </div>
              )
            )}
          </div>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderAnalysisCard(
              'competition',
              'Análisis Competitivo',
              'Analiza la competencia y oportunidades',
              <BarChart3 className="w-4 h-4" />,
              () => analyzeCompetition(pollData?.category || 'general', pollData),
              (result) => (
                <ScrollArea className="h-32 w-full">
                  <div className="space-y-2 text-sm">
                    <p><strong>Posición:</strong> {result.market_position}</p>
                    <p><strong>Ventajas:</strong></p>
                    <ul className="list-disc list-inside ml-2">
                      {result.competitive_advantages?.map((advantage: string, i: number) => (
                        <li key={i}>{advantage}</li>
                      ))}
                    </ul>
                  </div>
                </ScrollArea>
              )
            )}

            {renderAnalysisCard(
              'demographics',
              'Insights Demográficos',
              'Analiza patrones demográficos de la audiencia',
              <Users className="w-4 h-4" />,
              () => getDemographicInsights(pollData || {}, {}),
              (result) => (
                <ScrollArea className="h-32 w-full">
                  <div className="space-y-2 text-sm">
                    <p><strong>Estilo óptimo:</strong> {result.optimal_content_style}</p>
                    <p><strong>Preferencias:</strong> {result.engagement_preferences}</p>
                    <p><strong>Intereses:</strong></p>
                    <div className="flex flex-wrap gap-1">
                      {result.interest_correlation?.slice(0, 3).map((interest: string, i: number) => (
                        <Badge key={i} variant="outline" className="text-xs">{interest}</Badge>
                      ))}
                    </div>
                  </div>
                </ScrollArea>
              )
            )}

            {renderAnalysisCard(
              'engagement',
              'Predicción de Engagement',
              'Predice métricas de engagement específicas',
              <Target className="w-4 h-4" />,
              () => predictEngagement(pollData || {}, {}),
              (result) => (
                <div className="space-y-2 text-sm">
                  <p><strong>Tasa esperada:</strong> {Math.round(result.predicted_engagement_rate * 100)}%</p>
                  <p><strong>Pico:</strong> {result.peak_engagement_time}</p>
                  <p><strong>Alcance:</strong> {result.potential_reach}</p>
                </div>
              )
            )}

            {renderAnalysisCard(
              'influence',
              'Mapeo de Influencia',
              'Analiza redes de influencia y amplificación',
              <Network className="w-4 h-4" />,
              () => mapInfluence(pollData || {}, {}),
              (result) => (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{Math.round(result.influence_score * 100)}%</Badge>
                    <span>Score de influencia</span>
                  </div>
                  <p><strong>Amplificación:</strong> {result.amplification_potential}</p>
                </div>
              )
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};