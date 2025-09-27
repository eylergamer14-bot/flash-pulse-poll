import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Filter, X, SlidersHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export interface SearchFilters {
  category?: string;
  pollType?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sortBy: 'trending' | 'newest' | 'popular';
}

interface SearchFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onClearFilters: () => void;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

const categories = [
  { value: 'general', label: 'General' },
  { value: 'sports', label: 'Deportes' },
  { value: 'technology', label: 'Tecnología' },
  { value: 'entertainment', label: 'Entretenimiento' },
  { value: 'politics', label: 'Política' },
  { value: 'science', label: 'Ciencia' },
  { value: 'lifestyle', label: 'Estilo de vida' },
  { value: 'food', label: 'Comida' },
  { value: 'travel', label: 'Viajes' },
  { value: 'music', label: 'Música' },
  { value: 'movies', label: 'Películas' },
  { value: 'gaming', label: 'Gaming' },
  { value: 'fashion', label: 'Moda' },
  { value: 'health', label: 'Salud' },
  { value: 'education', label: 'Educación' },
  { value: 'business', label: 'Negocios' },
  { value: 'art', label: 'Arte' },
  { value: 'nature', label: 'Naturaleza' },
  { value: 'history', label: 'Historia' },
  { value: 'philosophy', label: 'Filosofía' }
];

const pollTypes = [
  { value: 'poll', label: 'Encuesta' },
  { value: 'versus', label: 'Versus' }
];

const sortOptions = [
  { value: 'trending', label: 'Tendencia' },
  { value: 'newest', label: 'Más recientes' },
  { value: 'popular', label: 'Populares' }
];

export function SearchFilters({ 
  filters, 
  onFiltersChange, 
  onClearFilters, 
  isExpanded, 
  onToggleExpanded 
}: SearchFiltersProps) {
  const [dateFromOpen, setDateFromOpen] = useState(false);
  const [dateToOpen, setDateToOpen] = useState(false);

  const activeFiltersCount = Object.values(filters).filter(value => 
    value && value !== 'trending'
  ).length;

  const handleFilterChange = (key: keyof SearchFilters, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilter = (key: keyof SearchFilters) => {
    const newFilters = { ...filters };
    delete newFilters[key];
    onFiltersChange(newFilters);
  };

  return (
    <div className="space-y-4">
      {/* Filter Toggle Button */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleExpanded}
          className="flex items-center gap-2"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filtros
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
        
        {activeFiltersCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="text-muted-foreground"
          >
            <X className="w-4 h-4 mr-1" />
            Limpiar
          </Button>
        )}
      </div>

      {/* Active Filters */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.category && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {categories.find(c => c.value === filters.category)?.label}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => clearFilter('category')}
              />
            </Badge>
          )}
          {filters.pollType && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {pollTypes.find(t => t.value === filters.pollType)?.label}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => clearFilter('pollType')}
              />
            </Badge>
          )}
          {filters.dateFrom && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Desde: {format(filters.dateFrom, 'dd/MM/yyyy')}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => clearFilter('dateFrom')}
              />
            </Badge>
          )}
          {filters.dateTo && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Hasta: {format(filters.dateTo, 'dd/MM/yyyy')}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => clearFilter('dateTo')}
              />
            </Badge>
          )}
        </div>
      )}

      {/* Expanded Filters */}
      {isExpanded && (
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category Filter */}
              <div className="space-y-2">
                <Label>Categoría</Label>
                <Select
                  value={filters.category || ''}
                  onValueChange={(value) => 
                    handleFilterChange('category', value || undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todas las categorías" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todas las categorías</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Poll Type Filter */}
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select
                  value={filters.pollType || ''}
                  onValueChange={(value) => 
                    handleFilterChange('pollType', value || undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todos los tipos</SelectItem>
                    {pollTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date From Filter */}
              <div className="space-y-2">
                <Label>Fecha desde</Label>
                <Popover open={dateFromOpen} onOpenChange={setDateFromOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full pl-3 text-left font-normal"
                    >
                      {filters.dateFrom ? (
                        format(filters.dateFrom, 'PPP', { locale: es })
                      ) : (
                        <span>Selecciona fecha</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.dateFrom}
                      onSelect={(date) => {
                        handleFilterChange('dateFrom', date);
                        setDateFromOpen(false);
                      }}
                      disabled={(date) =>
                        date > new Date() || date < new Date('1900-01-01')
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Date To Filter */}
              <div className="space-y-2">
                <Label>Fecha hasta</Label>
                <Popover open={dateToOpen} onOpenChange={setDateToOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full pl-3 text-left font-normal"
                    >
                      {filters.dateTo ? (
                        format(filters.dateTo, 'PPP', { locale: es })
                      ) : (
                        <span>Selecciona fecha</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.dateTo}
                      onSelect={(date) => {
                        handleFilterChange('dateTo', date);
                        setDateToOpen(false);
                      }}
                      disabled={(date) =>
                        date > new Date() || 
                        date < new Date('1900-01-01') ||
                        (filters.dateFrom && date < filters.dateFrom)
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Sort By */}
            <div className="space-y-2">
              <Label>Ordenar por</Label>
              <Select
                value={filters.sortBy}
                onValueChange={(value) => 
                  handleFilterChange('sortBy', value as any)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}