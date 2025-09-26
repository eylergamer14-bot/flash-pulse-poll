import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { TrendingUp } from 'lucide-react';

interface MetricHistory {
  id: string;
  metric_name: string;
  metric_value: number;
  unit?: string;
  created_at: string;
}

interface MetricChartProps {
  metricHistory: MetricHistory[];
  getMetricHistory: (metricName: string, hours?: number) => Promise<void>;
}

const AVAILABLE_METRICS = [
  { value: 'cpu_usage', label: 'CPU Usage', unit: '%', color: '#8884d8' },
  { value: 'memory_usage', label: 'Memory Usage', unit: '%', color: '#82ca9d' },
  { value: 'response_time', label: 'Response Time', unit: 'ms', color: '#ffc658' },
  { value: 'disk_usage', label: 'Disk Usage', unit: '%', color: '#ff7300' }
];

const TIME_RANGES = [
  { value: '1', label: '1 Hour' },
  { value: '6', label: '6 Hours' },
  { value: '24', label: '24 Hours' },
  { value: '72', label: '3 Days' },
  { value: '168', label: '1 Week' }
];

export function MetricChart({ metricHistory, getMetricHistory }: MetricChartProps) {
  const [selectedMetric, setSelectedMetric] = useState('cpu_usage');
  const [timeRange, setTimeRange] = useState('24');
  const [loading, setLoading] = useState(false);

  const currentMetric = AVAILABLE_METRICS.find(m => m.value === selectedMetric);

  useEffect(() => {
    handleFetchData();
  }, [selectedMetric, timeRange]);

  const handleFetchData = async () => {
    setLoading(true);
    await getMetricHistory(selectedMetric, parseInt(timeRange));
    setLoading(false);
  };

  const chartData = metricHistory.map(item => ({
    time: format(new Date(item.created_at), 'HH:mm'),
    value: parseFloat(item.metric_value.toString()),
    fullTime: item.created_at
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border border-border rounded p-2 shadow-lg">
          <p className="font-semibold">{format(new Date(data.fullTime), 'MMM dd, HH:mm')}</p>
          <p className="text-sm">
            <span style={{ color: currentMetric?.color }}>
              {currentMetric?.label}: {payload[0].value}{currentMetric?.unit}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Performance Metrics
            </CardTitle>
            <div className="flex items-center gap-2">
              <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_METRICS.map(metric => (
                    <SelectItem key={metric.value} value={metric.value}>
                      {metric.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_RANGES.map(range => (
                    <SelectItem key={range.value} value={range.value}>
                      {range.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={handleFetchData}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Refresh'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <div className="text-center">
                <p>No data available for the selected metric and time range</p>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="mt-2"
                  onClick={handleFetchData}
                >
                  Refresh Data
                </Button>
              </div>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="time" 
                    tick={{ fontSize: 12 }}
                    tickLine={{ stroke: 'currentColor', opacity: 0.3 }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    tickLine={{ stroke: 'currentColor', opacity: 0.3 }}
                    label={{ 
                      value: currentMetric?.unit || '', 
                      angle: -90, 
                      position: 'insideLeft',
                      style: { textAnchor: 'middle' }
                    }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke={currentMetric?.color}
                    strokeWidth={2}
                    dot={{ fill: currentMetric?.color, strokeWidth: 2, r: 3 }}
                    activeDot={{ r: 5, stroke: currentMetric?.color, strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {Math.max(...chartData.map(d => d.value)).toFixed(1)}{currentMetric?.unit}
              </div>
              <p className="text-xs text-muted-foreground">Peak</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {Math.min(...chartData.map(d => d.value)).toFixed(1)}{currentMetric?.unit}
              </div>
              <p className="text-xs text-muted-foreground">Minimum</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {(chartData.reduce((sum, d) => sum + d.value, 0) / chartData.length).toFixed(1)}{currentMetric?.unit}
              </div>
              <p className="text-xs text-muted-foreground">Average</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {chartData[chartData.length - 1]?.value.toFixed(1)}{currentMetric?.unit}
              </div>
              <p className="text-xs text-muted-foreground">Current</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}