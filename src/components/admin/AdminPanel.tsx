import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Activity
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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
  username: string;
  display_name: string;
  is_verified: boolean;
  is_admin: boolean;
  polls_count: number;
  created_at: string;
}

interface GlobalPoll {
  id: string;
  title: string;
  description: string;
  votes_count: number;
  expires_at: string;
  is_active: boolean;
}

export const AdminPanel = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [globalPoll, setGlobalPoll] = useState<GlobalPoll | null>(null);

  const [newGlobalPoll, setNewGlobalPoll] = useState({
    title: '',
    description: '',
    options: ['', ''],
    duration_hours: 24
  });

  useEffect(() => {
    if (profile?.is_admin) {
      loadDashboardData();
    }
  }, [profile?.is_admin]);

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

      // Load users
      const { data: usersData } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, is_verified, is_admin, polls_count, created_at')
        .order('created_at', { ascending: false })
        .limit(20);

      if (usersData) {
        setUsers(usersData.map(user => ({
          id: user.user_id,
          username: user.username,
          display_name: user.display_name,
          is_verified: user.is_verified,
          is_admin: user.is_admin,
          polls_count: user.polls_count,
          created_at: user.created_at
        })));
      }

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

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Shield className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Panel de Administración</h1>
          <p className="text-muted-foreground">Gestiona FlashPolls desde aquí</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 lg:w-1/2">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="users">Usuarios</TabsTrigger>
          <TabsTrigger value="global">Global Poll</TabsTrigger>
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

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gestión de Usuarios</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{user.display_name}</span>
                        <span className="text-muted-foreground">@{user.username}</span>
                        {user.is_verified && (
                          <CheckCircle className="w-4 h-4 text-success" />
                        )}
                        {user.is_admin && (
                          <Badge variant="secondary">Admin</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {user.polls_count} encuestas • Unido {new Date(user.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {!user.is_verified && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleVerifyUser(user.id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Verificar
                        </Button>
                      )}
                      {!user.is_admin && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePromoteAdmin(user.id)}
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          Hacer Admin
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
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

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span>Configuración del Sistema</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Las configuraciones avanzadas del sistema estarán disponibles próximamente.
                </p>
                
                <div className="grid grid-cols-2 gap-4">
                  <Card className="p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Eye className="w-4 h-4 text-primary" />
                      <span className="font-medium">Monitoreo</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Sistema de monitoreo activo
                    </p>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Shield className="w-4 h-4 text-success" />
                      <span className="font-medium">Seguridad</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Todas las políticas RLS activas
                    </p>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};