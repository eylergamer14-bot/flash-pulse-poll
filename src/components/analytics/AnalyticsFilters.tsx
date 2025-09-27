import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar, Filter, X, RotateCcw } from 'lucide-react';

interface AnalyticsFiltersProps {
  dateRange: number;
  filters: {
    category: string;
    country: string; 
    device: string;
  };
  onDateRangeChange: (range: number) => void;
  onFiltersChange: (filters: any) => void;
  className?: string;
}

export function AnalyticsFilters({
  dateRange,
  filters,
  onDateRangeChange,
  onFiltersChange,
  className = ''
}: AnalyticsFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const dateRangeOptions = [
    { value: 7, label: 'Últimos 7 días' },
    { value: 30, label: 'Últimos 30 días' },
    { value: 90, label: 'Últimos 3 meses' },
    { value: 365, label: 'Último año' }
  ];

  const categoryOptions = [
    { value: 'all', label: 'Todas las categorías' },
    { value: 'general', label: 'General' },
    { value: 'tech', label: 'Tecnología' },
    { value: 'sports', label: 'Deportes' },
    { value: 'entertainment', label: 'Entretenimiento' },
    { value: 'politics', label: 'Política' },
    { value: 'lifestyle', label: 'Estilo de vida' },
    { value: 'brands', label: 'Marcas' }
  ];

  const countryOptions = [
    { value: 'all', label: 'Todos los países' },
    { value: 'US', label: 'Estados Unidos' },
    { value: 'MX', label: 'México' },
    { value: 'ES', label: 'España' },
    { value: 'AR', label: 'Argentina' },
    { value: 'CO', label: 'Colombia' },
    { value: 'PE', label: 'Perú' }
  ];

  const deviceOptions = [
    { value: 'all', label: 'Todos los dispositivos' },
    { value: 'desktop', label: 'Escritorio' },
    { value: 'mobile', label: 'Móvil' },
    { value: 'tablet', label: 'Tablet' }
  ];

  const handleFilterChange = (key: string, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      category: 'all',
      country: 'all',
      device: 'all'
    });
    onDateRangeChange(30);
  };

  const getActiveFiltersCount = () => {
    return Object.values(filters).filter(value => value !== '' && value !== 'all').length;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <Card className={`glass-card ${className}`}>
      <CardContent className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Main Filters Row */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              Filtros
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>

            {/* Date Range Selector */}
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Select
                value={dateRange.toString()}
                onValueChange={(value) => onDateRangeChange(parseInt(value))}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dateRangeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Active Filters Display */}
            {activeFiltersCount > 0 && (
              <div className="flex items-center gap-2">
                {filters.category && filters.category !== 'all' && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Categoría: {categoryOptions.find(c => c.value === filters.category)?.label}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => handleFilterChange('category', 'all')}
                    />
                  </Badge>
                )}
                {filters.country && filters.country !== 'all' && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    País: {countryOptions.find(c => c.value === filters.country)?.label}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => handleFilterChange('country', 'all')}
                    />
                  </Badge>
                )}
                {filters.device && filters.device !== 'all' && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Dispositivo: {deviceOptions.find(d => d.value === filters.device)?.label}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => handleFilterChange('device', 'all')}
                    />
                  </Badge>
                )}
              </div>
            )}

            {/* Clear All Button */}
            {activeFiltersCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Limpiar todo
              </Button>
            )}
          </div>
        </div>

        {/* Expanded Filters */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Category Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Categoría
                </label>
                <Select
                  value={filters.category}
                  onValueChange={(value) => handleFilterChange('category', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Country Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  País
                </label>
                <Select
                  value={filters.country}
                  onValueChange={(value) => handleFilterChange('country', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {countryOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Device Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Dispositivo
                </label>
                <Select
                  value={filters.device}
                  onValueChange={(value) => handleFilterChange('device', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {deviceOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}