import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserEditModal } from './UserEditModal';
import { BulkActionsModal } from './BulkActionsModal';
import { useAdvancedAdminUsers, AdminUser } from '@/hooks/useAdvancedAdminUsers';
import { 
  Search, 
  Filter, 
  Download, 
  Users, 
  Shield, 
  ShieldCheck, 
  Ban, 
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { format } from 'date-fns';

export function AdvancedUsersPanel() {
  const {
    users,
    loading,
    totalCount,
    currentPage,
    totalPages,
    filters,
    sort,
    setFilters,
    setSort,
    setCurrentPage,
    updateUserRole,
    updateUserProfile,
    banUserAdvanced,
    unbanUser,
    verifyUser,
    exportUsers
  } = useAdvancedAdminUsers();

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const handleSelectUser = (userId: string, checked: boolean) => {
    setSelectedUsers(prev => 
      checked 
        ? [...prev, userId]
        : prev.filter(id => id !== userId)
    );
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedUsers(checked ? users.map(u => u.user_id) : []);
  };

  const getStatusBadge = (user: AdminUser) => {
    if (user.is_banned) {
      return <Badge variant="destructive" className="gap-1"><Ban className="w-3 h-3" />Baneado</Badge>;
    }
    if (user.account_status === 'suspended') {
      return <Badge variant="secondary" className="gap-1"><Shield className="w-3 h-3" />Suspendido</Badge>;
    }
    return <Badge variant="default" className="gap-1"><ShieldCheck className="w-3 h-3" />Activo</Badge>;
  };

  const getRoleBadge = (user: AdminUser) => {
    if (user.is_admin) {
      return <Badge variant="destructive">Admin</Badge>;
    }
    if (user.roles?.includes('moderator')) {
      return <Badge variant="secondary">Moderador</Badge>;
    }
    return <Badge variant="outline">Usuario</Badge>;
  };

  const handleSort = (field: keyof AdminUser) => {
    setSort(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6" />
            Gestión de Usuarios
          </h2>
          <p className="text-muted-foreground">
            {totalCount} usuarios registrados
          </p>
        </div>
        <div className="flex gap-2">
          {selectedUsers.length > 0 && (
            <Button
              variant="outline"
              onClick={() => setShowBulkModal(true)}
            >
              Acciones ({selectedUsers.length})
            </Button>
          )}
          <Button
            variant="outline"
            onClick={exportUsers}
            className="gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Buscar usuarios..."
            value={filters.searchTerm}
            onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
            className="pl-10"
          />
        </div>
        
        <Select
          value={filters.status}
          onValueChange={(value) => setFilters(prev => ({ ...prev, status: value as any }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="active">Activos</SelectItem>
            <SelectItem value="banned">Baneados</SelectItem>
            <SelectItem value="suspended">Suspendidos</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.role}
          onValueChange={(value) => setFilters(prev => ({ ...prev, role: value as any }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Rol" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los roles</SelectItem>
            <SelectItem value="admin">Administradores</SelectItem>
            <SelectItem value="moderator">Moderadores</SelectItem>
            <SelectItem value="user">Usuarios</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.verified}
          onValueChange={(value) => setFilters(prev => ({ ...prev, verified: value as any }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Verificación" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="verified">Verificados</SelectItem>
            <SelectItem value="unverified">No verificados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Users Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={selectedUsers.length === users.length && users.length > 0}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted"
                onClick={() => handleSort('username')}
              >
                Usuario {sort.field === 'username' && (sort.direction === 'asc' ? '↑' : '↓')}
              </TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted"
                onClick={() => handleSort('created_at')}
              >
                Registro {sort.field === 'created_at' && (sort.direction === 'asc' ? '↑' : '↓')}
              </TableHead>
              <TableHead>Actividad</TableHead>
              <TableHead>Reportes</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  Cargando usuarios...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  No se encontraron usuarios
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.user_id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedUsers.includes(user.user_id)}
                      onCheckedChange={(checked) => handleSelectUser(user.user_id, checked as boolean)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={user.avatar_url} />
                        <AvatarFallback>
                          {user.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {user.display_name || user.username}
                          {user.is_verified && (
                            <ShieldCheck className="w-4 h-4 text-primary" />
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          @{user.username}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(user)}</TableCell>
                  <TableCell>{getRoleBadge(user)}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(user.created_at), 'dd/MM/yyyy')}
                    </div>
                    {user.last_login_at && (
                      <div className="text-xs text-muted-foreground">
                        Último acceso: {format(new Date(user.last_login_at), 'dd/MM')}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm space-y-1">
                      <div>{user.polls_count} encuestas</div>
                      <div>{user.votes_count} votos</div>
                      <div className="text-xs text-muted-foreground">
                        {user.followers_count} seguidores
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.reports_count && user.reports_count > 0 ? (
                      <Badge variant="destructive">{user.reports_count}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedUser(user);
                        setShowEditModal(true);
                      }}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Mostrando {((currentPage - 1) * 20) + 1}-{Math.min(currentPage * 20, totalCount)} de {totalCount} usuarios
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
            >
              <ChevronsLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm px-3">
              Página {currentPage} de {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
            >
              <ChevronsRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showEditModal && selectedUser && (
        <UserEditModal
          user={selectedUser}
          open={showEditModal}
          onOpenChange={setShowEditModal}
          onUserUpdate={updateUserProfile}
          onRoleUpdate={updateUserRole}
          onVerify={verifyUser}
          onBan={banUserAdvanced}
          onUnban={unbanUser}
        />
      )}

      {showBulkModal && (
        <BulkActionsModal
          selectedUsers={selectedUsers}
          open={showBulkModal}
          onOpenChange={setShowBulkModal}
          onComplete={() => {
            setSelectedUsers([]);
            setShowBulkModal(false);
          }}
        />
      )}
    </div>
  );
}