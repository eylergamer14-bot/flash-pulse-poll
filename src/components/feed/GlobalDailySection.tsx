import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { 
  Globe, 
  Clock, 
  Users, 
  Sparkles, 
  Heart, 
  MessageCircle, 
  Share2,
  MapPin
} from 'lucide-react';
import { PollContent } from '@/types/feedTypes';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useGeolocation } from '@/hooks/useGeolocation';
import { RayoBrand } from '@/components/rayo/RayoBrand';
import { PostVoteInsight } from '@/components/rayo/PostVoteInsight';
import { CommentsModal } from '@/components/comments/CommentsModal';
import { ShareModal } from '@/components/share/ShareModal';

interface GlobalDailySectionProps {
  poll: PollContent;
  onVote: (optionId: string, userLocation?: { latitude: number; longitude: number; country_code?: string; city?: string }) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onViewMap?: () => void;
}

export function GlobalDailySection({ 
  poll, 
  onVote, 
  onLike, 
  onComment, 
  onShare,
  onViewMap
}: GlobalDailySectionProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(
    poll.user_vote?.option_id || null
  );
  const [voteSuccessful, setVoteSuccessful] = useState<boolean>(
    poll.user_vote?.option_id ? true : false
  );
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  
  const { isGuest } = useAuth();
  const { requestLocation, getLocationInfo } = useGeolocation();
  
  const hasVoted = selectedOption !== null;
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes_count, 0);
  
  const handleVote = async (optionId: string) => {
    if (hasVoted) return;
    
    setSelectedOption(optionId);
    setVoteSuccessful(true);
    
    // Try to get user location for global polls
    setIsRequestingLocation(true);
    try {
      const coords = await requestLocation();
      if (coords) {
        const locationInfo = await getLocationInfo(coords.latitude, coords.longitude);
        onVote(optionId, {
          latitude: coords.latitude,
          longitude: coords.longitude,
          country_code: locationInfo?.countryCode || undefined,
          city: locationInfo?.city || undefined
        });
      } else {
        onVote(optionId);
      }
    } catch (error) {
      console.log('Location not available, voting without location:', error);
      onVote(optionId);
    } finally {
      setIsRequestingLocation(false);
    }
  };

  const getVotePercentage = (votes: number) => {
    return totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
  };

  const formatTimeAgo = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { 
      addSuffix: true, 
      locale: es 
    });
  };

  return (
    <section className="mb-6">
      <div className="flex items-center space-x-2 mb-4">
        <Globe className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-bold">Pregunta Global del Día</h2>
        <Badge className="gradient-brand text-white">
          <Sparkles className="w-3 h-3 mr-1" />
          Global
        </Badge>
      </div>

      <Card className="glass-card overflow-hidden">
        {/* Global Header with Gradient */}
        <div className="global-gradient p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span className="font-semibold">
                  {totalVotes.toLocaleString()} participantes
                </span>
              </div>
              <div className="flex items-center space-x-2 text-sm opacity-90">
                <Clock className="w-4 h-4" />
                <span>{formatTimeAgo(poll.created_at)}</span>
              </div>
            </div>
          </div>
          
          <h3 className="text-2xl font-bold leading-tight mb-2">
            {poll.title}
          </h3>
          {poll.description && (
            <p className="text-lg opacity-90 leading-relaxed">
              {poll.description}
            </p>
          )}
          
          {/* Rayo ⚡ Branding */}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm opacity-90">
              <span>Powered by</span>
              <RayoBrand variant="compact" size="sm" className="text-white" />
            </div>
          </div>
        </div>

        <CardContent className="p-6">
          {/* Guest Message */}
          {isGuest && !hasVoted && (
            <div className="mb-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
              <p className="text-sm text-primary font-medium">
                ✨ Como invitado, puedes participar en la pregunta global del día
              </p>
            </div>
          )}

          {/* Options */}
          <div className="space-y-4 mb-6">
            {poll.options.map((option) => {
              const percentage = getVotePercentage(option.votes_count);
              const isSelected = selectedOption === option.id;
              const showPercentage = hasVoted;

              return (
                <div
                  key={option.id}
                  className={`vote-option ${isSelected ? 'selected' : ''} ${
                    hasVoted ? 'results' : ''
                  } ${isRequestingLocation ? 'opacity-50 cursor-wait' : ''}`}
                  onClick={() => !hasVoted && !isRequestingLocation && handleVote(option.id)}
                >
                  {showPercentage && (
                    <div
                      className="vote-progress bg-gradient-to-r from-primary/30 to-transparent"
                      style={{ width: `${percentage}%` }}
                    />
                  )}
                  
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-semibold text-lg">{option.text}</span>
                    {showPercentage && (
                      <div className="flex items-center space-x-3">
                        <span className="text-xl font-bold text-primary">
                          {percentage}%
                        </span>
                        <span className="text-sm text-muted-foreground">
                          ({option.votes_count.toLocaleString()})
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={onLike}
                disabled={isGuest}
                className={cn(
                  "transition-colors",
                  poll.user_like 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-muted-foreground hover:text-red-500',
                  isGuest && 'opacity-50 cursor-not-allowed'
                )}
              >
                <Heart className={`w-5 h-5 mr-2 ${poll.user_like ? 'fill-current' : ''}`} />
                <span className="font-medium">{poll.likes_count}</span>
              </Button>
              
              <CommentsModal 
                pollId={poll.id}
                commentsCount={poll.comments_count}
                onCommentAdded={onComment}
              />

              {onViewMap && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onViewMap}
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  <MapPin className="w-5 h-5 mr-2" />
                  <span className="hidden sm:inline">Ver en Mapa</span>
                  <span className="sm:hidden">Mapa</span>
                </Button>
              )}
            </div>
            
            <ShareModal 
              pollId={poll.id}
              title={poll.title}
              description={poll.description}
            >
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                <Share2 className="w-5 h-5 mr-2" />
                <span className="hidden sm:inline">Compartir</span>
              </Button>
            </ShareModal>
          </div>
        </CardContent>

        {/* Post-Vote Insight from Rayo ⚡ */}
        {hasVoted && voteSuccessful && (
          <div className="px-6 pb-6">
            <PostVoteInsight 
              pollData={{
                id: poll.id,
                title: poll.title,
                results: poll.options.map(option => ({
                  option: option.text,
                  votes: option.votes_count || 0,
                  percentage: getVotePercentage(option.votes_count)
                }))
              }}
              userVote={poll.options.find(opt => opt.id === selectedOption)?.text || ''}
              demographics={{
                country: 'Colombia', // TODO: Get from user location
                age_group: '18-24' // TODO: Get from user profile
              }}
            />
          </div>
        )}
      </Card>
    </section>
  );
}