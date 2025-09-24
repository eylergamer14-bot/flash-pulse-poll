import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Globe, BarChart3, Shield, Plus, Users, TrendingUp, MessageSquare, Zap, Bot, Award } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LegalFooter } from "@/components/legal/LegalFooter";
import { RayoAdminDashboard } from "@/components/admin/RayoAdminDashboard";
import { RayoAutoGenerator } from "@/components/rayo/RayoAutoGenerator";
import { RayoRewards } from "@/components/rayo/RayoRewards";

export default function Admin() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [globalPollData, setGlobalPollData] = useState({
    title: "",
    description: "",
    category: "general",
    options: ["", ""]
  });

  // Mock admin stats
  const adminStats = {
    total_users: 15420,
    active_users_24h: 3248,
    total_polls: 8932,
    polls_today: 127,
    total_votes: 234567,
    votes_today: 5432
  };

  const handleCreateGlobalPoll = async () => {
    if (!globalPollData.title.trim() || globalPollData.options.filter(opt => opt.trim()).length < 2) {
      toast({
        title: "Error",
        description: "Completa el título y al menos 2 opciones",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    setTimeout(() => {
      toast({
        title: "¡Éxito!",
        description: "Global daily question created successfully!"
      });
      setGlobalPollData({
        title: "",
        description: "",
        category: "general",
        options: ["", ""]
      });
      setIsLoading(false);
    }, 1000);
  };

  const addOption = () => {
    setGlobalPollData(prev => ({
      ...prev,
      options: [...prev.options, ""]
    }));
  };

  const updateOption = (index: number, value: string) => {
    setGlobalPollData(prev => ({
      ...prev,
      options: prev.options.map((opt, i) => i === index ? value : opt)
    }));
  };

  const removeOption = (index: number) => {
    if (globalPollData.options.length > 2) {
      setGlobalPollData(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }));
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <div className="border-b border-border/50 bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center space-x-2">
                <Shield className="w-6 h-6 text-primary" />
                <span>FlashPolls Admin</span>
              </h1>
              <p className="text-muted-foreground text-sm">Content moderation and system management</p>
            </div>
            
            <Badge className="bg-primary/20 text-primary border-primary/30">
              Admin Panel
            </Badge>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        <Tabs defaultValue="system" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="system" className="flex items-center space-x-2">
              <Globe className="w-4 h-4" />
              <span>System</span>
            </TabsTrigger>
            <TabsTrigger value="rayo" className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4" />
              <span>Rayo ⚡</span>
            </TabsTrigger>
            <TabsTrigger value="auto-gen" className="flex items-center space-x-2">
              <Plus className="w-4 h-4" />
              <span>Auto-Gen</span>
            </TabsTrigger>
            <TabsTrigger value="moderation" className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4" />
              <span>Moderation</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span>Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>Rewards</span>
            </TabsTrigger>
          </TabsList>

          {/* System Tab */}
          <TabsContent value="system" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Create Global Daily */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Globe className="w-5 h-5 text-global-from" />
                    <span>Create Global Daily Question</span>
                  </CardTitle>
                  <CardDescription>
                    Set today's global question that all users (including guests) can vote on
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="global-title">Question Title</Label>
                    <Input
                      id="global-title"
                      placeholder="What's your question for the world?"
                      value={globalPollData.title}
                      onChange={(e) => setGlobalPollData(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="global-description">Description (Optional)</Label>
                    <Textarea
                      id="global-description"
                      placeholder="Add context or details..."
                      value={globalPollData.description}
                      onChange={(e) => setGlobalPollData(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="global-category">Category</Label>
                    <Select 
                      value={globalPollData.category} 
                      onValueChange={(value) => setGlobalPollData(prev => ({ ...prev, category: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="entertainment">Entertainment</SelectItem>
                        <SelectItem value="sports">Sports</SelectItem>
                        <SelectItem value="tech">Technology</SelectItem>
                        <SelectItem value="lifestyle">Lifestyle</SelectItem>
                        <SelectItem value="politics">Politics</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Answer Options</Label>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={addOption}
                        disabled={globalPollData.options.length >= 5}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add Option
                      </Button>
                    </div>
                    
                    {globalPollData.options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Input
                          placeholder={`Option ${index + 1}`}
                          value={option}
                          onChange={(e) => updateOption(index, e.target.value)}
                        />
                        {globalPollData.options.length > 2 && (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => removeOption(index)}
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  <Button 
                    onClick={handleCreateGlobalPoll}
                    disabled={!globalPollData.title || globalPollData.options.some(opt => !opt.trim()) || isLoading}
                    className="w-full global-gradient text-white"
                  >
                    {isLoading ? "Creating..." : "Create Global Daily Question"}
                  </Button>
                </CardContent>
              </Card>

              {/* System Status */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>System Status</CardTitle>
                  <CardDescription>Current global question and system health</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-global-from/10 border border-global-from/30 rounded-lg">
                    <h4 className="font-semibold text-global-from mb-2">Today's Global Question</h4>
                    <p className="text-sm">
                      "What's the most important quality in a leader?"
                    </p>
                    <div className="flex justify-between text-xs text-muted-foreground mt-2">
                      <span>25,847 votes</span>
                      <span>Active since 12:00 AM</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-2 bg-success/10 rounded">
                      <span className="text-sm">Database</span>
                      <Badge className="bg-success text-success-foreground">Online</Badge>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-success/10 rounded">
                      <span className="text-sm">Realtime</span>
                      <Badge className="bg-success text-success-foreground">Connected</Badge>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-success/10 rounded">
                      <span className="text-sm">Storage</span>
                      <Badge className="bg-success text-success-foreground">Available</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Rayo AI Tab */}
          <TabsContent value="rayo" className="space-y-6">
            <RayoAdminDashboard />
          </TabsContent>

          {/* Auto Generator Tab */}
          <TabsContent value="auto-gen" className="space-y-6">
            <RayoAutoGenerator />
          </TabsContent>

          {/* Moderation Tab */}
          <TabsContent value="moderation" className="space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Content Moderation</CardTitle>
                <CardDescription>
                  Review reported content and take moderation actions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No pending reports to review</p>
                  <p className="text-sm mt-1">All clear! 🎉</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="glass-card">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <Users className="w-8 h-8 text-primary" />
                    <div>
                      <p className="text-2xl font-bold">{adminStats.total_users.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Total Users</p>
                    </div>
                  </div>
                  <p className="text-xs text-success mt-2">
                    +{adminStats.active_users_24h.toLocaleString()} active today
                  </p>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-8 h-8 text-poll-from" />
                    <div>
                      <p className="text-2xl font-bold">{adminStats.total_polls.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Total Polls</p>
                    </div>
                  </div>
                  <p className="text-xs text-success mt-2">
                    +{adminStats.polls_today} created today
                  </p>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-8 h-8 text-versus-from" />
                    <div>
                      <p className="text-2xl font-bold">{adminStats.total_votes.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Total Votes</p>
                    </div>
                  </div>
                  <p className="text-xs text-success mt-2">
                    +{adminStats.votes_today.toLocaleString()} votes today
                  </p>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-8 h-8 text-global-from" />
                    <div>
                      <p className="text-2xl font-bold">89.2%</p>
                      <p className="text-xs text-muted-foreground">Engagement Rate</p>
                    </div>
                  </div>
                  <p className="text-xs text-success mt-2">
                    +2.3% from last week
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Platform Analytics</CardTitle>
                <CardDescription>Detailed engagement and usage statistics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Detailed analytics dashboard</p>
                  <p className="text-sm mt-1">Charts and metrics will be displayed here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Rewards Tab */}
          <TabsContent value="rewards" className="space-y-6">
            <RayoRewards />
          </TabsContent>
        </Tabs>
      </div>
      
      <LegalFooter />
    </div>
  );
}