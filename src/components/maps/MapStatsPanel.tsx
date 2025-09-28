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
    <div className="space-y-4">
      {/* Resumen General */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="w-4 h-4" />
            Resumen Global
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="space-y-1">
              <p className="text-2xl font-bold text-primary">{stats.totalVotes}</p>
              <p className="text-xs text-muted-foreground">Votos</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold text-secondary">{stats.totalCountries}</p>
              <p className="text-xs text-muted-foreground">Países</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold text-accent">{stats.totalCities}</p>
              <p className="text-xs text-muted-foreground">Ciudades</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resultados por Opción */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-base">
            <span className="flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Por Opción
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
        <CardContent className="space-y-3">
          {stats.optionStats.map((stat, index) => (
            <div key={stat.option} className="space-y-2">
              <div className="flex items-center justify-between">
                <Button
                  variant={selectedOption === stat.option ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onFilterOption?.(selectedOption === stat.option ? null : stat.option)}
                  className="h-auto p-2 justify-start text-left flex-1"
                >
                  <div className="flex items-center gap-2 w-full">
                    <div 
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: getOptionColor(index) }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{stat.option}</p>
                      <p className="text-xs text-muted-foreground">
                        {stat.count} votos • {stat.countries} países
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {stat.percentage.toFixed(1)}%
                    </Badge>
                  </div>
                </Button>
              </div>
              <Progress value={stat.percentage} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Top Países */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="w-4 h-4" />
            Top Países
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {stats.topCountries.map((country, index) => (
            <div key={country.country} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground w-4">
                  {index + 1}
                </span>
                <span className="text-sm">{country.country}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{country.count}</span>
                <Badge variant="outline" className="text-xs">
                  {country.percentage.toFixed(1)}%
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Top Ciudades */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="w-4 h-4" />
            Top Ciudades
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {stats.topCities.map((city, index) => (
            <div key={city.city} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground w-4">
                  {index + 1}
                </span>
                <span className="text-sm">{city.city}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{city.count}</span>
                <Badge variant="outline" className="text-xs">
                  {city.percentage.toFixed(1)}%
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};