import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { FollowButton } from '@/components/ui/follow-button';
import { CheckCircle, Shield, Crown } from 'lucide-react';

interface User {
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
  is_admin?: boolean; // Optional - no longer exposed in public_profiles for security
}

interface UserCardProps {
  user: User;
  onClick: () => void;
}

export function UserCard({ user, onClick }: UserCardProps) {
  // Note: We can't use useProVerification here because we don't have the user's subscription data
  // Instead, we'll rely on the database sync to keep is_verified accurate for Pro users
  // is_admin is no longer exposed in public searches for security reasons
  const isProUser = user.is_verified && !user.is_admin; // Pro users are verified but not admins
  const verificationText = isProUser ? 'Pro' : user.is_verified ? 'Verificado' : '';
  const verificationIcon = isProUser ? Crown : CheckCircle;
  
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
                React.createElement(verificationIcon, { 
                  className: `w-4 h-4 ${isProUser ? 'text-primary' : 'text-blue-500'}` 
                })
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
                <Badge variant={isProUser ? "default" : "secondary"} className="text-xs">
                  {verificationText}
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