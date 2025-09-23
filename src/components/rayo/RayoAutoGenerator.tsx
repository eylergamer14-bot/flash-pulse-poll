import { useState, useEffect } from 'react';
import { Calendar, Globe, TrendingUp, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRayoAI } from '@/hooks/useRayoAI';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface GeneratedQuestion {
  id: string;
  question: string;
  category: string;
  options: string[];
  reasoning: string;
  trending_topic?: string;
  created_at: string;
}

export const RayoAutoGenerator = () => {
  const { user, profile } = useAuth();
  const { generateGlobalQuestion, loading } = useRayoAI();
  const [generatedQuestion, setGeneratedQuestion] = useState<GeneratedQuestion | null>(null);
  const [lastGenerated, setLastGenerated] = useState<string | null>(null);

  const trendingTopics = [
    'Inteligencia Artificial',
    'Sostenibilidad',
    'Futuro del Trabajo',
    'Tecnología Móvil',
    'Cambio Climático',
    'Realidad Virtual',
    'Criptomonedas',
    'Salud Mental'
  ];

  const generateDailyQuestion = async (topic?: string) => {
    try {
      const result = await generateGlobalQuestion(topic);
      
      if (result) {
        const question: GeneratedQuestion = {
          id: `gen_${Date.now()}`,
          question: result.question || result.title,
          category: result.category || 'general',
          options: result.options || [],
          reasoning: result.reasoning || 'Generado automáticamente por Rayo ⚡ AI',
          trending_topic: topic,
          created_at: new Date().toISOString()
        };
        
        setGeneratedQuestion(question);
        setLastGenerated(new Date().toISOString());
        
        toast.success('¡Pregunta global generada! ⚡', {
          description: 'Nueva pregunta creada con Rayo AI'
        });
      }
    } catch (error) {
      toast.error('Error al generar pregunta', {
        description: 'No se pudo generar la pregunta automáticamente'
      });
    }
  };

  const handleTopicGeneration = (topic: string) => {
    generateDailyQuestion(topic);
  };

  const canGenerateToday = () => {
    if (!lastGenerated) return true;
    
    const today = new Date().toDateString();
    const lastGenDate = new Date(lastGenerated).toDateString();
    
    return today !== lastGenDate;
  };

  // Auto-generate if it's a new day and user is admin
  useEffect(() => {
    if (user && profile?.is_admin && canGenerateToday()) {
      // Auto-generate with trending topic
      const randomTopic = trendingTopics[Math.floor(Math.random() * trendingTopics.length)];
      generateDailyQuestion(randomTopic);
    }
  }, [user, profile]);

  if (!user || !profile?.is_admin) {
    return (
      <Card className="glass-card">
        <CardContent className="p-6 text-center">
          <Globe className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            Solo administradores pueden acceder al generador automático
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Generation Controls */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span>Generador Automático Rayo ⚡</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Pregunta Global Diaria</p>
              <p className="text-sm text-muted-foreground">
                Genera automáticamente la pregunta global del día
              </p>
            </div>
            <Button
              onClick={() => generateDailyQuestion()}
              disabled={loading || !canGenerateToday()}
              className="bg-gradient-to-r from-primary to-primary-glow"
            >
              {loading ? 'Generando...' : 'Generar Ahora'}
            </Button>
          </div>

          {!canGenerateToday() && (
            <div className="p-3 bg-warning/10 border border-warning/30 rounded-lg">
              <p className="text-sm text-warning-foreground">
                <Calendar className="w-4 h-4 inline mr-1" />
                Ya se generó una pregunta hoy. Vuelve mañana para generar otra.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trending Topics */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span>Temas Trending</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Genera preguntas basadas en temas que están siendo tendencia
          </p>
          
          <div className="flex flex-wrap gap-2">
            {trendingTopics.map((topic) => (
              <Button
                key={topic}
                variant="outline"
                size="sm"
                onClick={() => handleTopicGeneration(topic)}
                disabled={loading}
                className="text-xs"
              >
                {topic}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Generated Question Preview */}
      {generatedQuestion && (
        <Card className="glass-card border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <Globe className="w-5 h-5 text-primary" />
                <span>Pregunta Generada</span>
              </span>
              <Badge className="bg-primary/20 text-primary">
                {generatedQuestion.trending_topic || generatedQuestion.category}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-bold text-lg mb-2">{generatedQuestion.question}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {generatedQuestion.reasoning}
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-medium text-sm">Opciones generadas:</p>
              {generatedQuestion.options.map((option, index) => (
                <div
                  key={index}
                  className="p-2 bg-secondary/30 rounded-lg text-sm"
                >
                  {option}
                </div>
              ))}
            </div>

            <div className="flex space-x-2">
              <Button
                size="sm"
                className="bg-gradient-to-r from-primary to-primary-glow"
              >
                Publicar Como Global
              </Button>
              <Button variant="outline" size="sm">
                Regenerar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};