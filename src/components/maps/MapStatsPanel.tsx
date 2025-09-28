import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { BarChart3, Globe, MapPin, Filter } from 'lucide-react';
import { VoteLocation } from '@/hooks/useMapData';

interface MapStatsPanelProps {
  voteData: VoteLocation[];
  onFilterOption?: (option: string | null) => void;
  selectedOption?: string | null;
}

export const MapStatsPanel = ({ voteData, onFilterOption, selectedOption }: MapStatsPanelProps) => {
  const stats = useMemo(() => {
    if (!voteData.length) return null;

    // Agrupar por opción de voto
    const optionGroups = voteData.reduce((acc, vote) => {
      const option = vote.option_text;
      if (!acc[option]) {
        acc[option] = [];
      }
      acc[option].push(vote);
      return acc;
    }, {} as Record<string, VoteLocation[]>);

    // Estadísticas por opción
    const optionStats = Object.entries(optionGroups).map(([option, votes]) => ({
      option,
      count: votes.length,
      percentage: (votes.length / voteData.length) * 100,
      countries: [...new Set(votes.map(v => v.country).filter(Boolean))].length,
      cities: [...new Set(votes.map(v => v.city).filter(Boolean))].length,
    })).sort((a, b) => b.count - a.count);

    // Top países
    const countryGroups = voteData.reduce((acc, vote) => {
      const country = vote.country || 'Desconocido';
      acc[country] = (acc[country] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topCountries = Object.entries(countryGroups)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([country, count]) => ({
        country,
        count,
        percentage: (count / voteData.length) * 100
      }));

    // Top ciudades
    const cityGroups = voteData.reduce((acc, vote) => {
      const city = vote.city || 'Desconocida';
      acc[city] = (acc[city] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topCities = Object.entries(cityGroups)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([city, count]) => ({
        city,
        count,
        percentage: (count / voteData.length) * 100
      }));

    return {
      optionStats,
      topCountries,
      topCities,
      totalVotes: voteData.length,
      totalCountries: Object.keys(countryGroups).length,
      totalCities: Object.keys(cityGroups).length,
    };
  }, [voteData]);

  if (!stats) return null;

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

  return (
    <div className="h-full overflow-y-auto">
      <div className="space-y-3 p-1">
        {/* Resumen General */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="w-4 h-4" />
              Resumen Global
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="space-y-1">
                <p className="text-xl font-bold text-primary">{stats.totalVotes}</p>
                <p className="text-xs text-muted-foreground">Votos</p>
              </div>
              <div className="space-y-1">
                <p className="text-xl font-bold text-secondary">{stats.totalCountries}</p>
                <p className="text-xs text-muted-foreground">Países</p>
              </div>
              <div className="space-y-1">
                <p className="text-xl font-bold text-accent">{stats.totalCities}</p>
                <p className="text-xs text-muted-foreground">Ciudades</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Resultados por Opción */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Resultados por Opción
              </span>
              {selectedOption && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => onFilterOption?.(null)}
                  className="text-xs h-6 px-2"
                >
                  Limpiar
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {stats.optionStats.map((stat, index) => (
              <div key={stat.option} className="space-y-1">
                <Button
                  variant={selectedOption === stat.option ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onFilterOption?.(selectedOption === stat.option ? null : stat.option)}
                  className="h-auto p-2 justify-start text-left w-full"
                >
                  <div className="flex items-center gap-2 w-full">
                    <div 
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: getOptionColor(index) }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{stat.option}</p>
                      <p className="text-xs text-muted-foreground">
                        {stat.count} votos • {stat.countries} países
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {stat.percentage.toFixed(1)}%
                    </Badge>
                  </div>
                </Button>
                <Progress value={stat.percentage} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Top Países y Ciudades */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Top Países */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Globe className="w-4 h-4" />
                Top Países
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-1.5">
              {stats.topCountries.slice(0, 3).map((country, index) => (
                <div key={country.country} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground w-3">
                      {index + 1}
                    </span>
                    <span className="text-xs truncate">{country.country}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-medium">{country.count}</span>
                    <Badge variant="outline" className="text-xs px-1">
                      {country.percentage.toFixed(0)}%
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Top Ciudades */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4" />
                Top Ciudades
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-1.5">
              {stats.topCities.slice(0, 3).map((city, index) => (
                <div key={city.city} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground w-3">
                      {index + 1}
                    </span>
                    <span className="text-xs truncate">{city.city}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-medium">{city.count}</span>
                    <Badge variant="outline" className="text-xs px-1">
                      {city.percentage.toFixed(0)}%
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};