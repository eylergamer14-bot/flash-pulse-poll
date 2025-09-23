import { useState } from "react";
import { Heart, MessageCircle, Share2, MoreHorizontal, Clock, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Poll, PollOption } from "@/types/feedTypes";
import { PostVoteInsight } from "@/components/rayo/PostVoteInsight";

interface PollCardProps {
  poll: Poll;
  onVote: (optionId: string) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  isGuest?: boolean;
}

export const PollCard = ({ 
  poll, 
  onVote, 
  onLike, 
  onComment, 
  onShare,
  isGuest = false 
}: PollCardProps) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(
    poll.user_vote?.option_id || null
  );
  
  const totalVotes = poll.options.reduce((sum, option) => sum + (option.votes_count || 0), 0);
  const hasVoted = !!poll.user_vote;
  
  const handleVote = (optionId: string) => {
    if (hasVoted || (isGuest && !poll.is_global)) return;
    
    setSelectedOption(optionId);
    onVote(optionId);
  };

  const getVotePercentage = (votes: number) => {
    return totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const diffInMinutes = Math.floor((now.getTime() - then.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "now";
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    return `${Math.floor(diffInMinutes / 1440)}d`;
  };

  return (
    <Card className="glass-card border-card-border/50 animate-smooth hover:border-primary/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10 ring-2 ring-primary/20">
              <AvatarImage src={poll.user?.avatar_url} />
              <AvatarFallback className="bg-primary text-white">
                {poll.user?.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-sm">{poll.user?.username}</span>
                {poll.user?.is_verified && (
                  <div className="w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                )}
                {poll.is_global && (
                  <Badge className="bg-global-from/20 text-global-from border-global-from/30 text-xs">
                    Global Daily
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatTimeAgo(poll.created_at)}</span>
                <span>•</span>
                <span className="capitalize">{poll.category}</span>
              </div>
            </div>
          </div>
          
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Poll Question */}
        <div>
          <h3 className="font-bold text-lg leading-tight mb-2">{poll.title}</h3>
          {poll.description && (
            <p className="text-muted-foreground text-sm">{poll.description}</p>
          )}
        </div>

        {/* Poll Options */}
        <div className="space-y-2">
          {poll.options.map((option: PollOption) => {
            const votes = option.votes_count || 0;
            const percentage = getVotePercentage(votes);
            const isSelected = selectedOption === option.id;
            
            return (
              <button
                key={option.id}
                onClick={() => handleVote(option.id)}
                disabled={hasVoted || (isGuest && !poll.is_global)}
                className={cn(
                  "vote-option w-full text-left relative",
                  isSelected && "selected",
                  (hasVoted || (isGuest && !poll.is_global)) && "results"
                )}
              >
                {/* Progress bar (only shown after voting) */}
                {hasVoted && (
                  <div 
                    className="vote-progress" 
                    style={{ width: `${percentage}%` }}
                  />
                )}
                
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-medium">{option.text}</span>
                  
                  {hasVoted && (
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold">{percentage}%</span>
                      <span className="text-xs text-muted-foreground">
                        {votes} vote{votes !== 1 ? 's' : ''}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Guest restriction message */}
        {isGuest && !poll.is_global && !hasVoted && (
          <div className="p-3 bg-warning/10 border border-warning/30 rounded-lg">
            <p className="text-sm text-warning-foreground">
              <strong>Sign up to vote!</strong> Guests can only vote on the daily global question.
            </p>
          </div>
        )}

        {/* Rayo ⚡ AI Insight - Show after voting */}
        {hasVoted && (
          <PostVoteInsight 
            pollData={{
              id: poll.id,
              title: poll.title,
              results: poll.options.map(opt => ({
                option: opt.text,
                votes: opt.votes_count || 0,
                percentage: totalVotes > 0 ? Math.round((opt.votes_count || 0) / totalVotes * 100) : 0
              }))
            }}
            userVote={poll.options.find(opt => opt.id === selectedOption)?.text || ''}
            className="mb-4"
          />
        )}

        {/* Action Bar */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onLike}
              className={cn(
                "text-muted-foreground hover:text-primary",
                poll.user_like && "text-primary"
              )}
            >
              <Heart className={cn("w-4 h-4 mr-1", poll.user_like && "fill-current")} />
              {poll.likes_count || 0}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={onComment}
              className="text-muted-foreground hover:text-primary"
            >
              <MessageCircle className="w-4 h-4 mr-1" />
              {poll.comments_count || 0}
            </Button>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onShare}
            className="text-muted-foreground hover:text-primary"
          >
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};