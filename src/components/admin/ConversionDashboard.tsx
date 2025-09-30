import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Users, DollarSign, Target, Activity } from 'lucide-react';
import { useConversionMetrics } from '@/hooks/useConversionMetrics';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--destructive))'];

export const ConversionDashboard = () => {
  const { metrics, loading } = useConversionMetrics();

  if (loading || !metrics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Cargando métricas de conversión...</p>
      </div>
    );
  }

  const funnelData = [
    { step: 'Visitantes', value: metrics.onboardingFunnel.step1_visitors, percentage: 100 },
    { 
      step: 'Votaron', 
      value: metrics.onboardingFunnel.step2_voted,
      percentage: Math.round((metrics.onboardingFunnel.step2_voted / metrics.onboardingFunnel.step1_visitors) * 100)
    },
    { 
      step: 'Registrados', 
      value: metrics.onboardingFunnel.step3_registered,
      percentage: Math.round((metrics.onboardingFunnel.step3_registered / metrics.onboardingFunnel.step1_visitors) * 100)
    },
    { 
      step: 'Crearon Poll', 
      value: metrics.onboardingFunnel.step4_created_poll,
      percentage: Math.round((metrics.onboardingFunnel.step4_created_poll / metrics.onboardingFunnel.step1_visitors) * 100)
    },
    { 
      step: 'Suscripción Pro', 
      value: metrics.onboardingFunnel.step5_subscribed,
      percentage: Math.round((metrics.onboardingFunnel.step5_subscribed / metrics.onboardingFunnel.step1_visitors) * 100)
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Dashboard de Conversión</h2>
      </div>

      {/* Guest to Registered Conversion */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="w-5 h-5" />
            <span>Conversión: Invitado → Registrado</span>
          </CardTitle>
          <CardDescription>Últimos 7 días</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{metrics.guestToRegistered.totalGuests.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Invitados Totales</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-accent">{metrics.guestToRegistered.newRegistrations.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Nuevos Registros</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-success">{metrics.guestToRegistered.conversionRate}%</p>
              <p className="text-sm text-muted-foreground">Tasa de Conversión</p>
              <Badge className="mt-2" variant={metrics.guestToRegistered.conversionRate > 5 ? 'default' : 'secondary'}>
                {metrics.guestToRegistered.conversionRate > 5 ? 'Excelente' : 'Mejorable'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Free to Pro Conversion */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5" />
            <span>Conversión: Free → Pro</span>
          </CardTitle>
          <CardDescription>Métricas de suscripciones</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{metrics.freeToPro.totalUsers.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Usuarios Total</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-accent">{metrics.freeToPro.proUsers.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Usuarios Pro</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-success">{metrics.freeToPro.conversionRate}%</p>
              <p className="text-sm text-muted-foreground">Tasa Conversión Pro</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-warning">${metrics.freeToPro.monthlyRevenue.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground">Revenue Mensual</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Onboarding Funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Target className="w-5 h-5" />
            <span>Embudo de Onboarding</span>
          </CardTitle>
          <CardDescription>Últimos 30 días - Paso a paso del usuario</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={funnelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="step" type="category" width={120} />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.step}</p>
                        <p className="text-sm text-primary">
                          {payload[0].payload.value.toLocaleString()} usuarios
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {payload[0].payload.percentage}% del total
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          
          <div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-4">
            {funnelData.map((step, index) => (
              <div key={index} className="text-center p-3 rounded-lg border border-border">
                <p className="text-lg font-bold" style={{ color: COLORS[index % COLORS.length] }}>
                  {step.percentage}%
                </p>
                <p className="text-xs text-muted-foreground">{step.step}</p>
                <p className="text-sm font-medium mt-1">{step.value.toLocaleString()}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Retention Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>Métricas de Retención</span>
          </CardTitle>
          <CardDescription>Usuarios activos y retención</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{metrics.retention.dau.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">DAU</p>
              <p className="text-xs text-muted-foreground mt-1">Usuarios Activos Diarios</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-accent">{metrics.retention.wau.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">WAU</p>
              <p className="text-xs text-muted-foreground mt-1">Usuarios Activos Semanales</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-success">{metrics.retention.mau.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">MAU</p>
              <p className="text-xs text-muted-foreground mt-1">Usuarios Activos Mensuales</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-warning">{metrics.retention.retention7d}%</p>
              <p className="text-sm text-muted-foreground">Retención 7D</p>
              <p className="text-xs text-muted-foreground mt-1">Últimos 7 días</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-destructive">{metrics.retention.retention30d}%</p>
              <p className="text-sm text-muted-foreground">Retención 30D</p>
              <p className="text-xs text-muted-foreground mt-1">Últimos 30 días</p>
            </div>
          </div>

          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h4 className="font-semibold mb-2">Análisis de Retención</h4>
            <div className="space-y-2 text-sm">
              <p>
                • <span className="font-medium">Ratio DAU/MAU:</span> {' '}
                {metrics.retention.mau > 0 
                  ? Math.round((metrics.retention.dau / metrics.retention.mau) * 100) 
                  : 0}% - {' '}
                {metrics.retention.mau > 0 && (metrics.retention.dau / metrics.retention.mau) > 0.2 
                  ? 'Excelente engagement'
                  : 'Oportunidad de mejora'}
              </p>
              <p>
                • <span className="font-medium">Tasa de Retención 7D:</span> {' '}
                {metrics.retention.retention7d}% - {' '}
                {metrics.retention.retention7d > 40 
                  ? 'Muy buena retención'
                  : metrics.retention.retention7d > 20
                    ? 'Retención promedio'
                    : 'Requiere optimización'}
              </p>
              <p>
                • <span className="font-medium">Tasa de Retención 30D:</span> {' '}
                {metrics.retention.retention30d}% - {' '}
                {metrics.retention.retention30d > 30 
                  ? 'Excelente retención a largo plazo'
                  : 'Trabajar en engagement a largo plazo'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
