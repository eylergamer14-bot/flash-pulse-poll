import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RayoBrand } from './RayoBrand';
import { useRayoAI } from '@/hooks/useRayoAI';
import { useSubscription } from '@/hooks/useSubscription';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Loader2, Crown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface RayoSuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySuggestion: (suggestion: {
    title: string;
    description?: string;
    options: string[];
    hashtags: string[];
    category: string;
  }) => void;
}

export function RayoSuggestionModal({ 
  isOpen, 
  onClose, 
  onApplySuggestion 
}: RayoSuggestionModalProps) {
  const [userIdea, setUserIdea] = useState('');
  const [suggestion, setSuggestion] = useState<any>(null);
  const { generatePollSuggestion, loading } = useRayoAI();
  const { isPro, currentPlan } = useSubscription();
  const { toast } = useToast();

  const handleGenerateSuggestion = async () => {
    if (!userIdea.trim()) {
      toast({
        title: "⚡ Idea requerida",
        description: "Escribe tu idea para que Rayo ⚡ pueda ayudarte",
        variant: "destructive"
      });
      return;
    }

    if (!isPro) {
      toast({
        title: "⚡ Función Pro",
        description: "Necesitas una suscripción Pro para usar Rayo ⚡",
        variant: "destructive"
      });
      return;
    }

    const result = await generatePollSuggestion(userIdea);
    if (result) {
      setSuggestion(result);
    }
  };

  const handleApply = () => {
    if (suggestion) {
      onApplySuggestion(suggestion);
      onClose();
      setSuggestion(null);
      setUserIdea('');
    }
  };

  const handleClose = () => {
    onClose();
    setSuggestion(null);
    setUserIdea('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="rayo-suggestion-description">
        <DialogHeader className="space-y-3">
          <DialogTitle className="flex items-center gap-2">
            <RayoBrand variant="default" size="lg" />
            <span>Sugerencias Inteligentes</span>
            {isPro && <Badge className="bg-yellow-500 text-black"><Crown className="w-3 h-3 mr-1" />Pro</Badge>}
          </DialogTitle>
          <DialogDescription id="rayo-suggestion-description">
            Rayo ⚡ te ayuda a crear encuestas atractivas generando sugerencias inteligentes basadas en tus ideas
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {!isPro && (
            <div className="p-4 border-2 border-yellow-400 bg-yellow-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-5 h-5 text-yellow-600" />
                <span className="font-semibold text-yellow-800">Función Pro Exclusiva</span>
              </div>
              <p className="text-sm text-yellow-700">
                Necesitas una suscripción Pro para acceder a las sugerencias inteligentes de Rayo ⚡
              </p>
              <p className="text-xs text-yellow-600 mt-1">
                Plan actual: {currentPlan.name}
              </p>
            </div>
          )}

          <div>
            <Label htmlFor="user-idea" className="text-sm font-medium">
              Describe tu idea de encuesta
            </Label>
            <Textarea
              id="user-idea"
              placeholder="Ejemplo: quiero hacer una encuesta sobre comida rápida favorita..."
              value={userIdea}
              onChange={(e) => setUserIdea(e.target.value)}
              className="mt-2 min-h-[100px]"
              disabled={!isPro}
            />
          </div>

          <Button 
            onClick={handleGenerateSuggestion}
            disabled={loading || !isPro || !userIdea.trim()}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Rayo ⚡ está pensando...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generar con Rayo ⚡
              </>
            )}
          </Button>

          {suggestion && (
            <div className="space-y-4 p-4 border-2 border-blue-200 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <RayoBrand variant="compact" size="sm" />
                <Badge className="bg-blue-600 text-white">Sugerencia Generada</Badge>
              </div>

              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium text-blue-800">Pregunta</Label>
                  <p className="mt-1 p-2 bg-white rounded border text-sm">{suggestion.title}</p>
                </div>

                {suggestion.description && (
                  <div>
                    <Label className="text-sm font-medium text-blue-800">Descripción</Label>
                    <p className="mt-1 p-2 bg-white rounded border text-sm">{suggestion.description}</p>
                  </div>
                )}

                <div>
                  <Label className="text-sm font-medium text-blue-800">Opciones</Label>
                  <div className="mt-1 space-y-1">
                    {suggestion.options?.map((option: string, index: number) => (
                      <p key={index} className="p-2 bg-white rounded border text-sm">
                        {option}
                      </p>
                    ))}
                  </div>
                </div>

                {suggestion.hashtags && suggestion.hashtags.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium text-blue-800">Hashtags sugeridos</Label>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {suggestion.hashtags.map((tag: string, index: number) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {suggestion.category && (
                  <div>
                    <Label className="text-sm font-medium text-blue-800">Categoría</Label>
                    <Badge className="mt-1 bg-gray-100 text-gray-800">{suggestion.category}</Badge>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-3">
                <Button onClick={handleApply} className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Aplicar Sugerencia
                </Button>
                <Button onClick={() => setSuggestion(null)} variant="outline">
                  Generar Otra
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button onClick={handleClose} variant="outline">
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}