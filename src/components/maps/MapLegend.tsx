import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';

interface MapLegendProps {
  pollOptions: Array<{ id: string; text: string }>;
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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Opciones de Encuesta</CardTitle>
        <CardDescription className="text-xs">
          La opacidad indica la fortaleza del ganador
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {pollOptions.map((option) => {
          const color = getOptionColor(option.id);
          
          return (
            <div
              key={option.id}
              className="flex items-center gap-3 p-2 rounded-md hover:bg-accent/50 transition-colors"
            >
              {/* Strength indicator: 3 circles with increasing opacity */}
              <div className="flex gap-1 shrink-0">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: color, opacity: 0.3 }} 
                />
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: color, opacity: 0.6 }} 
                />
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: color, opacity: 1 }} 
                />
              </div>
              <span className="text-sm font-medium">{option.text}</span>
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