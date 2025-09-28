import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { VoteLocation } from '@/hooks/useMapData';

interface MapLegendProps {
  voteData: VoteLocation[];
  selectedOptions: string[];
  onToggleOption: (optionText: string) => void;
  getOptionColor: (optionText: string) => string;
}

export const MapLegend = ({ voteData, selectedOptions, onToggleOption, getOptionColor }: MapLegendProps) => {
  // Get unique options with vote counts
  const optionStats = voteData.reduce((acc, vote) => {
    const option = vote.option_text;
    if (!acc[option]) {
      acc[option] = 0;
    }
    acc[option]++;
    return acc;
  }, {} as Record<string, number>);

  const totalVotes = voteData.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Leyenda del Mapa</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {Object.entries(optionStats).map(([optionText, count]) => {
          const isSelected = selectedOptions.includes(optionText);
          const percentage = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(1) : 0;
          const color = getOptionColor(optionText);
          
          return (
            <Button
              key={optionText}
              variant={isSelected ? "default" : "outline"}
              className="w-full justify-start h-auto p-3 text-left"
              onClick={() => onToggleOption(optionText)}
            >
              <div className="flex items-center space-x-3 w-full">
                <div 
                  className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{optionText}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {count} votos
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {percentage}%
                    </span>
                  </div>
                </div>
              </div>
            </Button>
          );
        })}
        
        {Object.keys(optionStats).length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Sin datos para mostrar
          </p>
        )}

        <div className="pt-2 border-t">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Total de votos:</span>
            <Badge variant="outline">{totalVotes}</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};