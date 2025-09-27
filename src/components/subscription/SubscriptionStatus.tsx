import { Crown, Sparkles, Calendar, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

interface SubscriptionStatusProps {
  compact?: boolean;
}

export const SubscriptionStatus = ({ compact = false }: SubscriptionStatusProps) => {
  const { user } = useAuth(); 
  const { subscription, currentPlan, isPro, loading } = useSubscription();
  const navigate = useNavigate();

  if (loading || !user) {
    return null;
  }

  const handleManageSubscription = () => {
    navigate('/subscription');
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {isPro ? (
          <Badge variant="default" className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white">
            <Crown className="h-3 w-3 mr-1" />
            PRO
          </Badge>
        ) : (
          <Button 
            onClick={handleManageSubscription} 
            variant="outline" 
            size="sm"
            className="text-xs"
          >
            <Sparkles className="h-3 w-3 mr-1" />
            Upgrade
          </Button>
        )}
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg">
              {isPro ? <Crown className="h-5 w-5 text-yellow-500" /> : <Sparkles className="h-5 w-5 text-primary" />}
            </div>
            <div>
              <CardTitle className="text-lg">{currentPlan.name}</CardTitle>
              <CardDescription>
                {isPro ? "Suscripción activa" : "Plan gratuito"}
              </CardDescription>
            </div>
          </div>
          {isPro && (
            <Badge variant="default" className="bg-gradient-to-r from-yellow-500 to-amber-500">
              PRO
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {subscription && subscription.status === 'active' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                {subscription.expires_at 
                  ? `Renueva el ${new Date(subscription.expires_at).toLocaleDateString()}`
                  : "Suscripción activa"
                }
              </span>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CreditCard className="h-4 w-4" />
              <span>
                ${subscription.plan.price_monthly.toFixed(2)} USD/mes
              </span>
            </div>

            <Button 
              onClick={handleManageSubscription} 
              variant="outline" 
              size="sm" 
              className="w-full"
            >
              Gestionar Suscripción
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Desbloquea funciones premium con Rayo AI ilimitado
            </p>
            
            <Button 
              onClick={handleManageSubscription} 
              className="w-full bg-gradient-to-r from-primary to-primary/80"
            >
              <Crown className="h-4 w-4 mr-2" />
              Actualizar a Pro
            </Button>
          </div>
        )}

        {/* Plan Features Preview */}
        <div className="pt-3 border-t">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            {isPro ? "Tus beneficios:" : "Con Pro tendrás:"}
          </p>
          <div className="space-y-1">
            {currentPlan.features.slice(0, 3).map((feature, index) => (
              <div key={index} className="text-xs text-muted-foreground flex items-center gap-1">
                <div className="h-1 w-1 bg-green-500 rounded-full"></div>
                {feature}
              </div>
            ))}
            {currentPlan.features.length > 3 && (
              <div className="text-xs text-muted-foreground">
                +{currentPlan.features.length - 3} funciones más
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SubscriptionStatus;