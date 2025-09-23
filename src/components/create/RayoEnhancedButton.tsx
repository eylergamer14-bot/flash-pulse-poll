import { useState } from 'react';
import { Zap, Crown, Sparkles, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RayoBrand } from '@/components/rayo/RayoBrand';
import { RayoSuggestionModal } from '@/components/rayo/RayoSuggestionModal';
import { RayoAnalyticsModal } from '@/components/rayo/RayoAnalyticsModal';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface RayoEnhancedButtonProps {
  onSuggestionApplied: (suggestion: any) => void;
  disabled?: boolean;
  className?: string;
  pollData?: {
    title: string;
    description?: string;
    options: string[];
    category: string;
  };
  variant?: 'suggestions' | 'analytics' | 'both';
}

export const RayoEnhancedButton = ({ 
  onSuggestionApplied, 
  disabled = false,
  className = '',
  pollData,
  variant = 'suggestions'
}: RayoEnhancedButtonProps) => {
  const [isSuggestionModalOpen, setIsSuggestionModalOpen] = useState(false);
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false);
  const { user } = useAuth();
  const { isPro, currentPlan } = useSubscription();

  const handleSuggestionClick = () => {
    if (!user) {
      toast.info('Inicia sesión para usar Rayo ⚡ AI', {
        description: 'Crea una cuenta gratuita para acceder a funciones de IA'
      });
      return;
    }

    if (!isPro) {
      toast.info('Rayo ⚡ AI requiere Pro', {
        description: 'Actualiza tu plan para acceso ilimitado a IA'
      });
    }

    setIsSuggestionModalOpen(true);
  };

  const handleAnalyticsClick = () => {
    if (!user) {
      toast.info('Inicia sesión para usar Analytics ⚡', {
        description: 'Crea una cuenta para acceder a analytics avanzados'
      });
      return;
    }

    if (!isPro) {
      toast.info('Analytics Avanzado requiere Pro ⚡', {
        description: 'Actualiza para insights profundos de IA'
      });
      return;
    }

    setIsAnalyticsModalOpen(true);
  };

  const getButtonVariant = () => {
    if (!user) return 'outline';
    if (isPro) return 'default';
    return 'secondary';
  };

  const getButtonContent = () => {
    if (!user) {
      return (
        <>
          <Zap className="w-4 h-4 mr-2" />
          Mejorar con Rayo ⚡
        </>
      );
    }

    if (isPro) {
      return (
        <>
          <Crown className="w-4 h-4 mr-2 text-primary" />
          <RayoBrand variant="compact" showIcon={false} />
          <Badge className="ml-2 bg-primary/20 text-primary border-primary/30 text-xs">
            Pro
          </Badge>
        </>
      );
    }

    return (
      <>
        <Sparkles className="w-4 h-4 mr-2" />
        <RayoBrand variant="compact" showIcon={false} />
        <Badge className="ml-2 bg-secondary text-secondary-foreground text-xs">
          Limitado
        </Badge>
      </>
    );
  };

  if (variant === 'both') {
    return (
      <>
        <div className="flex gap-2">
          <Button
            variant={getButtonVariant()}
            onClick={handleSuggestionClick}
            disabled={disabled}
            className={`
              flex-1 transition-all duration-300 
              ${isPro ? 'bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg hover:shadow-primary/25' : ''}
              ${className}
            `}
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Sugerencias ⚡
          </Button>
          
          <Button
            variant={isPro ? 'default' : 'outline'}
            onClick={handleAnalyticsClick}
            disabled={disabled}
            className={`
              flex-1 transition-all duration-300 
              ${isPro ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:shadow-lg' : ''}
            `}
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics ⚡
          </Button>
        </div>

        <RayoSuggestionModal
          isOpen={isSuggestionModalOpen}
          onClose={() => setIsSuggestionModalOpen(false)}
          onApplySuggestion={(suggestion) => {
            onSuggestionApplied(suggestion);
            setIsSuggestionModalOpen(false);
            toast.success('¡Sugerencia aplicada! ⚡', {
              description: 'Tu poll ha sido mejorado con Rayo AI'
            });
          }}
        />

        <RayoAnalyticsModal
          isOpen={isAnalyticsModalOpen}
          onClose={() => setIsAnalyticsModalOpen(false)}
          pollData={pollData}
        />
      </>
    );
  }

  return (
    <>
      <Button
        variant={getButtonVariant()}
        onClick={variant === 'analytics' ? handleAnalyticsClick : handleSuggestionClick}
        disabled={disabled}
        className={`
          transition-all duration-300 
          ${isPro ? 'bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg hover:shadow-primary/25' : ''}
          ${className}
        `}
      >
        {variant === 'analytics' ? (
          <>
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics ⚡
          </>
        ) : (
          getButtonContent()
        )}
      </Button>

      <RayoSuggestionModal
        isOpen={isSuggestionModalOpen}
        onClose={() => setIsSuggestionModalOpen(false)}
        onApplySuggestion={(suggestion) => {
          onSuggestionApplied(suggestion);
          setIsSuggestionModalOpen(false);
          toast.success('¡Sugerencia aplicada! ⚡', {
            description: 'Tu poll ha sido mejorado con Rayo AI'
          });
        }}
      />

      <RayoAnalyticsModal
        isOpen={isAnalyticsModalOpen}
        onClose={() => setIsAnalyticsModalOpen(false)}
        pollData={pollData}
      />
    </>
  );
};