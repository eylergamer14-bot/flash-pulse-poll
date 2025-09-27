import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Users, UserCheck, UserPlus } from 'lucide-react';
import { useFollows } from '@/hooks/useFollows';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FollowButton } from '@/components/ui/follow-button';

interface FollowersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  username: string;
  initialTab?: 'followers' | 'following';
}

interface ProfileData {
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
}

interface FollowData {
  id: string;
  created_at: string;
  follower?: ProfileData | null;
  following?: ProfileData | null;
}

type TabValue = 'followers' | 'following';

export function FollowersModal({ 
  open, 
  onOpenChange, 
  userId, 
  username,
  initialTab = 'followers' 
}: FollowersModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { getFollowers, getFollowing } = useFollows();
  
  const [activeTab, setActiveTab] = useState<TabValue>(initialTab);
  const [followers, setFollowers] = useState<FollowData[]>([]);
  const [following, setFollowing] = useState<FollowData[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = async (tab: TabValue) => {
    setLoading(true);
    try {
      const data = tab === 'followers' 
        ? await getFollowers(userId) 
        : await getFollowing(userId);
      
      if (tab === 'followers') {
        setFollowers(data as FollowData[]);
      } else {
        setFollowing(data as FollowData[]);
      }
    } catch (error) {
      console.error(`Error loading ${tab}:`, error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadData(activeTab);
    }
  }, [open, activeTab, userId]);

  const UserListItem = ({ userData, type }: { userData: FollowData, type: 'follower' | 'following' }) => {
    const userInfo = type === 'follower' ? userData.follower : userData.following;
    
    if (!userInfo) return null;
    
    const handleUserClick = () => {
      onOpenChange(false);
      navigate(`/profile/${userInfo.username}`);
    };

    return (
      <div className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg transition-colors">
        <div 
          className="flex items-center gap-3 cursor-pointer flex-1"
          onClick={handleUserClick}
        >
          <Avatar className="h-10 w-10">
            <AvatarImage src={userInfo.avatar_url} />
            <AvatarFallback>
              {userInfo.display_name?.[0] || userInfo.username?.[0] || '?'}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-sm truncate">
                {userInfo.display_name || userInfo.username}
              </h4>
              {userInfo.is_verified && (
                <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                  ✓
                </Badge>
              )}
            </div>
            {userInfo.display_name && (
              <p className="text-xs text-muted-foreground truncate">
                @{userInfo.username}
              </p>
            )}
          </div>
        </div>
        
        {/* Follow button for non-own profiles */}
        {user && userInfo.user_id !== user.id && (
          <div onClick={(e) => e.stopPropagation()}>
            <FollowButton 
              userId={userInfo.user_id}
              size="sm"
              variant="outline"
              className="ml-2 shrink-0"
              showText={false}
            />
          </div>
        )}
      </div>
    );
  };

  const LoadingSkeleton = () => (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby="followers-modal-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            @{username}
          </DialogTitle>
        </DialogHeader>
        <div id="followers-modal-description" className="sr-only">
          Modal para ver seguidores y usuarios seguidos por @{username}
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabValue)} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="followers" className="text-sm">
              Seguidores ({followers.length})
            </TabsTrigger>
            <TabsTrigger value="following" className="text-sm">
              Siguiendo ({following.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="followers" className="mt-4">
            <ScrollArea className="h-[400px] pr-4">
              {loading ? (
                <LoadingSkeleton />
              ) : followers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No tiene seguidores aún</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {followers.map((follower) => (
                    <UserListItem 
                      key={follower.id} 
                      userData={follower} 
                      type="follower" 
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="following" className="mt-4">
            <ScrollArea className="h-[400px] pr-4">
              {loading ? (
                <LoadingSkeleton />
              ) : following.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <UserCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No sigue a nadie aún</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {following.map((follow) => (
                    <UserListItem 
                      key={follow.id} 
                      userData={follow} 
                      type="following" 
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}