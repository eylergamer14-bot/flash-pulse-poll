import { useState } from "react";
import { Heart, MessageCircle, Share2, MoreHorizontal, Clock, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Versus } from "@/types/feedTypes";
import { PostVoteInsight } from "@/components/rayo/PostVoteInsight";

interface VersusCardProps {
  versus: Versus;
  onVote: (optionId: string) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  isGuest?: boolean;
}

export const VersusCard = ({ 
  versus, 
  onVote, 
  onLike, 
  onComment, 
  onShare,
  isGuest = false 
}: VersusCardProps) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(
    versus.user_vote?.option_id || null
  );
  
  const [optionA, optionB] = versus.options;
  const totalVotes = (optionA.votes_count || 0) + (optionB.votes_count || 0);
  const hasVoted = !!versus.user_vote;
  
  const handleVote = (optionId: string) => {
    if (hasVoted || (isGuest && !versus.is_global)) return;
    
    setSelectedOption(optionId);
    onVote(optionId);
  };

  const getVotePercentage = (votes: number) => {
    return totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 50;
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

  const percentageA = getVotePercentage(optionA.votes_count || 0);
  const percentageB = getVotePercentage(optionB.votes_count || 0);

  return (
    <Card className="glass-card border-card-border/50 animate-smooth hover:border-versus-from/30 overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10 ring-2 ring-versus-from/30">
              <AvatarImage src={versus.user?.avatar_url} />
              <AvatarFallback className="bg-versus-from text-white">
                {versus.user?.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-sm">{versus.user?.username}</span>
                {versus.user?.is_verified && (
                  <div className="w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                )}
                <Badge className="bg-versus-from/20 text-versus-from border-versus-from/30 text-xs">
                  <Zap className="w-3 h-3 mr-1" />
                  Versus
                </Badge>
              </div>
              
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatTimeAgo(versus.created_at)}</span>
                <span>•</span>
                <span className="capitalize">{versus.category}</span>
              </div>
            </div>
          </div>
          
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Versus Question */}
        <div>
          <h3 className="font-bold text-lg leading-tight mb-2">{versus.title}</h3>
          {versus.description && (
            <p className="text-muted-foreground text-sm">{versus.description}</p>
          )}
        </div>

        {/* VS Battle Layout */}
        <div className="relative">
          {/* Battle Arena */}
          <div className="grid grid-cols-2 gap-3 relative">
            {/* Option A */}
            <button
              onClick={() => handleVote(optionA.id)}
              disabled={hasVoted || (isGuest && !versus.is_global)}
              className={cn(
                "relative overflow-hidden bg-versus-from/10 border-2 border-versus-from/30 rounded-xl p-4 text-center transition-all duration-300",
                "hover:border-versus-from hover:bg-versus-from/20",
                selectedOption === optionA.id && "border-versus-from bg-versus-from/30 ring-2 ring-versus-from/50",
                hasVoted && "cursor-default",
                (isGuest && !versus.is_global) && "cursor-not-allowed opacity-50"
              )}
            >
              {/* Progress overlay */}
              {hasVoted && (
                <div 
                  className="absolute inset-0 bg-gradient-to-r from-versus-from/40 to-transparent transition-all duration-700"
                  style={{ width: `${percentageA}%` }}
                />
              )}
              
              <div className="relative z-10">
                <div className="font-bold text-lg mb-2">{optionA.text}</div>
                {hasVoted && (
                  <div className="space-y-1">
                    <div className="text-2xl font-black text-versus-from">{percentageA}%</div>
                    <div className="text-xs text-muted-foreground">
                      {optionA.votes_count || 0} votes
                    </div>
                  </div>
                )}
              </div>
            </button>

            {/* VS Divider */}
            <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
              <div className="bg-background border-2 border-versus-from rounded-full w-12 h-12 flex items-center justify-center">
                <span className="font-black text-versus-from text-sm">VS</span>
              </div>
            </div>

            {/* Option B */}
            <button
              onClick={() => handleVote(optionB.id)}
              disabled={hasVoted || (isGuest && !versus.is_global)}
              className={cn(
                "relative overflow-hidden bg-versus-to/10 border-2 border-versus-to/30 rounded-xl p-4 text-center transition-all duration-300",
                "hover:border-versus-to hover:bg-versus-to/20",
                selectedOption === optionB.id && "border-versus-to bg-versus-to/30 ring-2 ring-versus-to/50",
                hasVoted && "cursor-default",
                (isGuest && !versus.is_global) && "cursor-not-allowed opacity-50"
              )}
            >
              {/* Progress overlay */}
              {hasVoted && (
                <div 
                  className="absolute inset-0 bg-gradient-to-l from-versus-to/40 to-transparent transition-all duration-700"
                  style={{ width: `${percentageB}%` }}
                />
              )}
              
              <div className="relative z-10">
                <div className="font-bold text-lg mb-2">{optionB.text}</div>
                {hasVoted && (
                  <div className="space-y-1">
                    <div className="text-2xl font-black text-versus-to">{percentageB}%</div>
                    <div className="text-xs text-muted-foreground">
                      {optionB.votes_count || 0} votes
                    </div>
                  </div>
                )}
              </div>
            </button>
          </div>

          {/* Battle Stats */}
          {hasVoted && (
            <div className="mt-4 p-3 bg-secondary/30 rounded-lg">
              <div className="text-center text-sm text-muted-foreground">
                <strong>{totalVotes}</strong> total votes • 
                Winner: <span className="text-versus-from font-semibold">
                  {percentageA > percentageB ? optionA.text : 
                   percentageB > percentageA ? optionB.text : "Tie!"}
                </span>
              </div>
            </div>
          )}

          {/* Rayo ⚡ AI Insight - Show after voting */}
          {hasVoted && (
            <PostVoteInsight 
              pollData={{
                id: versus.id,
                title: versus.title,
                results: [
                  { 
                    option: optionA.text, 
                    votes: optionA.votes_count || 0,
                    percentage: percentageA
                  },
                  { 
                    option: optionB.text, 
                    votes: optionB.votes_count || 0,
                    percentage: percentageB
                  }
                ]
              }}
              userVote={versus.options.find(opt => opt.id === selectedOption)?.text || ''}
              className="mt-4"
            />
          )}
        </div>

        {/* Guest restriction message */}
        {isGuest && !versus.is_global && !hasVoted && (
          <div className="p-3 bg-warning/10 border border-warning/30 rounded-lg">
            <p className="text-sm text-warning-foreground">
              <strong>Sign up to battle!</strong> Guests can only vote on global versus questions.
            </p>
          </div>
        )}

        {/* Action Bar */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onLike}
              className={cn(
                "text-muted-foreground hover:text-versus-from",
                versus.user_like && "text-versus-from"
              )}
            >
              <Heart className={cn("w-4 h-4 mr-1", versus.user_like && "fill-current")} />
              {versus.likes_count || 0}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={onComment}
              className="text-muted-foreground hover:text-versus-from"
            >
              <MessageCircle className="w-4 h-4 mr-1" />
              {versus.comments_count || 0}
            </Button>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onShare}
            className="text-muted-foreground hover:text-versus-from"
          >
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};