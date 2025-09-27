import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ResponsiveContainer,
  LineChart,
  AreaChart,
  BarChart,
  PieChart,
  Pie,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';
import { Download, Maximize2, TrendingUp, MoreHorizontal } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface InteractiveChartProps {
  title: string;
  data: any[];
  type: 'line' | 'area' | 'bar' | 'pie' | 'donut';
  dataKeys: string[];
  colors: string[];
  className?: string;
  showControls?: boolean;
  enableDrillDown?: boolean;
}

export function InteractiveChart({
  title,
  data,
  type,
  dataKeys,
  colors,
  className = '',
  showControls = true,
  enableDrillDown = false
}: InteractiveChartProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  const filteredData = selectedPeriod === 'all' ? data : data.slice(-7); // Last 7 days if not all

  const renderChart = () => {
    const chartConfig = dataKeys.reduce((acc, key, index) => ({
      ...acc,
      [key]: {
        label: key.charAt(0).toUpperCase() + key.slice(1),
        color: colors[index] || 'hsl(var(--primary))'
      }
    }), {});

    switch (type) {
      case 'line':
        return (
          <ChartContainer config={chartConfig}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="date" 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                {dataKeys.map((key, index) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={colors[index]}
                    strokeWidth={2}
                    dot={{ fill: colors[index], strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: colors[index], strokeWidth: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        );

      case 'area':
        return (
          <ChartContainer config={chartConfig}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="date" 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                {dataKeys.map((key, index) => (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stackId="1"
                    stroke={colors[index]}
                    fill={colors[index]}
                    fillOpacity={0.6}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        );

      case 'bar':
        return (
          <ChartContainer config={chartConfig}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                {dataKeys.map((key, index) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    fill={colors[index]}
                    radius={[4, 4, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        );

      case 'pie':
      case 'donut':
        return (
          <ChartContainer config={chartConfig}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={filteredData}
                  cx="50%"
                  cy="50%"
                  innerRadius={type === 'donut' ? 60 : 0}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {filteredData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        );

      default:
        return null;
    }
  };

  const handleExport = () => {
    // In a real implementation, this would export the chart data
    const dataStr = JSON.stringify(filteredData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `${title.toLowerCase().replace(/\s+/g, '_')}_data.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <Card className={`glass-card ${className} ${isExpanded ? 'col-span-full' : ''}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
        
        {showControls && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {filteredData.length} puntos de data
            </Badge>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedPeriod(selectedPeriod === 'all' ? 'week' : 'all')}
              className="h-6 w-6"
            >
              <MoreHorizontal className="h-3 w-3" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExport}
              className="h-6 w-6"
            >
              <Download className="h-3 w-3" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-6 w-6"
            >
              <Maximize2 className="h-3 w-3" />
            </Button>
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        {filteredData.length === 0 ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            <div className="text-center">
              <TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No hay datos disponibles</p>
            </div>
          </div>
        ) : (
          renderChart()
        )}
        
        {enableDrillDown && filteredData.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex flex-wrap gap-2">
              {dataKeys.map((key, index) => (
                <Badge 
                  key={key} 
                  variant="secondary"
                  className="text-xs"
                  style={{ backgroundColor: `${colors[index]}20`, color: colors[index] }}
                >
                  {key}: {filteredData.reduce((sum, item) => sum + (item[key] || 0), 0)}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}