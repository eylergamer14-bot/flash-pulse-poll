import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface MapLegendProps {
  pollOptions: Array<{ id: string; text: string; votes: number; percentage: number }>;
  getOptionColor: (optionId: string) => string;
}

export const MapLegend = ({ pollOptions, getOptionColor }: MapLegendProps) => {
  if (pollOptions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Leyenda</CardTitle>
          <CardDescription className="text-xs">
            No hay datos disponibles
          </CardDescription>
        </CardHeader>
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
