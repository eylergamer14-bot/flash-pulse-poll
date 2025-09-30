import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Star, Zap, Shield, Users, ArrowLeft } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const Subscription = () => {
  const { user } = useAuth();
  const { plans, currentPlan, isPro, loading } = useSubscription();
  const navigate = useNavigate();
  const [isYearly, setIsYearly] = useState(false);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    if (!user) {
      toast.error("Debes iniciar sesión para suscribirte");
      return;
    }

    setProcessingPlan(planId);

    try {
      const plan = plans.find(p => p.id === planId);
      if (!plan) throw new Error("Plan no encontrado");

      const amount = isYearly ? plan.price_yearly : plan.price_monthly;
      
      if (amount === 0) {
        toast.info("Ya tienes el plan gratuito");
        setProcessingPlan(null);
        return;
      }

      // Call Wompi edge function to create subscription
      const response = await supabase.functions.invoke('wompi-payments', {
        body: {
          action: 'create_subscription',
          userId: user.id,
          planId: planId,
          billingCycle: isYearly ? 'yearly' : 'monthly',
          customerEmail: user.email,
        }
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const { payment_url } = response.data;
      
      if (payment_url) {
        // Redirect to external Wompi payment page
        window.location.href = payment_url;
      } else {
        throw new Error("No se pudo crear el enlace de pago");
      }

    } catch (error) {
      console.error("Error al suscribirse:", error);
      toast.error(error instanceof Error ? error.message : "Error al procesar la suscripción");
    } finally {
      setProcessingPlan(null);
    }
  };

  const getPlanIcon = (planName: string) => {
    switch (planName.toLowerCase()) {
      case 'free':
        return <Shield className="h-6 w-6" />;
      case 'pro':
        return <Star className="h-6 w-6" />;
      case 'business':
        return <Users className="h-6 w-6" />;
      default:
        return <Zap className="h-6 w-6" />;
    }
  };

  const getPrice = (plan: any) => {
    const price = isYearly ? plan.price_yearly : plan.price_monthly;
    return price;
  };

  const getSavings = (plan: any) => {
    if (!isYearly || plan.price_yearly === 0) return 0;
    const monthlyTotal = plan.price_monthly * 12;
    const savings = monthlyTotal - plan.price_yearly;
    return savings;
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-br from-background via-background/95 to-background/90 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-24 w-24 md:h-32 md:w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-background via-background/95 to-background/90">
      {/* Navigation Header */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 hover:bg-accent"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Volver</span>
              </Button>
              <div className="h-6 w-px bg-border hidden sm:block" />
              <h1 className="text-lg font-semibold">Suscripciones</h1>
            </div>
            <div className="text-sm font-medium text-primary">
              FlashPolls
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 lg:py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent mb-4">
            Elige tu Plan Perfect
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Desbloquea todo el potencial de FlashPolls con funciones avanzadas y Rayo AI ilimitado
          </p>
          
          {/* Billing Toggle */}
          <div className="flex items-center justify-center space-x-4 mt-8">
            <Label htmlFor="billing-toggle" className={!isYearly ? "font-semibold" : ""}>
              Mensual
            </Label>
            <Switch
              id="billing-toggle"
              checked={isYearly}
              onCheckedChange={setIsYearly}
            />
            <Label htmlFor="billing-toggle" className={isYearly ? "font-semibold" : ""}>
              Anual
              <Badge variant="secondary" className="ml-2">Ahorra hasta 15%</Badge>
            </Label>
          </div>
        </div>

        {/* Current Plan Status */}
        {user && (
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-muted/50 px-4 py-2 rounded-full">
              <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              <span className="text-sm font-medium">
                Plan Actual: {currentPlan.name}
                {isPro && <Badge variant="default" className="ml-2">PRO</Badge>}
              </span>
            </div>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan) => {
            const price = getPrice(plan);
            const savings = getSavings(plan);
            const isCurrentPlan = currentPlan.id === plan.id;
            const isPopular = plan.name === 'Pro';

            return (
              <Card 
                key={plan.id} 
                className={`relative transition-all duration-300 hover:shadow-xl ${
                  isPopular ? 'border-primary shadow-lg scale-105' : ''
                } ${isCurrentPlan ? 'ring-2 ring-primary' : ''}`}
              >
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-4 py-1">
                      Más Popular
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4">
                  <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                    {getPlanIcon(plan.name)}
                  </div>
                  <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                  <CardDescription className="text-sm">{plan.description}</CardDescription>
                  
                  <div className="mt-4">
                    <div className="text-4xl font-bold text-primary">
                      ${price.toFixed(2)}
                      <span className="text-base font-normal text-muted-foreground">
                        /{isYearly ? 'año' : 'mes'}
                      </span>
                    </div>
                    {savings > 0 && (
                      <div className="text-sm text-green-600 font-medium mt-1">
                        Ahorras ${savings.toFixed(2)} al año
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </CardContent>

                <CardFooter>
                  <Button
                    className="w-full"
                    variant={isCurrentPlan ? "outline" : isPopular ? "default" : "outline"}
                    size="lg"
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={processingPlan === plan.id || isCurrentPlan}
                  >
                    {processingPlan === plan.id ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                        Procesando...
                      </div>
                    ) : isCurrentPlan ? (
                      "Plan Actual"
                    ) : price === 0 ? (
                      "Gratis"
                    ) : (
                      `Suscribirse por $${price.toFixed(2)}`
                    )}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* FAQ Section */}
        <div className="mt-20 max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-8">Preguntas Frecuentes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Puedo cambiar de plan en cualquier momento?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Sí, puedes actualizar o degradar tu plan en cualquier momento. Los cambios se reflejarán en tu próximo ciclo de facturación.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Hay garantía de devolución?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Ofrecemos una garantía de devolución de 30 días. Si no estás satisfecho, te devolvemos tu dinero sin preguntas.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Qué métodos de pago aceptan?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Aceptamos tarjetas de crédito, débito y PSE a través de nuestra plataforma de pagos segura Wompi.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Los precios incluyen impuestos?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Los precios mostrados son en USD. Los impuestos aplicables se calcularán según tu ubicación al momento del pago.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Subscription;