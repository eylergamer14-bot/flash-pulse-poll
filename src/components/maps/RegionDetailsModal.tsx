import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useRegionDetails } from '@/hooks/useRegionDetails';
import { Loader2, Trophy, Users } from 'lucide-react';

interface RegionDetailsModalProps {
  pollId?: string;
  regionCode: string | null;
  isUsState: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  getOptionColor: (optionId: string) => string;
}

export const RegionDetailsModal = ({
  pollId,
  regionCode,
  isUsState,
  open,
  onOpenChange,
  getOptionColor,
}: RegionDetailsModalProps) => {
  const { data: details, isLoading } = useRegionDetails(
    pollId,
    regionCode || undefined,
    isUsState
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto animate-scale-in">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            {details?.region_name || regionCode}
          </DialogTitle>
          <DialogDescription>
            Resultados detallados de la encuesta en esta región
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : details ? (
          <div className="space-y-6">
            {/* Stats Summary */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="border-primary/20">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Votos</p>
                      <p className="text-2xl font-bold">{details.total_votes.toLocaleString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-primary/20">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Ganador</p>
                      <p className="text-lg font-bold truncate">
                        {details.options[0]?.option_text || 'N/A'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Options Results */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Resultados por Opción</h3>
              {details.options.map((option, index) => (
                <Card 
                  key={option.option_id}
                  className="transition-all hover:shadow-md"
                  style={{ 
                    animationDelay: `${index * 100}ms`,
                    animation: 'fade-in 0.3s ease-out forwards',
                    opacity: 0
                  }}
                >
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {index === 0 && (
                            <Badge variant="default" className="bg-primary">
                              <Trophy className="h-3 w-3 mr-1" />
                              Ganador
                            </Badge>
                          )}
                          <span className="font-semibold">{option.option_text}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold" style={{ color: getOptionColor(option.option_id) }}>
                            {option.percentage}%
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {option.votes.toLocaleString()} votos
                          </p>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="relative">
                        <Progress 
                          value={option.percentage} 
                          className="h-3"
                          style={{
                            '--progress-background': getOptionColor(option.option_id),
                          } as React.CSSProperties}
                        />
                        <div 
                          className="absolute inset-0 h-3 rounded-full transition-all duration-500"
                          style={{
                            width: `${option.percentage}%`,
                            background: getOptionColor(option.option_id),
                          }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-muted-foreground">
            No hay datos disponibles para esta región
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
