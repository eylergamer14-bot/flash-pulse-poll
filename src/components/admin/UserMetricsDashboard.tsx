import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';
import {
  Users,
  UserCheck,
  UserX,
  Shield,
  TrendingUp,
  Activity,
  RefreshCw
} from 'lucide-react';
import { useAdminAnalytics } from '@/hooks/useAdminAnalytics';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UserMetrics {
  totalUsers: number;
  verifiedUsers: number;
  bannedUsers: number;
  activeUsers: number;
  newUsersToday: number;
  retentionRate: number;
}

interface UserStatusData {
  name: string;
  value: number;
  color: string;
}

interface TopUser {
  user_id: string;
  username: string;
  display_name?: string;
  polls_count: number;
  votes_count: number;
  followers_count: number;
  is_verified: boolean;
}

const chartConfig = {
  newUsers: {
    label: "Nuevos Usuarios",
    color: "hsl(var(--chart-1))",
  },
  totalUsers: {
    label: "Total Usuarios",
    color: "hsl(var(--chart-2))",
  },
  engagement: {
    label: "Engagement",
    color: "hsl(var(--chart-3))",
  },
  retention: {
    label: "Retención",
    color: "hsl(var(--chart-4))",
  },
};

export const UserMetricsDashboard = () => {
  const { toast } = useToast();
  const { userGrowthData, loading: analyticsLoading, refetch } = useAdminAnalytics();
  
  const [metrics, setMetrics] = useState<UserMetrics>({
    totalUsers: 0,
    verifiedUsers: 0,
    bannedUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    retentionRate: 0
  });
  
  const [topUsers, setTopUsers] = useState<TopUser[]>([]);
  const [userStatusData, setUserStatusData] = useState<UserStatusData[]>([]);
  const [loading, setLoading] = useState(false);

  const loadUserMetrics = async () => {
    setLoading(true);
    try {
      // Obtener métricas básicas de usuarios
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('user_id, is_verified, is_banned, created_at');

      if (profilesData) {
        const today = new Date().toISOString().split('T')[0];
        const activeUsersLast30Days = new Set();

        // Obtener usuarios activos (que han votado en los últimos 30 días)
        const { data: recentVotes } = await supabase
          .from('votes')
          .select('user_id')
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
          .not('user_id', 'is', null);

        recentVotes?.forEach(vote => {
          if (vote.user_id) activeUsersLast30Days.add(vote.user_id);
        });

        const totalUsers = profilesData.length;
        const verifiedUsers = profilesData.filter(p => p.is_verified).length;
        const bannedUsers = profilesData.filter(p => p.is_banned).length;
        const newUsersToday = profilesData.filter(p => 
          p.created_at.startsWith(today)
        ).length;

        // Calcular retención (usuarios nuevos que permanecen activos)
        const newUsersLast30Days = profilesData.filter(p => {
          const createdDate = new Date(p.created_at);
          const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          return createdDate >= thirtyDaysAgo;
        });

        const retainedNewUsers = newUsersLast30Days.filter(p => 
          activeUsersLast30Days.has(p.user_id)
        ).length;

        const retentionRate = newUsersLast30Days.length > 0 
          ? Math.round((retainedNewUsers / newUsersLast30Days.length) * 100)
          : 0;

        setMetrics({
          totalUsers,
          verifiedUsers,
          bannedUsers,
          activeUsers: activeUsersLast30Days.size,
          newUsersToday,
          retentionRate
        });

        // Datos para el gráfico de pastel
        setUserStatusData([
          { name: 'Activos', value: activeUsersLast30Days.size, color: 'hsl(var(--chart-1))' },
          { name: 'Verificados', value: verifiedUsers, color: 'hsl(var(--chart-2))' },
          { name: 'Inactivos', value: totalUsers - activeUsersLast30Days.size, color: 'hsl(var(--chart-3))' },
          { name: 'Baneados', value: bannedUsers, color: 'hsl(var(--chart-4))' }
        ]);
      }

      // Obtener top usuarios
      const { data: topUsersData } = await supabase
        .from('profiles')
        .select(`
          user_id,
          username,
          display_name,
          polls_count,
          votes_count,
          followers_count,
          is_verified
        `)
        .order('polls_count', { ascending: false })
        .limit(5);

      if (topUsersData) {
        setTopUsers(topUsersData);
      }

    } catch (error) {
      console.error('Error loading user metrics:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar las métricas de usuarios",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserMetrics();
  }, []);

  const handleRefresh = () => {
    loadUserMetrics();
    refetch();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Dashboard de Usuarios</h2>
          <p className="text-muted-foreground">
            Métricas detalladas y análisis de la base de usuarios
          </p>
        </div>
        <Button 
          onClick={handleRefresh} 
          disabled={loading || analyticsLoading}
          size="sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Total</span>
            </div>
            <p className="text-2xl font-bold mt-1">{metrics.totalUsers.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">usuarios registrados</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-success" />
              <span className="text-sm font-medium">Verificados</span>
            </div>
            <p className="text-2xl font-bold mt-1">{metrics.verifiedUsers.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">
              {metrics.totalUsers > 0 ? Math.round((metrics.verifiedUsers / metrics.totalUsers) * 100) : 0}% del total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium">Activos</span>
            </div>
            <p className="text-2xl font-bold mt-1">{metrics.activeUsers.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">últimos 30 días</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-success" />
              <span className="text-sm font-medium">Nuevos Hoy</span>
            </div>
            <p className="text-2xl font-bold mt-1">{metrics.newUsersToday.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">registros del día</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserX className="w-4 h-4 text-destructive" />
              <span className="text-sm font-medium">Baneados</span>
            </div>
            <p className="text-2xl font-bold mt-1">{metrics.bannedUsers.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">usuarios suspendidos</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Retención</span>
            </div>
            <p className="text-2xl font-bold mt-1">{metrics.retentionRate}%</p>
            <p className="text-xs text-muted-foreground">últimos 30 días</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crecimiento de usuarios */}
        <Card>
          <CardHeader>
            <CardTitle>Crecimiento de Usuarios</CardTitle>
            <CardDescription>
              Evolución diaria del registro de usuarios
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={userGrowthData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(value) => new Date(value).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Area
                    type="monotone"
                    dataKey="newUsers"
                    stackId="1"
                    stroke="hsl(var(--chart-1))"
                    fill="hsl(var(--chart-1))"
                    fillOpacity={0.6}
                  />
                  <Area
                    type="monotone"
                    dataKey="totalUsers"
                    stackId="2"
                    stroke="hsl(var(--chart-2))"
                    fill="hsl(var(--chart-2))"
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Distribución de usuarios */}
        <Card>
          <CardHeader>
            <CardTitle>Distribución de Usuarios</CardTitle>
            <CardDescription>
              Segmentación por estado y actividad
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={userStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {userStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip 
                    content={<ChartTooltipContent />}
                    formatter={(value, name) => [value, name]}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top usuarios */}
      <Card>
        <CardHeader>
          <CardTitle>Usuarios Más Activos</CardTitle>
          <CardDescription>
            Top 5 usuarios por cantidad de encuestas creadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topUsers.map((user, index) => (
              <div key={user.user_id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">
                        {user.display_name || user.username}
                      </span>
                      {user.is_verified && (
                        <Badge variant="secondary" className="text-xs">
                          <UserCheck className="w-3 h-3 mr-1" />
                          Verificado
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">@{user.username}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex space-x-4 text-sm">
                    <div>
                      <p className="font-semibold">{user.polls_count}</p>
                      <p className="text-muted-foreground">Encuestas</p>
                    </div>
                    <div>
                      <p className="font-semibold">{user.votes_count}</p>
                      <p className="text-muted-foreground">Votos</p>
                    </div>
                    <div>
                      <p className="font-semibold">{user.followers_count}</p>
                      <p className="text-muted-foreground">Seguidores</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};