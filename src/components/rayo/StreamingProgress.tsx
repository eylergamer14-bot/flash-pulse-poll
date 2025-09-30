import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";

interface StreamingProgressProps {
  stage: 'preparing' | 'generating' | 'complete';
  tokensGenerated?: number;
}

export const StreamingProgress = ({ stage, tokensGenerated = 0 }: StreamingProgressProps) => {
  const getProgress = () => {
    switch (stage) {
      case 'preparing':
        return 10;
      case 'generating':
        return Math.min(90, 10 + tokensGenerated * 0.5);
      case 'complete':
        return 100;
      default:
        return 0;
    }
  };

  const getLabel = () => {
    switch (stage) {
      case 'preparing':
        return 'Preparando Rayo ⚡...';
      case 'generating':
        return `Generando... ${tokensGenerated} tokens`;
      case 'complete':
        return '¡Completado! ✨';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-2 animate-fade-in">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground flex items-center gap-2">
          {stage !== 'complete' && <Loader2 className="h-3 w-3 animate-spin" />}
          {getLabel()}
        </span>
        <span className="text-muted-foreground">{Math.round(getProgress())}%</span>
      </div>
      <Progress 
        value={getProgress()} 
        className="h-2"
        indicatorClassName="bg-gradient-to-r from-primary to-primary/80 transition-all duration-300"
      />
    </div>
  );
};
