import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Crown, Sparkles, Zap } from 'lucide-react';
import { SubscriptionButton } from './SubscriptionButton';
import { useSubscription } from '@/hooks/useSubscription';

export function SubscriptionWidget() {
  const { isPro } = useSubscription();

  if (isPro) {
    return (
      <Card className="h-fit bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2 text-yellow-700">
            <Crown className="h-4 w-4" />
            FlashPolls Pro
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-yellow-600">
            <Sparkles className="h-3 w-3" />
            <span>¡Gracias por ser Pro!</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Disfruta de todas las funciones premium sin límites.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-fit bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Crown className="h-4 w-4 text-yellow-500" />
          Actualizar a Pro
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <Zap className="h-3 w-3 text-yellow-500" />
            <span>Rayo AI ilimitado</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="h-3 w-3 text-blue-500" />
            <span>Análisis avanzados</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Crown className="h-3 w-3 text-purple-500" />
            <span>Sin anuncios</span>
          </div>
        </div>
        
        <SubscriptionButton 
          size="sm" 
          className="w-full gradient-primary text-white"
          showIcon={false}
        />
        
        <p className="text-xs text-muted-foreground text-center">
          Desde $4.99/mes
        </p>
      </CardContent>
    </Card>
  );
}

export default SubscriptionWidget;