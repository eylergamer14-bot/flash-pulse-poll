import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { VoteLocation } from '@/hooks/useMapData';

interface MapLegendProps {
  voteData: VoteLocation[];
  selectedOption?: string | null;
}

export const MapLegend = ({ voteData, selectedOption }: MapLegendProps) => {
  const getOptionColor = (index: number) => {
    const colors = [
      'hsl(var(--primary))',
      'hsl(var(--secondary))',
      'hsl(var(--accent))',
      'hsl(var(--muted))',
      'hsl(220, 70%, 50%)',
      'hsl(340, 70%, 50%)',
    ];
    return colors[index % colors.length];
  };

  // Agrupar datos por opción
  const optionGroups = voteData.reduce((acc, vote) => {
    const option = vote.option_text;
    if (!acc[option]) {
      acc[option] = [];
    }
    acc[option].push(vote);
    return acc;
  }, {} as Record<string, VoteLocation[]>);

  const options = Object.entries(optionGroups).map(([option, votes], index) => ({
    option,
    count: votes.length,
    color: getOptionColor(index),
    isSelected: selectedOption === option,
    isVisible: !selectedOption || selectedOption === option,
  }));

  if (options.length === 0) return null;

  return (
    <Card className="absolute top-4 left-4 z-10 w-72">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Leyenda del Mapa</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {options.map((option) => (
          <div 
            key={option.option}
            className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
              option.isSelected 
                ? 'bg-primary/10 border border-primary/20' 
                : option.isVisible 
                  ? 'bg-muted/50' 
                  : 'opacity-50'
            }`}
          >
            <div 
              className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
              style={{ backgroundColor: option.color }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{option.option}</p>
            </div>
            <Badge 
              variant={option.isSelected ? "default" : "secondary"} 
              className="text-xs"
            >
              {option.count}
            </Badge>
          </div>
        ))}
        
        <div className="mt-3 pt-3 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total de votos:</span>
            <span className="font-medium">{voteData.length}</span>
          </div>
          {selectedOption && (
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
              <span>Filtrado:</span>
              <span className="font-medium">
                {options.find(o => o.isSelected)?.count || 0}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};