import { useState } from 'react';
import { useModerationData } from '@/hooks/useModerationData';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Flag, Ban, AlertTriangle, Download } from 'lucide-react';
import { SuspiciousActivitiesTable } from './SuspiciousActivitiesTable';
import { UserSearchResults } from './UserSearchResults';
import { ModerationHistory } from './ModerationHistory';
import { BanUserDialog } from './BanUserDialog';

interface AdminUser {
  id: string;
  username: string;
  display_name?: string;
  is_banned?: boolean;
  is_verified?: boolean;
  is_admin?: boolean;
}

export const ModerationPanel = () => {
  const { stats, activities, loading: moderationLoading, handleModerationAction, fetchModerationStats } = useModerationData();
  const { users, loading: usersLoading, fetchUsers, banUser, unbanUser } = useAdminUsers();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [banType, setBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [activeTab, setActiveTab] = useState('activities');

  const handleSearch = async (term: string) => {
    setSearchTerm(term);
    if (term.length > 2) {
      await fetchUsers(term);
    }
  };

  const handleBanClick = (user: AdminUser, type: 'temporary' | 'permanent') => {
    setSelectedUser(user);
    setBanType(type);
    setBanDialogOpen(true);
  };

  const handleBanConfirm = async (userId: string, duration: 'temporary' | 'permanent', reason: string) => {
    await banUser(userId, duration, reason);
    setBanDialogOpen(false);
    setSelectedUser(null);
    await fetchModerationStats();
    if (searchTerm.length > 2) {
      await fetchUsers(searchTerm);
    }
  };

  const handleUnban = async (userId: string) => {
    await unbanUser(userId);
    await fetchModerationStats();
    if (searchTerm.length > 2) {
      await fetchUsers(searchTerm);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Centro de Moderación</h2>
        <div className="flex items-center space-x-2">
          <Search className="w-4 h-4" />
          <Input
            placeholder="Buscar usuarios..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-64"
          />
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Flag className="w-5 h-5 text-warning" />
              <span className="text-sm font-medium">Reportes Pendientes</span>
            </div>
            <p className="text-3xl font-bold mt-2">{stats.pendingReports}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Ban className="w-5 h-5 text-destructive" />
              <span className="text-sm font-medium">Usuarios Baneados</span>
            </div>
            <p className="text-3xl font-bold mt-2">{stats.bannedUsers}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-accent" />
              <span className="text-sm font-medium">Actividad Sospechosa</span>
            </div>
            <p className="text-3xl font-bold mt-2">{stats.suspiciousActivity}</p>
          </CardContent>
        </Card>
      </div>

      {/* Resultados de búsqueda */}
      {searchTerm.length > 2 && (
        <UserSearchResults
          users={users}
          loading={usersLoading}
          onBanUser={handleBanClick}
          onUnbanUser={handleUnban}
        />
      )}

      {/* Tabs con actividades e historial */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="activities">Actividades Sospechosas</TabsTrigger>
          <TabsTrigger value="history">Historial de Acciones</TabsTrigger>
        </TabsList>

        <TabsContent value="activities" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Eventos de Seguridad Recientes</CardTitle>
              <CardDescription>Últimas 24 horas - {activities.length} eventos detectados</CardDescription>
            </CardHeader>
            <CardContent>
              <SuspiciousActivitiesTable
                activities={activities}
                loading={moderationLoading}
                onRefresh={fetchModerationStats}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Acciones Rápidas</CardTitle>
              <CardDescription>Herramientas de moderación</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

        <TabsContent value="history">
          <ModerationHistory />
        </TabsContent>
      </Tabs>

      {/* Dialog para banear usuarios */}
      <BanUserDialog
        open={banDialogOpen}
        onOpenChange={setBanDialogOpen}
        user={selectedUser}
        banType={banType}
        onBan={handleBanConfirm}
      />
    </div>
  );
};
