import { useState } from 'react';
import { Zap, Crown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RayoBrand } from '@/components/rayo/RayoBrand';
import { RayoSuggestionModal } from '@/components/rayo/RayoSuggestionModal';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface RayoEnhancedButtonProps {
  onSuggestionApplied: (suggestion: any) => void;
  disabled?: boolean;
  className?: string;
}

export const RayoEnhancedButton = ({ 
  onSuggestionApplied, 
  disabled = false,
  className = '' 
}: RayoEnhancedButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useAuth();
  const { isPro, currentPlan } = useSubscription();

  const handleClick = () => {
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
      // Still allow limited access for free users
    }

    setIsModalOpen(true);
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

  return (
    <>
      <Button
        variant={getButtonVariant()}
        onClick={handleClick}
        disabled={disabled}
        className={`
          transition-all duration-300 
          ${isPro ? 'bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg hover:shadow-primary/25' : ''}
          ${className}
        `}
      >
        {getButtonContent()}
      </Button>

      <RayoSuggestionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onApplySuggestion={(suggestion) => {
          onSuggestionApplied(suggestion);
          setIsModalOpen(false);
          toast.success('¡Sugerencia aplicada! ⚡', {
            description: 'Tu poll ha sido mejorado con Rayo AI'
          });
        }}
      />
    </>
  );
};