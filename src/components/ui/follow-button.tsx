import { Button } from '@/components/ui/button';
import { Users } from 'lucide-react';
import { useFollows } from '@/hooks/useFollows';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface FollowButtonProps {
  userId: string;
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
  showText?: boolean;
}

export function FollowButton({ 
  userId, 
  size = 'sm',
  variant,
  className,
  showText = true
}: FollowButtonProps) {
  const { user } = useAuth();
  const { stats, loading, toggleFollow } = useFollows(userId);

  // Don't show follow button for own profile or if not authenticated
  if (!user || user.id === userId) {
    return null;
  }

  const buttonVariant = variant || (stats.isFollowing ? 'outline' : 'default');

  const handleClick = async () => {
    if (loading) return;
    await toggleFollow();
  };

  return (
    <Button
      variant={buttonVariant}
      size={size}
      onClick={handleClick}
      disabled={loading}
      className={cn("flex items-center gap-1.5", className)}
    >
      <Users className="h-3 w-3" />
      {showText && (
        <span>
          {loading ? 'Cargando...' : stats.isFollowing ? 'Siguiendo' : 'Seguir'}
        </span>
      )}
    </Button>
  );
}