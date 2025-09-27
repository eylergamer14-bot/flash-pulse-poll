import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Crown, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface SubscriptionButtonProps {
  feature?: string;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "secondary" | "ghost";
  className?: string;
  showIcon?: boolean;
}

export const SubscriptionButton = ({ 
  feature, 
  size = "default", 
  variant = "default",
  className = "",
  showIcon = true 
}: SubscriptionButtonProps) => {
  const { user } = useAuth();
  const { isPro, hasFeature } = useSubscription();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const handleUpgrade = async () => {
    if (!user) {
      toast.error("Debes iniciar sesión para suscribirte");
      return;
    }

    if (isPro) {
      toast.info("Ya tienes una suscripción Pro activa");
      return;
    }

    setIsLoading(true);
    
    try {
      // Navigate to subscription page
      navigate('/subscription');
    } catch (error) {
      console.error("Error navigating to subscription:", error);
      toast.error("Error al acceder a la página de suscripciones");
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show button if user already has the feature
  if (feature && hasFeature(feature)) {
    return null;
  }

  return (
    <Button
      onClick={handleUpgrade}
      size={size}
      variant={variant}
      className={`${className} ${isPro ? 'opacity-50' : ''}`}
      disabled={isLoading || isPro}
    >
      {isLoading ? (
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
          Cargando...
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {showIcon && (
            <Crown className="h-4 w-4" />
          )}
          {isPro ? "Ya eres Pro" : "Actualizar a Pro"}
          {!isPro && <Sparkles className="h-4 w-4" />}
        </div>
      )}
    </Button>
  );
};

export default SubscriptionButton;