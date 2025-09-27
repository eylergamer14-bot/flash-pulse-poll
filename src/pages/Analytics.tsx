import { AdvancedAnalyticsDashboard } from '@/components/analytics';

export default function Analytics() {
  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Analytics Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Análisis profundo de rendimiento y engagement de tu contenido
        </p>
      </div>
      
      <AdvancedAnalyticsDashboard />
    </div>
  );
}