import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Zap, Users, TrendingUp, Clock, Brain, Star, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface RayoAnalytics {
  totalRequests: number;
  successRate: number;
  avgResponseTime: number;
  dailyUsage: { date: string; requests: number; users: number }[];
  requestTypes: { type: string; count: number; percentage: number }[];
  userEngagement: { plan: string; usage: number; color: string }[];
  topUsers: { username: string; requests: number; plan: string }[];
  errorLog: { time: string; error: string; user: string; type: string }[];
}

export const RayoAdminDashboard = () => {
  const { user, profile } = useAuth();
  const [analytics, setAnalytics] = useState<RayoAnalytics>({
    totalRequests: 15847,
    successRate: 98.2,
    avgResponseTime: 1.8,
    dailyUsage: [
      { date: '2024-01-15', requests: 234, users: 89 },
      { date: '2024-01-16', requests: 456, users: 123 },
      { date: '2024-01-17', requests: 389, users: 98 },
      { date: '2024-01-18', requests: 567, users: 156 },
      { date: '2024-01-19', requests: 445, users: 134 },
      { date: '2024-01-20', requests: 623, users: 178 },
      { date: '2024-01-21', requests: 701, users: 203 }
    ],
    requestTypes: [
      { type: 'poll_suggestion', count: 6234, percentage: 39.3 },
      { type: 'post_vote_insight', count: 5421, percentage: 34.2 },
      { type: 'global_question', count: 2456, percentage: 15.5 },
      { type: 'moderation', count: 1234, percentage: 7.8 },
      { type: 'share_enhancement', count: 502, percentage: 3.2 }
    ],
    userEngagement: [
      { plan: 'Free', usage: 8234, color: '#8B5CF6' },
      { plan: 'Pro', usage: 7613, color: '#06B6D4' }
    ],
    topUsers: [
      { username: 'pollmaster2024', requests: 234, plan: 'Pro' },
      { username: 'trendwatcher', requests: 198, plan: 'Pro' },
      { username: 'votefan', requests: 167, plan: 'Free' },
      { username: 'questioneer', requests: 145, plan: 'Pro' },
      { username: 'insightseeker', requests: 134, plan: 'Free' }
    ],
    errorLog: [
      { time: '10:23', error: 'Rate limit exceeded', user: 'user123', type: 'warning' },
      { time: '09:45', error: 'OpenAI API timeout', user: 'system', type: 'error' },
      { time: '08:12', error: 'Invalid request format', user: 'user456', type: 'warning' }
    ]
  });

  if (!user || !profile?.is_admin) {
    return (
      <Card className="glass-card">
        <CardContent className="p-6 text-center">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-warning" />
          <p className="text-muted-foreground">
            Solo administradores pueden acceder al dashboard de Rayo ⚡
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Requests Total</p>
                <p className="text-2xl font-bold">{analytics.totalRequests.toLocaleString()}</p>
              </div>
              <Zap className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold text-green-500">{analytics.successRate}%</p>
              </div>
              <Star className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Response</p>
                <p className="text-2xl font-bold">{analytics.avgResponseTime}s</p>
              </div>
              <Clock className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold">2,456</p>
              </div>
              <Users className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="usage" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="usage">Uso Diario</TabsTrigger>
          <TabsTrigger value="types">Tipos de Request</TabsTrigger>
          <TabsTrigger value="users">Top Users</TabsTrigger>
          <TabsTrigger value="errors">Log de Errores</TabsTrigger>
        </TabsList>

        <TabsContent value="usage">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Uso de Rayo ⚡ AI - Últimos 7 días</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.dailyUsage}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="requests" stroke="#8B5CF6" strokeWidth={2} />
                  <Line type="monotone" dataKey="users" stroke="#06B6D4" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="types">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Distribución por Tipo de Request</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={analytics.requestTypes}
                      dataKey="count"
                      nameKey="type"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8B5CF6"
                    >
                      {analytics.requestTypes.map((entry, index) => {
                        const colors = ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'];
                        return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                      })}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Detalle por Función</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.requestTypes.map((type, index) => (
                    <div key={type.type} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'][index] }}
                        />
                        <span className="text-sm capitalize">{type.type.replace('_', ' ')}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{type.count.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">{type.percentage}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Top Users de Rayo ⚡ AI</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.topUsers.map((user, index) => (
                  <div key={user.username} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-full text-white font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{user.username}</div>
                        <Badge 
                          className={user.plan === 'Pro' ? 'bg-primary/20 text-primary' : 'bg-secondary'}
                          variant="outline"
                        >
                          {user.plan}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{user.requests}</div>
                      <div className="text-xs text-muted-foreground">requests</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="errors">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Log de Errores Recientes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.errorLog.map((error, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border border-border/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-2 h-2 rounded-full ${
                        error.type === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                      }`} />
                      <div>
                        <div className="font-medium">{error.error}</div>
                        <div className="text-sm text-muted-foreground">Usuario: {error.user}</div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">{error.time}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};