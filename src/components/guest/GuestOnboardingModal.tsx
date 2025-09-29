import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Vote, 
  MessageCircle, 
  Share2, 
  Users, 
  Zap,
  Crown,
  CheckCircle,
  X
} from 'lucide-react';

interface GuestOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignUp: () => void;
  votesUsed?: number;
  maxVotes?: number;
}

export function GuestOnboardingModal({ 
  isOpen, 
  onClose, 
  onSignUp, 
  votesUsed = 0, 
  maxVotes = 10 
}: GuestOnboardingModalProps) {
  const progressPercentage = (votesUsed / maxVotes) * 100;

  const guestFeatures = [
    { icon: Vote, label: 'Votar en encuestas', allowed: true, limit: `${maxVotes}/día` },
    { icon: Users, label: 'Ver resultados', allowed: true, limit: null },
    { icon: Share2, label: 'Compartir encuestas', allowed: true, limit: null }
  ];

  const premiumFeatures = [
    { icon: Zap, label: 'Crear encuestas', allowed: false },
    { icon: MessageCircle, label: 'Comentar', allowed: false },
    { icon: Crown, label: 'Votos ilimitados', allowed: false },
    { icon: Vote, label: 'Dar likes', allowed: false }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" aria-describedby="guest-onboarding-description">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              🎉 ¡Bienvenido a FlashPolls!
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <DialogDescription id="guest-onboarding-description">
            Descubre las funciones disponibles como invitado y desbloquea más características al registrarte
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Progress indicator */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progreso como invitado</span>
              <Badge variant="secondary">{votesUsed}/{maxVotes} votos</Badge>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>

          {/* Guest features */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium flex items-center gap-2">
              🔓 Como invitado puedes:
            </h4>
            {guestFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-green-600" />
                    <span className="text-sm">{feature.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {feature.limit && (
                      <Badge variant="outline" className="text-xs">
                        {feature.limit}
                      </Badge>
                    )}
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Premium features */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium flex items-center gap-2">
              ✨ Regístrate para desbloquear:
            </h4>
            {premiumFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="flex items-center justify-between py-2 px-3 rounded-lg bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-primary" />
                    <span className="text-sm">{feature.label}</span>
                  </div>
                  <Crown className="w-4 h-4 text-accent" />
                </div>
              );
            })}
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-2 pt-4">
            <Button 
              onClick={onSignUp} 
              className="gradient-primary text-white"
              size="lg"
            >
              ✨ Registrarme Gratis
            </Button>
            <Button 
              variant="ghost" 
              onClick={onClose}
              size="sm"
              className="text-muted-foreground"
            >
              Continuar como invitado
            </Button>
          </div>

          {/* Benefits highlight */}
          <div className="text-xs text-center text-muted-foreground space-y-1">
            <p>🚀 Registro en 30 segundos</p>
            <p>📧 Solo necesitas tu email</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}