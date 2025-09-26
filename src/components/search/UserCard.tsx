import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { FollowButton } from '@/components/ui/follow-button';
import { CheckCircle, Shield } from 'lucide-react';

interface User {
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
  is_admin: boolean;
}

interface UserCardProps {
  user: User;
  onClick: () => void;
}

export function UserCard({ user, onClick }: UserCardProps) {
  return (
    <Card 
      className="cursor-pointer hover:bg-muted/50 transition-colors"
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="w-12 h-12" onClick={onClick}>
            <AvatarImage src={user.avatar_url || ''} alt={user.username} />
            <AvatarFallback>
              {user.display_name?.[0]?.toUpperCase() || user.username[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0" onClick={onClick}>
            <div className="flex items-center gap-2">
              <h3 className="font-medium truncate">
                {user.display_name || user.username}
              </h3>
              {user.is_verified && (
                <CheckCircle className="w-4 h-4 text-blue-500" />
              )}
              {user.is_admin && (
                <Shield className="w-4 h-4 text-orange-500" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
          </div>

          <div className="flex items-center gap-2">
            <FollowButton 
              userId={user.user_id}
              size="sm"
              className="shrink-0"
            />
            <div className="flex flex-col gap-1">
              {user.is_verified && (
                <Badge variant="secondary" className="text-xs">
                  Verificado
                </Badge>
              )}
              {user.is_admin && (
                <Badge variant="outline" className="text-xs">
                  Admin
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}