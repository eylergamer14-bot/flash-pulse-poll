import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Ban, CheckCircle, Shield, UserX, Info } from 'lucide-react';

interface AdminUser {
  id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_banned?: boolean;
  is_verified?: boolean;
  is_admin?: boolean;
  reports_count?: number;
}

interface UserSearchResultsProps {
  users: AdminUser[];
  loading: boolean;
  onBanUser: (user: AdminUser, type: 'temporary' | 'permanent') => void;
  onUnbanUser: (userId: string) => void;
}

export const UserSearchResults = ({ users, loading, onBanUser, onUnbanUser }: UserSearchResultsProps) => {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="ml-2 text-sm text-muted-foreground">Buscando usuarios...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (users.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              No se encontraron usuarios con ese término de búsqueda.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resultados de Búsqueda</CardTitle>
        <CardDescription>{users.length} usuario(s) encontrado(s)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Reportes</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar_url} />
                        <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{user.username}</p>
                        {user.display_name && (
                          <p className="text-sm text-muted-foreground">{user.display_name}</p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {user.is_banned && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <Ban className="w-3 h-3" />
                          Baneado
                        </Badge>
                      )}
                      {user.is_verified && (
                        <Badge variant="default" className="flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Verificado
                        </Badge>
                      )}
                      {user.is_admin && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Admin
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.reports_count ? (
                      <Badge variant="outline" className="text-warning">
                        {user.reports_count} reporte(s)
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">Sin reportes</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {user.is_banned ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onUnbanUser(user.id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Desbanear
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onBanUser(user, 'temporary')}
                          >
                            <Ban className="w-4 h-4 mr-1" />
                            Ban 24h
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => onBanUser(user, 'permanent')}
                          >
                            <UserX className="w-4 h-4 mr-1" />
                            Ban Permanente
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
