import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Vote, Plus, Map, ArrowRight, CheckCircle } from 'lucide-react';

interface UserTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TUTORIAL_STEPS = [
  {
    id: 1,
    title: '¡Bienvenido a FlashPolls! 🎉',
    description: 'Vamos a hacer un rápido tour de 30 segundos',
    icon: CheckCircle,
    content: 'FlashPolls es la plataforma donde puedes votar, crear encuestas y ver tendencias en tiempo real.',
    highlight: 'feed'
  },
  {
    id: 2,
    title: 'Vota y Participa 🗳️',
    description: 'Votos ilimitados en encuestas',
    icon: Vote,
    content: 'Como usuario registrado tienes votos ilimitados. ¡Participa en todas las encuestas que quieras!',
    highlight: 'feed'
  },
  {
    id: 3,
    title: 'Crea Contenido ✨',
    description: 'Expresa tu opinión',
    icon: Plus,
    content: 'Usa el botón central (+) para crear encuestas normales o tipo "Versus". ¡Hazlo viral!',
    highlight: 'create'
  },
  {
    id: 4,
    title: 'Explora el Mapa 🗺️',
    description: 'Ve tendencias globales',
    icon: Map,
    content: 'En la pestaña Mapa puedes ver cómo vota el mundo en tiempo real. ¡Es fascinante!',
    highlight: 'map'
  }
];

export function UserTutorialModal({ isOpen, onClose }: UserTutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [hasSeenTutorial, setHasSeenTutorial] = useState(false);

  useEffect(() => {
    // Check if user has already seen tutorial
    const seen = localStorage.getItem('user_tutorial_seen');
    if (seen === 'true') {
      setHasSeenTutorial(true);
    }
  }, []);

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = () => {
    localStorage.setItem('user_tutorial_seen', 'true');
    setHasSeenTutorial(true);
    onClose();
  };

  const step = TUTORIAL_STEPS[currentStep];
  const IconComponent = step.icon;
  const progress = ((currentStep + 1) / TUTORIAL_STEPS.length) * 100;

  return (
    <Dialog open={isOpen && !hasSeenTutorial} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md glass-card">
        <DialogHeader>
          <div className="flex items-center justify-between mb-2">
            <DialogTitle className="text-xl flex items-center gap-2">
              <IconComponent className="w-6 h-6 text-primary" />
              {step.title}
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleSkip}
              className="text-muted-foreground hover:text-foreground"
            >
              Saltar
            </Button>
          </div>
          <DialogDescription className="text-base">
            {step.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Paso {currentStep + 1} de {TUTORIAL_STEPS.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Content */}
          <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
            <p className="text-sm leading-relaxed">
              {step.content}
            </p>
          </div>

          {/* Visual Highlight */}
          <div className="flex justify-center">
            <div className="p-4 rounded-full bg-primary/10 animate-pulse">
              <IconComponent className="w-12 h-12 text-primary" />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {currentStep > 0 && (
            <Button
              variant="outline"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="flex-1"
            >
              Anterior
            </Button>
          )}
          <Button
            onClick={handleNext}
            className="flex-1 gradient-brand"
          >
            {currentStep === TUTORIAL_STEPS.length - 1 ? (
              <>¡Empezar! <CheckCircle className="w-4 h-4 ml-2" /></>
            ) : (
              <>Siguiente <ArrowRight className="w-4 h-4 ml-2" /></>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}