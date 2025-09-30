import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface PollOptionsPanelProps {
  pollOptions: Array<{ id: string; text: string; votes: number; percentage: number }>;
  getOptionColor: (optionId: string) => string;
  isLoading?: boolean;
}

export const PollOptionsPanel = ({ pollOptions, getOptionColor, isLoading }: PollOptionsPanelProps) => {
  // Loading state with skeleton
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Opciones de Encuesta</CardTitle>
          <CardDescription className="text-xs">
            Cargando resultados globales...
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="space-y-2 p-3 rounded-md bg-accent/20">
              <div className="flex items-center gap-3">
                <Skeleton className="w-4 h-4 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  // Empty state
  if (pollOptions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Opciones de Encuesta</CardTitle>
          <CardDescription className="text-xs">
            No hay datos disponibles
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-lg mb-2">⚠️</p>
            <p className="text-sm text-muted-foreground">
              No hay datos aún para esta encuesta.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="transition-all hover:shadow-md">
      <CardHeader>
        <CardTitle className="text-lg animate-fade-in">Opciones de Encuesta</CardTitle>
        <CardDescription className="text-xs">
          Resultados globales de todas las regiones
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {pollOptions.map((option, index) => {
          const color = getOptionColor(option.id);
          
          return (
            <div
              key={option.id}
              className="space-y-2 p-3 rounded-md bg-accent/20 transition-all hover:bg-accent/40 hover:shadow-sm"
              style={{
                animation: 'fade-in 0.4s ease-out forwards',
                animationDelay: `${index * 100}ms`,
                opacity: 0
              }}
            >
              <div className="flex items-center gap-3">
                {/* Color indicator */}
                <div 
                  className="w-4 h-4 rounded-full shrink-0 ring-2 ring-background" 
                  style={{ backgroundColor: color }} 
                  aria-label={`Color para ${option.text}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{option.text}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span className="font-bold text-primary">{option.percentage.toFixed(2)}%</span>
                    <span>•</span>
                    <span>{option.votes.toLocaleString()} votos</span>
                  </div>
                </div>
              </div>
              {/* Progress bar */}
              <Progress 
                value={option.percentage} 
                className="h-2"
                style={{
                  // @ts-ignore
                  '--progress-background': color
                } as React.CSSProperties}
              />
            </div>
          );
        })}
        
        <div className="pt-3 mt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            💡 Las regiones se colorean según la opción ganadora
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
