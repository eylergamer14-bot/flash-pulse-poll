import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { VoteLocation } from '@/hooks/useMapData';

interface MapStatsPanelProps {
  voteData: VoteLocation[];
  selectedOptions: string[];
}

interface LocationStats {
  city: string;
  country: string;
  totalVotes: number;
  optionBreakdown: Record<string, number>;
}

export const MapStatsPanel = ({ voteData, selectedOptions }: MapStatsPanelProps) => {
  // Filter data based on selected options
  const filteredData = selectedOptions.length > 0 
    ? voteData.filter(vote => selectedOptions.includes(vote.option_text))
    : voteData;

  // Group votes by location
  const locationStats = filteredData.reduce((acc, vote) => {
    const locationKey = `${vote.city || 'Ciudad desconocida'}, ${vote.country || 'País desconocido'}`;
    
    if (!acc[locationKey]) {
      acc[locationKey] = {
        city: vote.city || 'Ciudad desconocida',
        country: vote.country || 'País desconocido',
        totalVotes: 0,
        optionBreakdown: {}
      };
    }
    
    acc[locationKey].totalVotes++;
    
    if (!acc[locationKey].optionBreakdown[vote.option_text]) {
      acc[locationKey].optionBreakdown[vote.option_text] = 0;
    }
    acc[locationKey].optionBreakdown[vote.option_text]++;
    
    return acc;
  }, {} as Record<string, LocationStats>);

  // Sort locations by vote count
  const sortedLocations = Object.values(locationStats)
    .sort((a, b) => b.totalVotes - a.totalVotes);

  const totalVotes = filteredData.length;
  const totalLocations = sortedLocations.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Estadísticas por Ubicación</CardTitle>
        <div className="flex items-center space-x-2">
          <Badge variant="outline">{totalLocations} ubicaciones</Badge>
          <Badge variant="secondary">{totalVotes} votos</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px]">
          <div className="space-y-4">
            {sortedLocations.map((location, index) => {
              const percentage = totalVotes > 0 ? ((location.totalVotes / totalVotes) * 100).toFixed(1) : 0;
              
              return (
                <div key={`${location.city}-${location.country}-${index}`} className="border-b pb-3 last:border-b-0">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm">{location.city}</p>
                      <p className="text-xs text-muted-foreground">{location.country}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="secondary">{location.totalVotes}</Badge>
                      <p className="text-xs text-muted-foreground mt-1">{percentage}%</p>
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    {Object.entries(location.optionBreakdown).map(([option, count]) => {
                      const optionPercentage = ((count / location.totalVotes) * 100).toFixed(0);
                      return (
                        <div key={option} className="flex items-center justify-between text-xs">
                          <span className="truncate flex-1 mr-2">{option}</span>
                          <span className="text-muted-foreground">
                            {count} ({optionPercentage}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            
            {sortedLocations.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                {selectedOptions.length > 0 
                  ? 'No hay datos para las opciones seleccionadas'
                  : 'Sin datos de ubicación disponibles'
                }
              </p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};