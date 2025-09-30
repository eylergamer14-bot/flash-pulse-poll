import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";

interface RegenerateButtonProps {
  onRegenerate: () => void;
  disabled?: boolean;
  attempts: number;
}

export const RegenerateButton = ({ onRegenerate, disabled, attempts }: RegenerateButtonProps) => {
  const { isPro } = useSubscription();
  const maxAttempts = isPro ? 5 : 1;
  const canRegenerate = attempts < maxAttempts;

  return (
    <div className="flex items-center gap-3">
      <Button
        onClick={onRegenerate}
        disabled={disabled || !canRegenerate}
        variant="outline"
        size="sm"
        className="gap-2"
      >
        <RefreshCw className="h-4 w-4" />
        Regenerar
      </Button>
      <span className="text-xs text-muted-foreground">
        {attempts}/{maxAttempts} intentos
        {!isPro && attempts >= maxAttempts && (
          <span className="text-primary ml-1">• Actualiza a Pro para más</span>
        )}
      </span>
    </div>
  );
};
