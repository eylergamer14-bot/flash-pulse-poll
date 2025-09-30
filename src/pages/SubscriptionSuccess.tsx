import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";

const SubscriptionSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refetch } = useSubscription();
  const [status, setStatus] = useState<'processing' | 'success' | 'failed'>('processing');

  // Get status from URL params
  const transactionId = searchParams.get('id');
  const transactionStatus = searchParams.get('status');

  useEffect(() => {
    // Simulate checking transaction status
    const checkStatus = async () => {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      if (transactionStatus === 'APPROVED') {
        setStatus('success');
        // Refresh subscription data
        await refetch();
      } else if (transactionStatus === 'DECLINED') {
        setStatus('failed');
      } else {
        setStatus('processing');
      }
    };

    if (transactionId) {
      checkStatus();
    } else {
      setStatus('failed');
    }
  }, [transactionId, transactionStatus, refetch]);

  const getStatusConfig = () => {
    switch (status) {
      case 'success':
        return {
          icon: <CheckCircle className="h-16 w-16 text-green-500" />,
          title: "¡Suscripción Activada!",
          description: "Tu suscripción Pro ha sido activada exitosamente. Ahora puedes disfrutar de todas las funciones premium.",
          badgeText: "Pago Aprobado",
          badgeVariant: "default" as const,
          buttonText: "Continuar a FlashPolls",
          buttonAction: () => navigate('/'),
        };
      case 'failed':
        return {
          icon: <XCircle className="h-16 w-16 text-red-500" />,
          title: "Pago Rechazado",
          description: "No pudimos procesar tu pago. Por favor, verifica tu información de pago e intenta nuevamente.",
          badgeText: "Pago Rechazado",
          badgeVariant: "destructive" as const,
          buttonText: "Intentar Nuevamente",
          buttonAction: () => navigate('/subscription'),
        };
      default:
        return {
          icon: <Clock className="h-16 w-16 text-orange-500 animate-pulse" />,
          title: "Procesando Pago...",
          description: "Estamos verificando tu pago. Esto puede tomar unos momentos.",
          badgeText: "Procesando",
          badgeVariant: "secondary" as const,
          buttonText: "Actualizar Estado",
          buttonAction: () => window.location.reload(),
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-background via-background/95 to-background/90 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-4">
            {config.icon}
          </div>
          <div className="space-y-2">
            <Badge variant={config.badgeVariant} className="mb-2">
              {config.badgeText}
            </Badge>
            <CardTitle className="text-2xl font-bold">{config.title}</CardTitle>
            <CardDescription className="text-center">
              {config.description}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {transactionId && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                ID de Transacción: <code className="bg-muted px-1 rounded">{transactionId}</code>
              </p>
            </div>
          )}

          <Button 
            className="w-full" 
            onClick={config.buttonAction}
            size="lg"
          >
            {config.buttonText}
          </Button>

          <div className="text-center">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/')}
            >
              Volver al Inicio
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionSuccess;