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
  BarChart3, 
  Clock, 
  Crown 
} from 'lucide-react';
import { PollContent } from '@/types/feedTypes';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { CommentsModal } from '@/components/comments/CommentsModal';
import { ShareModal } from '@/components/share/ShareModal';
import { ReportButton } from '@/components/feed/ReportButton';
import { usePollAnalytics } from '@/hooks/usePollAnalytics';
import { useAuth } from '@/contexts/AuthContext';

interface PollCardProps {
  poll: PollContent;
  onVote: (optionId: string) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  showResults?: boolean;
}

export function PollCard({ 
  poll, 
  onVote, 
  onLike, 
  onComment, 
  onShare,
  showResults = false 
}: PollCardProps) {
  const { user } = useAuth();
  const [selectedOption, setSelectedOption] = useState<string | null>(
    poll.user_vote?.option_id || null
  );
  const [showComments, setShowComments] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  
  const { trackView, trackVote, trackLike, trackShare } = usePollAnalytics();
  
  const hasVoted = selectedOption !== null || poll.user_vote !== null;
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes_count, 0);
  
  const handleVote = (optionId: string) => {
    if (hasVoted) return;
    setSelectedOption(optionId);
    trackVote(optionId, poll.id);
    onVote(optionId);
  };

  const handleLike = () => {
    trackLike(poll.id);
    onLike();
  };

  const handleShare = () => {
    trackShare('web', poll.id);
    onShare();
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

  const getCategoryColor = (category: string) => {
    const colors = {
      general: 'bg-blue-500/20 text-blue-700 border-blue-200',
      entertainment: 'bg-purple-500/20 text-purple-700 border-purple-200',
      sports: 'bg-green-500/20 text-green-700 border-green-200',
      tech: 'bg-cyan-500/20 text-cyan-700 border-cyan-200',
      lifestyle: 'bg-orange-500/20 text-orange-700 border-orange-200',
      politics: 'bg-red-500/20 text-red-700 border-red-200',
    };
    return colors[category as keyof typeof colors] || colors.general;
  };

  return (
    <Card className="glass-card hover:shadow-md transition-all duration-300">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={poll.user?.avatar_url} />
              <AvatarFallback>
                {poll.user?.username?.[0]?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <p className="font-semibold text-sm">
                  {poll.user?.username || 'Usuario'}
                </p>
                {poll.user?.is_verified && (
                  poll.user?.is_admin ? (
                    <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                      <Crown className="w-2.5 h-2.5 text-white" />
                    </div>
                  )
                )}
              </div>
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatTimeAgo(poll.created_at)}</span>
                <Badge variant="outline" className={`text-xs ${getCategoryColor(poll.category)}`}>
                  {poll.category}
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-1 text-xs text-muted-foreground">
            <BarChart3 className="w-3 h-3" />
            <span>{poll.votes_count}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Question */}
        <div className="mb-4">
          <h3 className="text-lg font-semibold mb-1">{poll.title}</h3>
          {poll.description && (
            <p className="text-sm text-muted-foreground">{poll.description}</p>
          )}
        </div>

        {/* Guest restriction message */}
        {!user && !poll.is_global && (
          <div className="text-sm text-muted-foreground text-center py-2 mb-4 bg-muted/50 rounded-lg">
            🔒 Regístrate para votar en esta encuesta
          </div>
        )}

        {/* Options */}
        <div className="space-y-3 mb-4">
          {poll.options.map((option) => {
            const percentage = getVotePercentage(option.votes_count);
            const isSelected = selectedOption === option.id;
            const showPercentage = hasVoted || showResults;
            const isDisabled = hasVoted || showResults || (!user && !poll.is_global);

            return (
              <div
                key={option.id}
                className={`vote-option ${isSelected ? 'selected' : ''} ${
                  hasVoted || showResults ? 'results' : ''
                } ${isDisabled ? 'cursor-not-allowed opacity-60' : ''}`}
                onClick={() => {
                  if (!isDisabled) {
                    haptics.vote();
                    handleVote(option.id);
                  }
                }}
              >
                {showPercentage && (
                  <div
                    className="vote-progress"
                    style={{ width: `${percentage}%` }}
                  />
                )}
                
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {option.image_url && (
                      <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                        <img 
                          src={option.image_url} 
                          alt={option.text}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    <span className="font-medium">{option.text}</span>
                  </div>
                  {showPercentage && (
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-semibold">{percentage}%</span>
                      <span className="text-xs text-muted-foreground">
                        ({option.votes_count})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                haptics.like();
                handleLike();
              }}
              className={`min-h-[2.25rem] px-2 sm:px-3 ${
                poll.user_like 
                  ? 'text-red-500 hover:text-red-600' 
                  : 'text-muted-foreground hover:text-red-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${poll.likes_count > 0 ? 'mr-1' : ''} ${poll.user_like ? 'fill-current' : ''}`} />
              {poll.likes_count > 0 && <span className="text-sm hidden xs:inline">{poll.likes_count}</span>}
            </Button>
            
            <CommentsModal 
              pollId={poll.id}
              commentsCount={poll.comments_count}
              onCommentAdded={onComment}
            />
          </div>
          
          <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
            <ShareModal 
              pollId={poll.id}
              title={poll.title}
              description={poll.description}
            >
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary min-h-[2.25rem] px-2 sm:px-3">
                <Share2 className="w-4 h-4" />
              </Button>
            </ShareModal>
            
            <ReportButton
              pollId={poll.id}
              reportedUserId={poll.user_id}
              variant="ghost"
              size="sm"
              className="min-h-[2.25rem] px-2 sm:px-3"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}