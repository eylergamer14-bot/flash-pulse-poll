import { useState } from "react";
import { Heart, MessageCircle, Share2, Globe, Clock, Crown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { GlobalDailyPoll, PollOption } from "@/types/feedTypes";
import { useGeolocation } from "@/hooks/useGeolocation";

interface GlobalDailyCardProps {
  poll: GlobalDailyPoll;
  onVote: (optionId: string, userLocation?: { latitude: number; longitude: number; country_code?: string; city?: string }) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  isGuest?: boolean;
}

export const GlobalDailyCard = ({ 
  poll, 
  onVote, 
  onLike, 
  onComment, 
  onShare,
  isGuest = false 
}: GlobalDailyCardProps) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(
    poll.user_vote?.option_id || null
  );
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  
  const { requestLocation, getLocationInfo } = useGeolocation();
  const totalVotes = poll.options.reduce((sum, option) => sum + (option.votes_count || 0), 0);
  const hasVoted = !!poll.user_vote;
  
  const handleVote = async (optionId: string) => {
    if (hasVoted) return;
    
    setSelectedOption(optionId);
    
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
    <div className="relative">
      {/* Spotlight Effect */}
      <div className="absolute inset-0 bg-global-from/5 rounded-2xl blur-xl transform scale-105" />
      
      <Card className="relative glass-card border-2 border-global-from/50 animate-smooth hover:border-global-from overflow-hidden">
        {/* Gradient Header */}
        <div className="global-gradient p-4 md:p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <Globe className="w-6 h-6" />
              </div>
              
              <div>
                <div className="flex items-center space-x-2">
                  <Crown className="w-4 h-4" />
                  <span className="font-bold text-lg">Question of the Day</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-white/80">
                  <Clock className="w-3 h-3" />
                  <span>{formatTimeAgo(poll.created_at)}</span>
                  <Badge className="bg-white/20 text-white border-white/30 text-xs">
                    Global Daily
                  </Badge>
                </div>
              </div>
            </div>
            
            <div className="text-right text-white/90">
              <div className="text-2xl font-black">
                {totalVotes.toLocaleString()}
              </div>
              <div className="text-xs text-white/80">
                Global Votes
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-4 md:p-6 space-y-4">
          {/* Question */}
          <div>
            <h2 className="font-bold text-xl leading-tight mb-2 text-global-from">
              {poll.title}
            </h2>
            {poll.description && (
              <p className="text-muted-foreground">{poll.description}</p>
            )}
          </div>

          {/* Options */}
          <div className="space-y-3">
            {poll.options.map((option: PollOption) => {
              const votes = option.votes_count || 0;
              const percentage = getVotePercentage(votes);
              const isSelected = selectedOption === option.id;
              
              return (
                <button
                  key={option.id}
                  onClick={() => handleVote(option.id)}
                  disabled={hasVoted || isRequestingLocation}
                  className={cn(
                    "relative overflow-hidden w-full text-left p-4 rounded-xl border-2 transition-all duration-300",
                    "bg-global-from/5 border-global-from/20 hover:border-global-from/40 hover:bg-global-from/10",
                    isSelected && "border-global-from bg-global-from/20 ring-2 ring-global-from/30",
                    hasVoted && "cursor-default",
                    isRequestingLocation && "opacity-50 cursor-wait"
                  )}
                >
                  {/* Progress bar */}
                  {hasVoted && (
                    <div 
                      className="absolute inset-0 bg-gradient-to-r from-global-from/30 to-transparent transition-all duration-700"
                      style={{ width: `${percentage}%` }}
                    />
                  )}
                  
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-semibold text-lg">{option.text}</span>
                    
                    {hasVoted && (
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl font-black text-global-from">
                          {percentage}%
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {votes.toLocaleString()} votes
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Location encouragement */}
          {!hasVoted && (
            <div className="p-4 bg-global-from/10 border border-global-from/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-4 h-4 text-global-from" />
                <p className="text-sm text-global-from font-medium">
                  ¡Haz tu voto visible en el mapa mundial!
                </p>
              </div>
              <p className="text-xs text-global-from/80">
                Cuando votes, puedes permitir acceso a tu ubicación para que tu voto aparezca en el mapa global y veas cómo vota el mundo.
              </p>
            </div>
          )}
          
          {/* Encouragement for guests */}
          {isGuest && !hasVoted && (
            <div className="p-4 bg-global-from/10 border border-global-from/30 rounded-lg mt-3">
              <p className="text-sm text-global-from font-medium">
                🌍 <strong>Your voice matters!</strong> As our guest, you can vote on this global question and join the worldwide conversation.
              </p>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex items-center justify-between pt-4 border-t border-border/50">
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={onLike}
                className={cn(
                  "text-muted-foreground hover:text-global-from",
                  poll.user_like && "text-global-from"
                )}
              >
                <Heart className={cn("w-5 h-5 mr-2", poll.user_like && "fill-current")} />
                {poll.likes_count || 0}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={onComment}
                className="text-muted-foreground hover:text-global-from"
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                {poll.comments_count || 0}
              </Button>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={onShare}
              className="text-muted-foreground hover:text-global-from"
            >
              <Share2 className="w-5 h-5" />
              Share Globally
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};