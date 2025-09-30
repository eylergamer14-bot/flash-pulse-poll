import { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { haptics } from '@/utils/haptics';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Zap, 
  Clock, 
  TrendingUp, 
  Crown 
} from 'lucide-react';
import { PollContent } from '@/types/feedTypes';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { CommentsModal } from '@/components/comments/CommentsModal';
import { ShareModal } from '@/components/share/ShareModal';
import { useAuth } from '@/contexts/AuthContext';

interface VersusCardProps {
  poll: PollContent;
  onVote: (optionId: string) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  showResults?: boolean;
}

export function VersusCard({ 
  poll, 
  onVote, 
  onLike, 
  onComment, 
  onShare,
  showResults = false 
}: VersusCardProps) {
  const { user } = useAuth();
  const [selectedOption, setSelectedOption] = useState<string | null>(
    poll.user_vote?.option_id || null
  );
  
  const hasVoted = selectedOption !== null || poll.user_vote !== null;
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes_count, 0);
  
  const handleVote = (optionId: string) => {
    if (hasVoted) return;
    setSelectedOption(optionId);
    onVote(optionId);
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

  // For versus, we assume exactly 2 options
  const [option1, option2] = poll.options;
  const option1Percentage = getVotePercentage(option1.votes_count);
  const option2Percentage = getVotePercentage(option2.votes_count);

  return (
    <Card className="glass-card hover:shadow-lg transition-all duration-300 overflow-hidden">
      {/* Versus Header with Gradient */}
      <div className="versus-gradient p-4 text-white">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <Zap className="w-5 h-5" />
            <span className="font-bold text-sm">VERSUS</span>
            {poll.trending_score >= 2 && (
              <Badge className="bg-white/20 text-white border-white/30">
                <TrendingUp className="w-3 h-3 mr-1" />
                Trending
              </Badge>
            )}
          </div>
          <div className="text-xs opacity-90">
            {totalVotes} votos
          </div>
        </div>
        
        <h3 className="text-lg font-bold leading-tight">{poll.title}</h3>
        {poll.description && (
          <p className="text-sm opacity-90 mt-1">{poll.description}</p>
        )}
      </div>

      <CardContent className="p-0">
        {/* Guest restriction message */}
        {!user && !poll.is_global && (
          <div className="text-sm text-muted-foreground text-center py-3 bg-muted/50">
            🔒 Regístrate para votar en esta encuesta
          </div>
        )}

        {/* Versus Battle */}
        <div className="grid grid-cols-2 min-h-[160px]">
          {/* Option 1 */}
          <div
            className={`relative transition-all duration-300 overflow-hidden ${
              (!hasVoted && !showResults && (user || poll.is_global))
                ? 'cursor-pointer hover:shadow-md' 
                : 'cursor-not-allowed'
            } ${
              selectedOption === option1.id 
                ? 'border-r-2 border-primary' 
                : 'border-r border-border'
            }`}
            onClick={() => {
              if (!hasVoted && !showResults && (user || poll.is_global)) {
                haptics.vote();
                handleVote(option1.id);
              }
            }}
          >
            {/* Background Image */}
            {option1.image_url && (
              <div 
                className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${option1.image_url})` }}
              />
            )}
            
            {/* Overlay for readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-black/40" />
            
            {/* Vote Progress */}
            {(hasVoted || showResults) && (
              <div
                className="absolute inset-0 bg-gradient-to-r from-primary/40 to-transparent transition-all duration-500 z-10"
                style={{ width: `${option1Percentage}%` }}
              />
            )}
            
            {/* Content */}
            <div className="relative z-20 h-full flex flex-col justify-center p-4">
              <div className="text-center">
                <div className="text-lg font-bold mb-2 text-white drop-shadow-lg">{option1.text}</div>
                {(hasVoted || showResults) && (
                  <div className="space-y-1">
                    <div className="text-2xl font-bold text-white drop-shadow-lg">
                      {option1Percentage}%
                    </div>
                    <div className="text-xs text-white/80">
                      {option1.votes_count} votos
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Option 2 */}
          <div
            className={`relative transition-all duration-300 overflow-hidden ${
              (!hasVoted && !showResults && (user || poll.is_global))
                ? 'cursor-pointer hover:shadow-md' 
                : 'cursor-not-allowed'
            } ${
              selectedOption === option2.id 
                ? 'border-l-2 border-accent' 
                : ''
            }`}
            onClick={() => {
              if (!hasVoted && !showResults && (user || poll.is_global)) {
                haptics.vote();
                handleVote(option2.id);
              }
            }}
          >
            {/* Background Image */}
            {option2.image_url && (
              <div 
                className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${option2.image_url})` }}
              />
            )}
            
            {/* Overlay for readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-black/40" />
            
            {/* Vote Progress */}
            {(hasVoted || showResults) && (
              <div
                className="absolute inset-0 bg-gradient-to-l from-accent/40 to-transparent transition-all duration-500 z-10"
                style={{ width: `${option2Percentage}%` }}
              />
            )}
            
            {/* Content */}
            <div className="relative z-20 h-full flex flex-col justify-center p-4">
              <div className="text-center">
                <div className="text-lg font-bold mb-2 text-white drop-shadow-lg">{option2.text}</div>
                {(hasVoted || showResults) && (
                  <div className="space-y-1">
                    <div className="text-2xl font-bold text-white drop-shadow-lg">
                      {option2Percentage}%
                    </div>
                    <div className="text-xs text-white/80">
                      {option2.votes_count} votos
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* VS Divider */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
          <div className="bg-background border-2 border-border rounded-full w-12 h-12 flex items-center justify-center shadow-lg">
            <span className="font-bold text-sm text-muted-foreground">VS</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <Avatar className="w-8 h-8">
                <AvatarImage src={poll.user?.avatar_url} />
                <AvatarFallback className="text-xs">
                  {poll.user?.username?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center space-x-1">
                  <span className="font-medium text-sm">
                    {poll.user?.username || 'Usuario'}
                  </span>
                  {poll.user?.is_verified && (
                    poll.user?.is_admin ? (
                      <div className="w-3 h-3 rounded-full bg-blue-500 flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    ) : (
                      <div className="w-3 h-3 rounded-full bg-primary flex items-center justify-center">
                        <Crown className="w-2 h-2 text-white" />
                      </div>
                    )
                  )}
                </div>
                <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  <span>{formatTimeAgo(poll.created_at)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  haptics.like();
                  onLike();
                }}
                className={`${
                  poll.user_like 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-muted-foreground hover:text-red-500'
                }`}
              >
                <Heart className={`w-4 h-4 mr-1 ${poll.user_like ? 'fill-current' : ''}`} />
                {poll.likes_count > 0 && <span>{poll.likes_count}</span>}
              </Button>
              
              <CommentsModal 
                pollId={poll.id}
                commentsCount={poll.comments_count}
                onCommentAdded={onComment}
              />
            </div>
            
            <ShareModal 
              pollId={poll.id}
              title={poll.title}
              description={poll.description}
            >
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <Share2 className="w-4 h-4" />
              </Button>
            </ShareModal>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}