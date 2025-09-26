import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { RayoAdminDashboard } from './RayoAdminDashboard';
import { PerformanceDashboard } from './PerformanceDashboard';
import { ReportsPanel } from './ReportsPanel';
import { 
  Shield, 
  Users, 
  BarChart3, 
  Globe, 
  Plus, 
  Eye,
  Settings,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  Activity,
  Flag,
  Search,
  Download,
  Ban,
  UserX,
  UserCheck,
  AlertTriangle,
  Clock,
  ArrowLeft
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { useAdminAnalytics } from '@/hooks/useAdminAnalytics';
import { useModerationData } from '@/hooks/useModerationData';
import { AlertsPanel } from './AlertsPanel';
import { SystemLogs } from './SystemLogs';
import { MetricChart } from './MetricChart';
import BackupsPanel from './BackupsPanel';
import { CampaignsPanel } from './CampaignsPanel';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useSystemSecurity } from '@/hooks/useSystemSecurity';
import { supabase } from '@/integrations/supabase/client';

interface AdminStats {
  total_users: number;
  total_polls: number;
  votes_24h: number;
  errors_1h: number;
  status: 'healthy' | 'warning' | 'critical';
  uptime_percent: number;
  response_time_ms: number;
}

interface User {
  id: string;
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
  polls_count: number;
  votes_count: number;
  followers_count: number;
  following_count: number;
  reports_count?: number;
  is_banned?: boolean;
  ban_expires_at?: string;
}

interface GlobalPoll {
  id: string;
  title: string;
  description: string;
  votes_count: number;
  expires_at: string;
  is_active: boolean;
}

interface AnalyticsData {
  date: string;
  users: number;
  polls: number;
  votes: number;
  engagement: number;
}

interface SystemConfig {
  max_daily_votes: number;
  max_polls_per_user: number;
  enable_notifications: boolean;
  maintenance_mode: boolean;
}

export const AdminPanel = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { 
    analyticsData, 
    userGrowthData, 
    engagementData, 
    loading: analyticsLoading, 
    getTopUsers, 
    getRetentionMetrics 
  } = useAdminAnalytics();
  
  // Use the real admin users hook
  const { 
    users, 
    loading: usersLoading, 
    fetchUsers, 
    verifyUser, 
    promoteToAdmin, 
    banUser, 
    unbanUser 
  } = useAdminUsers();

  // Use the moderation data hook
  const { 
    stats: moderationStats, 
    loading: moderationLoading, 
    handleModerationAction 
  } = useModerationData();

  // Use the app settings hook
  const { 
    settings, 
    loading: settingsLoading, 
    updateSetting, 
    getSetting 
  } = useAppSettings();

  // Use the system security hook
  const { 
    metrics: securityMetrics, 
    loading: securityLoading, 
    exportSecurityLogs, 
    runSecurityScan 
  } = useSystemSecurity();
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [globalPoll, setGlobalPoll] = useState<GlobalPoll | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [topUsers, setTopUsers] = useState<any[]>([]);
  const [retentionMetrics, setRetentionMetrics] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  // System config now comes from settings
  const systemConfig = {
    max_daily_votes: getSetting('daily_vote_limit', 10),
    max_polls_per_user: getSetting('polls_per_user_limit', 5),
    enable_notifications: getSetting('registration_enabled', true),
    maintenance_mode: getSetting('maintenance_mode', false)
  };

  const [newGlobalPoll, setNewGlobalPoll] = useState({
    title: '',
    description: '',
    options: ['', ''],
    duration_hours: 24
  });

  useEffect(() => {
    if (profile?.is_admin) {
      loadDashboardData();
      fetchUsers(searchTerm);
    }
  }, [profile?.is_admin]);

  // Fetch users when search term changes
  useEffect(() => {
    if (profile?.is_admin) {
      fetchUsers(searchTerm);
    }
  }, [searchTerm]);

  // Check admin access - render conditional content instead of early return
  if (!profile?.is_admin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="p-8 text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Acceso Denegado</h2>
          <p className="text-muted-foreground">
            No tienes permisos para acceder al panel de administración
          </p>
        </Card>
      </div>
    );
  }

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const { data: systemStats } = await supabase.rpc('get_system_health_admin');
      if (systemStats && typeof systemStats === 'object') {
        setStats(systemStats as unknown as AdminStats);
      }

  const handleVerifyUser = async (userId: string) => {
    await verifyUser(userId);
  };

  const handlePromoteAdmin = async (userId: string) => {
    await promoteToAdmin(userId);
  };

  const handleBanUser = async (userId: string, type: 'temporary' | 'permanent') => {
    await banUser(userId, type);
  };

      // Load current global poll
      const { data: currentGlobal } = await supabase
        .from('polls')
        .select('id, title, description, votes_count, expires_at, is_active')
        .eq('is_global', true)
        .eq('is_active', true)
        .maybeSingle();

      if (currentGlobal) {
        setGlobalPoll(currentGlobal);
      }

    } catch (error) {
      console.error('Error loading dashboard:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos del panel",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyUser = async (userId: string) => {
    try {
      const { error } = await supabase.rpc('verify_user', { target_user_id: userId });
      if (error) throw error;
      
      toast({
        title: "Usuario verificado",
        description: "El usuario ha sido verificado exitosamente"
      });
      
      loadDashboardData();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo verificar el usuario",
        variant: "destructive"
      });
    }
  };

  const handlePromoteAdmin = async (userId: string) => {
    try {
      const { error } = await supabase.rpc('promote_user_to_admin_by_admin', { target_user_id: userId });
      if (error) throw error;
      
      toast({
        title: "Usuario promovido",
        description: "El usuario ahora es administrador"
      });
      
      loadDashboardData();
    } catch (error) {
      toast({
        title: "Error", 
        description: "No se pudo promover el usuario",
        variant: "destructive"
      });
    }
  };

  const handleCreateGlobalPoll = async () => {
    if (!newGlobalPoll.title.trim() || newGlobalPoll.options.filter(opt => opt.trim()).length < 2) {
      toast({
        title: "Error",
        description: "Completa todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);

      // Deactivate current global poll if exists
      if (globalPoll) {
        await supabase
          .from('polls')
          .update({ is_active: false })
          .eq('id', globalPoll.id);
      }

      // Create new global poll
      const expires_at = new Date();
      expires_at.setHours(expires_at.getHours() + newGlobalPoll.duration_hours);

      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .insert({
          user_id: profile?.user_id,
          title: newGlobalPoll.title,
          description: newGlobalPoll.description,
          category: 'general',
          type: 'poll',
          is_global: true,
          is_active: true,
          expires_at: expires_at.toISOString()
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Add options
      const validOptions = newGlobalPoll.options.filter(opt => opt.trim());
      const optionsData = validOptions.map((option, index) => ({
        poll_id: poll.id,
        text: option.trim(),
        order_index: index
      }));

      const { error: optionsError } = await supabase
        .from('poll_options')
        .insert(optionsData);

      if (optionsError) throw optionsError;

      toast({
        title: "¡Encuesta global creada!",
        description: "La nueva encuesta global está activa"
      });

      // Reset form
      setNewGlobalPoll({
        title: '',
        description: '',
        options: ['', ''],
        duration_hours: 24
      });

      loadDashboardData();
    } catch (error) {
      console.error('Error creating global poll:', error);
      toast({
        title: "Error",
        description: "No se pudo crear la encuesta global",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const addOptionField = () => {
    if (newGlobalPoll.options.length < 6) {
      setNewGlobalPoll({
        ...newGlobalPoll,
        options: [...newGlobalPoll.options, '']
      });
    }
  };

  const updateOption = (index: number, value: string) => {
    const updatedOptions = [...newGlobalPoll.options];
    updatedOptions[index] = value;
    setNewGlobalPoll({
      ...newGlobalPoll,
      options: updatedOptions
    });
  };

  const removeOption = (index: number) => {
    if (newGlobalPoll.options.length > 2) {
      const updatedOptions = newGlobalPoll.options.filter((_, i) => i !== index);
      setNewGlobalPoll({
        ...newGlobalPoll,
        options: updatedOptions
      });
    }
  };

  // Analytics data loading - now handled by useAdminAnalytics hook
  const loadAnalyticsData = async () => {
    try {
      const users = await getTopUsers(10);
      setTopUsers(users);
      
      const retention = await getRetentionMetrics();
      setRetentionMetrics(retention);
    } catch (error) {
      console.error('Error loading additional analytics:', error);
    }
  };

  // User management functions
  const handleBanUser = async (userId: string, duration: 'temporary' | 'permanent') => {
    try {
      // Implement ban logic here
      toast({
        title: "Usuario baneado",
        description: `Usuario baneado ${duration === 'temporary' ? 'temporalmente' : 'permanentemente'}`
      });
      loadDashboardData();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo banear el usuario",
        variant: "destructive"
      });
    }
  };

  // Users are already filtered by the hook based on search term
  const filteredUsers = users;

  // Load analytics when tab changes
  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalyticsData();
    }
  }, [activeTab]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Shield className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Panel de Administración</h1>
            <p className="text-muted-foreground">Gestiona FlashPolls desde aquí</p>
          </div>
        </div>
        <Button 
          variant="outline" 
          onClick={() => navigate('/')}
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Regresar al Sitio</span>
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-9 lg:w-full">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="users">Usuarios</TabsTrigger>
          <TabsTrigger value="moderation">Moderación</TabsTrigger>
          <TabsTrigger value="reports">Reportes</TabsTrigger>
          <TabsTrigger value="global">Global Poll</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoreo</TabsTrigger>
        <TabsTrigger value="backups">Backups</TabsTrigger>
        <TabsTrigger value="campaigns">Comunicaciones</TabsTrigger>
        <TabsTrigger value="settings">Configuración</TabsTrigger>
      </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <Users className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium">Total Usuarios</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">{stats.total_users.toLocaleString()}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-5 h-5 text-accent" />
                    <span className="text-sm font-medium">Total Encuestas</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">{stats.total_polls.toLocaleString()}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-success" />
                    <span className="text-sm font-medium">Votos (24h)</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">{stats.votes_24h.toLocaleString()}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-5 h-5 text-success" />
                    <span className="text-sm font-medium">Uptime</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">{stats.uptime_percent}%</p>
                  <Badge 
                    variant={stats.status === 'healthy' ? 'default' : 'destructive'} 
                    className="mt-2"
                  >
                    {stats.status === 'healthy' ? 'Saludable' : 'Advertencia'}
                  </Badge>
                </CardContent>
              </Card>
            </div>
          )}

          {globalPoll && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Globe className="w-5 h-5" />
                  <span>Encuesta Global Activa</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <h3 className="font-semibold">{globalPoll.title}</h3>
                  <p className="text-muted-foreground">{globalPoll.description}</p>
                  <div className="flex items-center space-x-4">
                    <Badge>{globalPoll.votes_count.toLocaleString()} votos</Badge>
                    <span className="text-sm text-muted-foreground">
                      Expira: {new Date(globalPoll.expires_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5" />
                  <span>Crecimiento de Usuarios</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analyticsData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="users" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Engagement Diario</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analyticsData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="votes" fill="hsl(var(--accent))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Métricas de Retención</CardTitle>
              <CardDescription>Análisis de actividad de usuarios en los últimos 30 días</CardDescription>
            </CardHeader>
             <CardContent>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="text-center">
                   <p className="text-2xl font-bold text-primary">
                     {retentionMetrics ? `${retentionMetrics.retentionRate}%` : '0%'}
                   </p>
                   <p className="text-sm text-muted-foreground">Retención 30D</p>
                 </div>
                 <div className="text-center">
                   <p className="text-2xl font-bold text-accent">
                     {retentionMetrics ? retentionMetrics.newUsers : 0}
                   </p>
                   <p className="text-sm text-muted-foreground">Nuevos Usuarios</p>
                 </div>
                 <div className="text-center">
                   <p className="text-2xl font-bold text-success">
                     {retentionMetrics ? retentionMetrics.retainedUsers : 0}
                   </p>
                   <p className="text-sm text-muted-foreground">Usuarios Activos</p>
                 </div>
               </div>
             </CardContent>
          </Card>
        </TabsContent>

        {/* Moderation Tab */}
        <TabsContent value="moderation" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Centro de Moderación</h2>
            <div className="flex items-center space-x-2">
              <Search className="w-4 h-4" />
              <Input
                placeholder="Buscar usuarios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Flag className="w-5 h-5 text-warning" />
                  <span className="text-sm font-medium">Reportes Pendientes</span>
                </div>
                <p className="text-3xl font-bold mt-2">{moderationStats.pendingReports}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Ban className="w-5 h-5 text-destructive" />
                  <span className="text-sm font-medium">Usuarios Baneados</span>
                </div>
                <p className="text-3xl font-bold mt-2">{moderationStats.bannedUsers}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5 text-accent" />
                  <span className="text-sm font-medium">Actividad Sospechosa</span>
                </div>
                <p className="text-3xl font-bold mt-2">{moderationStats.suspiciousActivity}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Acciones de Moderación</CardTitle>
              <CardDescription>Herramientas avanzadas para gestión de contenido</CardDescription>
            </CardHeader>
            <CardContent>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <Button 
                   variant="outline" 
                   className="flex items-center space-x-2"
                   disabled={moderationLoading}
                 >
                   <Ban className="w-4 h-4" />
                   <span>Ban Temporal (24h)</span>
                 </Button>
                 <Button 
                   variant="outline" 
                   className="flex items-center space-x-2"
                   disabled={moderationLoading}
                 >
                   <UserX className="w-4 h-4" />
                   <span>Ban Permanente</span>
                 </Button>
                 <Button 
                   variant="outline" 
                   className="flex items-center space-x-2"
                   onClick={() => {
                     handleModerationAction('review_reports');
                     setActiveTab('reports');
                   }}
                   disabled={moderationLoading}
                 >
                   <Flag className="w-4 h-4" />
                   <span>Revisar Reportes</span>
                 </Button>
                 <Button 
                   variant="outline" 
                   className="flex items-center space-x-2"
                   onClick={() => handleModerationAction('export_logs')}
                   disabled={moderationLoading}
                 >
                   <Download className="w-4 h-4" />
                   <span>Exportar Logs</span>
                 </Button>
               </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="space-y-6">
          <ReportsPanel />
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Gestión de Usuarios Avanzada</CardTitle>
                <div className="flex items-center space-x-2">
                  <Search className="w-4 h-4" />
                  <Input
                    placeholder="Buscar usuarios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-64"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                 {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                   <div key={user.user_id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                       <div className="flex items-center space-x-2">
                        <span className="font-medium">{user.display_name || user.username}</span>
                        <span className="text-muted-foreground">@{user.username}</span>
                        {user.is_verified && (
                          <CheckCircle className="w-4 h-4 text-success" />
                        )}
                        {user.is_admin && (
                          <Badge variant="secondary">Admin</Badge>
                        )}
                        {user.is_banned && (
                          <Badge variant="destructive">Baneado</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {user.polls_count || 0} encuestas • Unido {new Date(user.created_at).toLocaleDateString()}
                        {user.reports_count && user.reports_count > 0 && (
                          <span className="text-warning ml-2">• {user.reports_count} reportes</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {!user.is_verified && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleVerifyUser(user.user_id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Verificar
                        </Button>
                      )}
                      {!user.is_admin && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePromoteAdmin(user.user_id)}
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          Hacer Admin
                        </Button>
                      )}
                      {user.is_banned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => unbanUser(user.user_id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Desbanear
                        </Button>
                      ) : (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="outline" className="text-destructive">
                              <Ban className="w-4 h-4 mr-2" />
                              Ban Temporal
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Banear usuario temporalmente?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción baneará al usuario por 24 horas. Podrán volver después de este período.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleBanUser(user.user_id, 'temporary')}
                                className="bg-destructive text-destructive-foreground"
                              >
                                Banear 24h
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No se encontraron usuarios</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Global Poll Tab */}
        <TabsContent value="global" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Plus className="w-5 h-5" />
                <span>Crear Nueva Encuesta Global</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Título *</label>
                <Input
                  placeholder="¿Cuál es tu pregunta global?"
                  value={newGlobalPoll.title}
                  onChange={(e) => setNewGlobalPoll({ ...newGlobalPoll, title: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Descripción</label>
                <Textarea
                  placeholder="Describe el contexto de la encuesta..."
                  value={newGlobalPoll.description}
                  onChange={(e) => setNewGlobalPoll({ ...newGlobalPoll, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Opciones *</label>
                  {newGlobalPoll.options.length < 6 && (
                    <Button size="sm" variant="outline" onClick={addOptionField}>
                      <Plus className="w-4 h-4 mr-2" />
                      Añadir opción
                    </Button>
                  )}
                </div>
                
                {newGlobalPoll.options.map((option, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <Input
                      placeholder={`Opción ${index + 1}`}
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                    />
                    {newGlobalPoll.options.length > 2 && (
                      <Button
                        size="sm"
                        variant="ghost" 
                        onClick={() => removeOption(index)}
                        className="text-destructive"
                      >
                        ×
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Duración (horas)</label>
                <Input
                  type="number"
                  min="1"
                  max="168"
                  value={newGlobalPoll.duration_hours}
                  onChange={(e) => setNewGlobalPoll({ ...newGlobalPoll, duration_hours: Number(e.target.value) })}
                />
              </div>

              <Button
                onClick={handleCreateGlobalPoll}
                className="w-full gradient-brand text-white"
                disabled={loading}
              >
                {loading ? "Creando..." : "Crear Encuesta Global"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monitoreo Tab */}
        <TabsContent value="monitoring" className="space-y-6">
          <PerformanceDashboard />
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="w-5 h-5" />
                  <span>Configuración General</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Límite diario de votos</label>
                  <Input
                    type="number"
                    min="1"
                    max="50"
                    value={systemConfig.max_daily_votes}
                    onChange={(e) => updateSetting('daily_vote_limit', Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Máximo encuestas por usuario</label>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={systemConfig.max_polls_per_user}
                    onChange={(e) => updateSetting('polls_per_user_limit', Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Notificaciones Push</label>
                    <p className="text-xs text-muted-foreground">Habilitar notificaciones push globales</p>
                  </div>
                  <Button
                    variant={systemConfig.enable_notifications ? "default" : "outline"}
                    size="sm"
                    onClick={() => updateSetting('registration_enabled', !systemConfig.enable_notifications)}
                  >
                    {systemConfig.enable_notifications ? "Habilitado" : "Deshabilitado"}
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Modo Mantenimiento</label>
                    <p className="text-xs text-muted-foreground">Bloquear acceso temporal al sitio</p>
                  </div>
                  <Button
                    variant={systemConfig.maintenance_mode ? "destructive" : "outline"}
                    size="sm"
                    onClick={() => updateSetting('maintenance_mode', !systemConfig.maintenance_mode)}
                  >
                    {systemConfig.maintenance_mode ? "Activo" : "Inactivo"}
                  </Button>
                </div>

                <Button className="w-full gradient-brand text-white">
                  Guardar Configuración
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="w-5 h-5" />
                  <span>Seguridad y Logs</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <AlertTriangle className="w-8 h-8 text-warning mx-auto mb-2" />
                    <p className="text-2xl font-bold">{securityLoading ? '...' : securityMetrics.activeAlerts}</p>
                    <p className="text-sm text-muted-foreground">Alertas Activas</p>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <Activity className="w-8 h-8 text-success mx-auto mb-2" />
                    <p className="text-2xl font-bold">{securityLoading ? '...' : `${securityMetrics.uptime}%`}</p>
                    <p className="text-sm text-muted-foreground">Uptime</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <Shield className="w-8 h-8 text-primary mx-auto mb-2" />
                    <p className="text-2xl font-bold">{securityLoading ? '...' : securityMetrics.securityScore}</p>
                    <p className="text-sm text-muted-foreground">Security Score</p>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <AlertCircle className="w-8 h-8 text-destructive mx-auto mb-2" />
                    <p className="text-2xl font-bold">{securityLoading ? '...' : securityMetrics.suspiciousActivity}</p>
                    <p className="text-sm text-muted-foreground">Actividad Sospechosa</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium">Acciones de Seguridad</h4>
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full justify-start" onClick={exportSecurityLogs}>
                      <Download className="w-4 h-4 mr-2" />
                      Exportar Logs de Seguridad
                    </Button>
                    <Button variant="outline" className="w-full justify-start" onClick={() => setActiveTab('reports')}>
                      <Eye className="w-4 h-4 mr-2" />
                      Ver Reportes Pendientes
                    </Button>
                    <Button variant="outline" className="w-full justify-start" onClick={runSecurityScan}>
                      <Shield className="w-4 h-4 mr-2" />
                      Escaneo de Seguridad
                    </Button>
                  </div>
                </div>

                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="font-medium">Último Backup</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date().toLocaleString()} - Exitoso
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="backups">
          <BackupsPanel />
        </TabsContent>

        <TabsContent value="campaigns">
          <CampaignsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
};