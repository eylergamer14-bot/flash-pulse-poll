import { ReactNode } from "react";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Crown, Sparkles, Lock } from "lucide-react";
import SubscriptionButton from "./SubscriptionButton";

interface ProFeatureGateProps {
  children: ReactNode;
  feature?: string;
  title?: string;
  description?: string;
  showPreview?: boolean;
  fallback?: ReactNode;
}

export const ProFeatureGate = ({
  children,
  feature,
  title = "Función Premium",
  description = "Esta función está disponible solo para usuarios Pro",
  showPreview = false,
  fallback,
}: ProFeatureGateProps) => {
  const { isPro, hasFeature } = useSubscription();

  // If user has access to this feature, show the content
  if (isPro || (feature && hasFeature(feature))) {
    return <>{children}</>;
  }

  // If a custom fallback is provided, use it
  if (fallback) {
    return <>{fallback}</>;
  }

  // Show upgrade prompt
  return (
    <Card className="relative overflow-hidden">
      {/* Premium Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-primary/3 to-transparent z-10" />
      
      {/* Blurred Preview */}
      {showPreview && (
        <div className="relative">
          <div className="blur-sm pointer-events-none select-none opacity-50">
            {children}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background/80" />
        </div>
      )}

      <div className="relative z-20 p-6">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mb-4">
            <Crown className="h-8 w-8 text-white" />
          </div>
          <CardTitle className="flex items-center justify-center gap-2 text-xl">
            <Lock className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription className="text-center max-w-sm mx-auto">
            {description}
          </CardDescription>
        </CardHeader>

        <CardContent className="text-center space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              Con Pro tendrás acceso a:
            </p>
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2 text-sm">
                <Sparkles className="h-4 w-4 text-yellow-500" />
                <span>Rayo AI ilimitado</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-sm">
                <Sparkles className="h-4 w-4 text-yellow-500" />
                <span>Análisis avanzados</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-sm">
                <Sparkles className="h-4 w-4 text-yellow-500" />
                <span>Funciones premium</span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <SubscriptionButton 
              size="lg" 
              className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Actualiza ahora y obtén acceso inmediato a todas las funciones premium
          </p>
        </CardContent>
      </div>
    </Card>
  );
};

export default ProFeatureGate;