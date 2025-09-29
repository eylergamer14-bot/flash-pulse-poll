import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AdminUser } from '@/hooks/useAdvancedAdminUsers';
import { 
  User, 
  Shield, 
  ShieldCheck, 
  Ban, 
  FileText, 
  Calendar,
  AlertTriangle,
  Save,
  UserCheck
} from 'lucide-react';
import { format } from 'date-fns';

interface UserEditModalProps {
  user: AdminUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserUpdate: (userId: string, updates: Partial<AdminUser>) => Promise<{ success: boolean }>;
  onRoleUpdate: (userId: string, role: 'admin' | 'moderator' | 'user') => Promise<{ success: boolean }>;
  onVerify: (userId: string) => Promise<{ success: boolean }>;
  onBan: (userId: string, duration: string, reason: string) => Promise<{ success: boolean }>;
  onUnban: (userId: string) => Promise<{ success: boolean }>;
}

export function UserEditModal({
  user,
  open,
  onOpenChange,
  onUserUpdate,
  onRoleUpdate,
  onVerify,
  onBan,
  onUnban
}: UserEditModalProps) {
  const [editedUser, setEditedUser] = useState({
    display_name: user.display_name || '',
    admin_notes: user.admin_notes || '',
    account_status: user.account_status
  });

  const [banForm, setBanForm] = useState({
    duration: '7',
    reason: ''
  });

  const [loading, setLoading] = useState(false);

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      await onUserUpdate(user.user_id, editedUser);
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (newRole: 'admin' | 'moderator' | 'user') => {
    setLoading(true);
    try {
      await onRoleUpdate(user.user_id, newRole);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    try {
      await onVerify(user.user_id);
    } finally {
      setLoading(false);
    }
  };

  const handleBan = async () => {
    if (!banForm.reason.trim()) return;
    
    setLoading(true);
    try {
      await onBan(user.user_id, banForm.duration, banForm.reason);
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  const handleUnban = async () => {
    setLoading(true);
    try {
      await onUnban(user.user_id);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = () => {
    if (user.is_banned) {
      return <Badge variant="destructive" className="gap-1"><Ban className="w-3 h-3" />Baneado</Badge>;
    }
    if (user.account_status === 'suspended') {
      return <Badge variant="secondary" className="gap-1"><Shield className="w-3 h-3" />Suspendido</Badge>;
    }
    return <Badge variant="default" className="gap-1"><ShieldCheck className="w-3 h-3" />Activo</Badge>;
  };

  const getRoleText = () => {
    if (user.is_admin) return 'Administrador';
    if (user.roles?.includes('moderator')) return 'Moderador';
    return 'Usuario';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" aria-describedby="user-edit-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={user.avatar_url} />
              <AvatarFallback>
                {user.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                {user.display_name || user.username}
                {user.is_verified && <ShieldCheck className="w-4 h-4 text-primary" />}
                {getStatusBadge()}
              </div>
              <div className="text-sm text-muted-foreground font-normal">
                @{user.username} • {getRoleText()}
              </div>
            </div>
          </DialogTitle>
          <DialogDescription id="user-edit-description">
            Gestionar información y permisos del usuario
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile" className="gap-2">
              <User className="w-4 h-4" />
              Perfil
            </TabsTrigger>
            <TabsTrigger value="activity" className="gap-2">
              <FileText className="w-4 h-4" />
              Actividad
            </TabsTrigger>
            <TabsTrigger value="moderation" className="gap-2">
              <Shield className="w-4 h-4" />
              Moderación
            </TabsTrigger>
            <TabsTrigger value="notes" className="gap-2">
              <AlertTriangle className="w-4 h-4" />
              Notas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="display_name">Nombre para mostrar</Label>
                  <Input
                    id="display_name"
                    value={editedUser.display_name}
                    onChange={(e) => setEditedUser(prev => ({ ...prev, display_name: e.target.value }))}
                    placeholder="Nombre para mostrar"
                  />
                </div>

                <div>
                  <Label htmlFor="account_status">Estado de la cuenta</Label>
                  <Select
                    value={editedUser.account_status}
                    onValueChange={(value) => setEditedUser(prev => ({ ...prev, account_status: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Activo</SelectItem>
                      <SelectItem value="suspended">Suspendido</SelectItem>
                      <SelectItem value="inactive">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveProfile}
                    disabled={loading}
                    className="gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Guardar cambios
                  </Button>
                  {!user.is_verified && (
                    <Button
                      variant="outline"
                      onClick={handleVerify}
                      disabled={loading}
                      className="gap-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      Verificar usuario
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <Label className="text-muted-foreground">ID de usuario</Label>
                    <div className="font-mono text-xs">{user.user_id}</div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Fecha de registro</Label>
                    <div>{format(new Date(user.created_at), 'dd/MM/yyyy HH:mm')}</div>
                  </div>
                  {user.last_login_at && (
                    <div>
                      <Label className="text-muted-foreground">Último acceso</Label>
                      <div>{format(new Date(user.last_login_at), 'dd/MM/yyyy HH:mm')}</div>
                    </div>
                  )}
                  <div>
                    <Label className="text-muted-foreground">Reportes recibidos</Label>
                    <div className="flex items-center gap-2">
                      {user.reports_count || 0}
                      {(user.reports_count || 0) > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {user.reports_count}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-muted-foreground">Gestión de roles</Label>
                  <div className="flex gap-2 mt-2">
                    {!user.is_admin && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRoleChange('admin')}
                        disabled={loading}
                      >
                        Hacer Admin
                      </Button>
                    )}
                    {!user.roles?.includes('moderator') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRoleChange('moderator')}
                        disabled={loading}
                      >
                        Hacer Moderador
                      </Button>
                    )}
                    {(user.is_admin || user.roles?.includes('moderator')) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRoleChange('user')}
                        disabled={loading}
                      >
                        Quitar permisos
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">{user.polls_count}</div>
                <div className="text-sm text-muted-foreground">Encuestas creadas</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">{user.votes_count}</div>
                <div className="text-sm text-muted-foreground">Votos emitidos</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">{user.followers_count}</div>
                <div className="text-sm text-muted-foreground">Seguidores</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">{user.following_count}</div>
                <div className="text-sm text-muted-foreground">Siguiendo</div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="moderation" className="space-y-6">
            {user.is_banned ? (
              <div className="space-y-4">
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <div className="flex items-center gap-2 text-destructive font-medium mb-2">
                    <Ban className="w-4 h-4" />
                    Usuario baneado
                  </div>
                  <div className="text-sm space-y-1">
                    <div><strong>Razón:</strong> {user.ban_reason}</div>
                    {user.ban_expires_at && (
                      <div><strong>Expira:</strong> {format(new Date(user.ban_expires_at), 'dd/MM/yyyy HH:mm')}</div>
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={handleUnban}
                  disabled={loading}
                  className="gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Desbanear usuario
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="ban_duration">Duración del ban</Label>
                  <Select
                    value={banForm.duration}
                    onValueChange={(value) => setBanForm(prev => ({ ...prev, duration: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 día</SelectItem>
                      <SelectItem value="3">3 días</SelectItem>
                      <SelectItem value="7">1 semana</SelectItem>
                      <SelectItem value="14">2 semanas</SelectItem>
                      <SelectItem value="30">1 mes</SelectItem>
                      <SelectItem value="permanent">Permanente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="ban_reason">Razón del ban</Label>
                  <Textarea
                    id="ban_reason"
                    value={banForm.reason}
                    onChange={(e) => setBanForm(prev => ({ ...prev, reason: e.target.value }))}
                    placeholder="Describe la razón del ban..."
                    rows={3}
                  />
                </div>

                <Button
                  variant="destructive"
                  onClick={handleBan}
                  disabled={loading || !banForm.reason.trim()}
                  className="gap-2"
                >
                  <Ban className="w-4 h-4" />
                  Banear usuario
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="notes" className="space-y-4">
            <div>
              <Label htmlFor="admin_notes">Notas administrativas</Label>
              <Textarea
                id="admin_notes"
                value={editedUser.admin_notes}
                onChange={(e) => setEditedUser(prev => ({ ...prev, admin_notes: e.target.value }))}
                placeholder="Notas internas para otros administradores..."
                rows={6}
                className="mt-2"
              />
            </div>
            <Button
              onClick={handleSaveProfile}
              disabled={loading}
              className="gap-2"
            >
              <Save className="w-4 h-4" />
              Guardar notas
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}