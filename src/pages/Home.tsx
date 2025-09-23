import { useState, useEffect } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { BottomBarMobile } from "@/components/layout/BottomBarMobile";
import { UnifiedAuthModal } from "@/components/auth/UnifiedAuthModal";
import { GlobalDailyCard } from "@/components/feed/GlobalDailyCard";
import { PollCard } from "@/components/feed/PollCard";
import { VersusCard } from "@/components/feed/VersusCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Sparkles, Users, Clock } from "lucide-react";
import { GlobalDailyPoll, Poll, Versus, TrendingPoll } from "@/types/feedTypes";
import { toast } from "sonner";

export default function Home() {
  const [activeTab, setActiveTab] = useState('feed');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isGuest, setIsGuest] = useState(true);
  const [user, setUser] = useState(null);

  // Mock data for demo
  const mockGlobalDaily: GlobalDailyPoll = {
    id: "global-1",
    user_id: "admin",
    type: "poll" as const,
    title: "What's the most important quality in a leader?",
    description: "Help us understand what makes great leadership in today's world.",
    category: "general" as const,
    is_global: true,
    created_at: new Date().toISOString(),
    votes_count: 25847,
    likes_count: 1203,
    comments_count: 456,
    options: [
      { id: "opt1", poll_id: "global-1", text: "Empathy & Understanding", image_url: undefined, order_index: 1, votes_count: 10234 },
      { id: "opt2", poll_id: "global-1", text: "Strategic Vision", image_url: undefined, order_index: 2, votes_count: 8932 },
      { id: "opt3", poll_id: "global-1", text: "Decisive Action", image_url: undefined, order_index: 3, votes_count: 6681 }
    ]
  };

  const mockTrendingPolls: TrendingPoll[] = [
    {
      id: "trending-1",
      user_id: "user1",
      type: "versus" as const,
      title: "Coffee vs Tea",
      category: "lifestyle" as const,
      is_global: false,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      votes_count: 1845,
      likes_count: 203,
      comments_count: 67,
      trending_score: 98.5,
      options: [
        { id: "opt1", poll_id: "trending-1", text: "Coffee ☕", image_url: undefined, order_index: 1, votes_count: 1120 },
        { id: "opt2", poll_id: "trending-1", text: "Tea 🍵", image_url: undefined, order_index: 2, votes_count: 725 }
      ],
      user: { id: "user1", username: "beveragelover", avatar_url: "", bio: "", is_admin: false, is_verified: true, created_at: "" }
    },
    {
      id: "trending-2",
      user_id: "user2",
      type: "poll" as const,
      title: "Best superhero movie of 2024?",
      category: "entertainment" as const,
      is_global: false,
      created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
      votes_count: 2341,
      likes_count: 445,
      comments_count: 128,
      trending_score: 95.2,
      options: [
        { id: "opt1", poll_id: "trending-2", text: "Deadpool & Wolverine", image_url: undefined, order_index: 1, votes_count: 1204 },
        { id: "opt2", poll_id: "trending-2", text: "Venom: The Last Dance", image_url: undefined, order_index: 2, votes_count: 756 },
        { id: "opt3", poll_id: "trending-2", text: "Madame Web", image_url: undefined, order_index: 3, votes_count: 381 }
      ],
      user: { id: "user2", username: "moviefan2024", avatar_url: "", bio: "", is_admin: false, is_verified: false, created_at: "" }
    }
  ];

  const mockCommunityPolls: Poll[] = [
    {
      id: "community-1",
      user_id: "user3",
      type: "poll" as const,
      title: "What's your ideal work schedule?",
      description: "Remote work has changed everything - what works best for you?",
      category: "lifestyle" as const,
      is_global: false,
      created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 min ago
      votes_count: 134,
      likes_count: 23,
      comments_count: 8,
      options: [
        { id: "opt1", poll_id: "community-1", text: "4-day work week", image_url: undefined, order_index: 1, votes_count: 67 },
        { id: "opt2", poll_id: "community-1", text: "Flexible hours daily", image_url: undefined, order_index: 2, votes_count: 45 },
        { id: "opt3", poll_id: "community-1", text: "Traditional 9-5", image_url: undefined, order_index: 3, votes_count: 22 }
      ],
      user: { id: "user3", username: "worklifebalance", avatar_url: "", bio: "", is_admin: false, is_verified: false, created_at: "" }
    }
  ];

  const handleVote = (pollId: string, optionId: string) => {
    toast.success("Vote recorded! 🗳️");
    console.log(`Voted for option ${optionId} in poll ${pollId}`);
  };

  const handleLike = (pollId: string) => {
    toast.success("Liked! ❤️");
    console.log(`Liked poll ${pollId}`);
  };

  const handleComment = (pollId: string) => {
    toast.info("Comments feature coming soon! 💬");
    console.log(`Comment on poll ${pollId}`);
  };

  const handleShare = (pollId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/poll/${pollId}`);
    toast.success("Link copied to clipboard! 📋");
  };

  const handleAuthClick = () => {
    setIsAuthModalOpen(true);
  };

  const handleGuestContinue = () => {
    setIsGuest(true);
    setIsAuthModalOpen(false);
    toast.info("Welcome! You can vote on the daily global question as a guest.");
  };

  const handleSearch = (query: string) => {
    console.log("Search:", query);
  };

  const handleCreateClick = () => {
    if (isGuest) {
      setIsAuthModalOpen(true);
      toast.info("Sign up to create your own polls and versus battles!");
    } else {
      // Navigate to create page
      console.log("Navigate to create");
    }
  };

  useEffect(() => {
    // Auto-generate device ID for guest voting
    if (isGuest && !localStorage.getItem('guest_device_id')) {
      const deviceId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('guest_device_id', deviceId);
    }
  }, [isGuest]);

  const renderFeed = () => {
    return (
      <div className="space-y-6">
        {/* Global Daily Question */}
        <section>
          <GlobalDailyCard
            poll={mockGlobalDaily}
            onVote={(optionId) => handleVote(mockGlobalDaily.id, optionId)}
            onLike={() => handleLike(mockGlobalDaily.id)}
            onComment={() => handleComment(mockGlobalDaily.id)}
            onShare={() => handleShare(mockGlobalDaily.id)}
            isGuest={isGuest}
          />
        </section>

        {/* Trending Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Trending Now</h2>
              <Badge className="bg-primary/20 text-primary border-primary/30">
                Hot 🔥
              </Badge>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            {mockTrendingPolls.map((poll) => (
              poll.type === 'versus' ? (
                <VersusCard
                  key={poll.id}
                  versus={poll as Versus}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                  isGuest={isGuest}
                />
              ) : (
                <PollCard
                  key={poll.id}
                  poll={poll as Poll}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                  isGuest={isGuest}
                />
              )
            ))}
          </div>
        </section>

        {/* Community Polls */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Community</h2>
            </div>
          </div>
          
          <div className="space-y-4">
            {mockCommunityPolls.map((poll) => (
              <PollCard
                key={poll.id}
                poll={poll}
                onVote={(optionId) => handleVote(poll.id, optionId)}
                onLike={() => handleLike(poll.id)}
                onComment={() => handleComment(poll.id)}
                onShare={() => handleShare(poll.id)}
                isGuest={isGuest}
              />
            ))}
          </div>
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Topbar */}
      <div className="hidden md:block">
        <Topbar
          user={user}
          onAuthClick={handleAuthClick}
          onSearch={handleSearch}
        />
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 pb-24 md:pb-6">
        <div className="max-w-2xl mx-auto">
          {activeTab === 'feed' && renderFeed()}
          
          {activeTab === 'trending' && (
            <div>
              <h1 className="text-2xl font-bold mb-6">🔥 Trending</h1>
              <div className="space-y-4">
                {mockTrendingPolls.map((poll) => (
                  poll.type === 'versus' ? (
                    <VersusCard
                      key={poll.id}
                      versus={poll as Versus}
                      onVote={(optionId) => handleVote(poll.id, optionId)}
                      onLike={() => handleLike(poll.id)}
                      onComment={() => handleComment(poll.id)}
                      onShare={() => handleShare(poll.id)}
                      isGuest={isGuest}
                    />
                  ) : (
                    <PollCard
                      key={poll.id}
                      poll={poll as Poll}
                      onVote={(optionId) => handleVote(poll.id, optionId)}
                      onLike={() => handleLike(poll.id)}
                      onComment={() => handleComment(poll.id)}
                      onShare={() => handleShare(poll.id)}
                      isGuest={isGuest}
                    />
                  )
                ))}
              </div>
            </div>
          )}
          
          {activeTab === 'brands' && (
            <div>
              <h1 className="text-2xl font-bold mb-6">🏢 Brands</h1>
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>Brand Partnerships</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Brand partnerships and sponsored content will appear here. 
                    Connect with your favorite brands and participate in their campaigns!
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
          
          {activeTab === 'profile' && (
            <div>
              <h1 className="text-2xl font-bold mb-6">👤 Profile</h1>
              {isGuest ? (
                <Card className="glass-card">
                  <CardContent className="p-6 text-center">
                    <p className="text-muted-foreground mb-4">
                      You're browsing as a guest. Sign up to create polls, follow users, and unlock all features!
                    </p>
                    <Button 
                      onClick={handleAuthClick}
                      className="bg-gradient-to-r from-primary to-primary-glow"
                    >
                      Create Account
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card className="glass-card">
                  <CardContent className="p-6">
                    <p>User profile content will be here</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomBarMobile
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCreateClick={handleCreateClick}
      />

      {/* Unified Auth Modal */}
      <UnifiedAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onGuestContinue={handleGuestContinue}
      />
    </div>
  );
}