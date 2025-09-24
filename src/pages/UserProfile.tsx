import { useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  Calendar, 
  Trophy, 
  Vote, 
  Heart, 
  MessageCircle, 
  Share2,
  TrendingUp,
  Award,
  Target,
  Activity,
  BarChart3,
  Crown,
  Medal,
  Star,
  ChevronLeft
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUserHistory } from '@/hooks/useSidebarData';
import { PollCard } from '@/components/feed/PollCard';
import { VersusCard } from '@/components/feed/VersusCard';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';

interface UserProfileProps {
  userId?: string;
}

export default function UserProfile({ userId }: UserProfileProps) {
  const { userId: paramUserId } = useParams();
  const navigate = useNavigate();
  const { user, profile, isGuest } = useAuth();
  const { history, loading } = useUserHistory();
  const [activeTab, setActiveTab] = useState('overview');

  const targetUserId = userId || paramUserId;
  const isOwnProfile = !targetUserId || targetUserId === user?.id;

  // Redirect guests to home
  if (isGuest && !targetUserId) {
    return <Navigate to="/" replace />;
  }

  const displayProfile = profile; // For now, only show current user's profile

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-6xl mx-auto px-4 py-6">
          <div className="mb-6">
            <Skeleton className="h-8 w-32" />
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="glass-card">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <Skeleton className="w-24 h-24 rounded-full mx-auto" />
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-32 mx-auto" />
                      <Skeleton className="h-4 w-24 mx-auto" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-32" />
              <Skeleton className="h-64" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stats = {
    totalPolls: history.totalCreated,
    totalVotes: history.totalVotes,
    avgVotesPerPoll: history.totalCreated > 0 ? Math.round(history.createdPolls.reduce((acc, poll) => acc + poll.votes_count, 0) / history.totalCreated) : 0,
    totalLikes: history.createdPolls.reduce((acc, poll) => acc + poll.likes_count, 0),
    totalComments: history.createdPolls.reduce((acc, poll) => acc + poll.comments_count, 0),
    engagementRate: history.totalCreated > 0 ? Math.round(((history.createdPolls.reduce((acc, poll) => acc + poll.likes_count + poll.comments_count, 0) / history.totalCreated) * 100)) : 0
  };

  const achievements = [
    { 
      id: 1, 
      name: 'Creador Activo', 
      description: 'Creó más de 10 encuestas', 
      icon: Trophy, 
      unlocked: stats.totalPolls >= 10,
      progress: Math.min(stats.totalPolls, 10)
    },
    { 
      id: 2, 
      name: 'Votante Comprometido', 
      description: 'Votó en más de 50 encuestas', 
      icon: Vote, 
      unlocked: stats.totalVotes >= 50,
      progress: Math.min(stats.totalVotes, 50)
    },
    { 
      id: 3, 
      name: 'Influencer', 
      description: 'Recibió más de 100 likes', 
      icon: Heart, 
      unlocked: stats.totalLikes >= 100,
      progress: Math.min(stats.totalLikes, 100)
    },
    { 
      id: 4, 
      name: 'Conversador', 
      description: 'Generó más de 25 comentarios', 
      icon: MessageCircle, 
      unlocked: stats.totalComments >= 25,
      progress: Math.min(stats.totalComments, 25)
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto px-4 py-6">
        {/* Header with back button */}
        <div className="flex items-center gap-4 mb-6">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Volver
          </Button>
          <h1 className="text-2xl font-bold">Perfil de Usuario</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Profile Info */}
          <div className="lg:col-span-1 space-y-6">
            {/* Profile Card */}
            <Card className="glass-card">
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  <Avatar className="w-24 h-24 mx-auto">
                    <AvatarImage src={displayProfile?.avatar_url} />
                    <AvatarFallback className="text-xl">
                      {displayProfile?.display_name?.charAt(0) || displayProfile?.username?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-xl font-bold">
                        {displayProfile?.display_name || displayProfile?.username}
                      </h2>
                      {displayProfile?.is_verified && (
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                          <Star className="w-3 h-3 mr-1" />
                          Verificado
                        </Badge>
                      )}
                    </div>
                    
                    <p className="text-sm text-muted-foreground">
                      @{displayProfile?.username}
                    </p>
                    
                    {displayProfile?.bio && (
                      <p className="text-sm text-muted-foreground mt-3 px-2">
                        {displayProfile.bio}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Miembro desde {new Date().getFullYear()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Estadísticas Rápidas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {stats.totalPolls}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Encuestas Creadas
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {stats.totalVotes}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Votos Emitidos
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {stats.totalLikes}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Likes Recibidos
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {stats.engagementRate}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Engagement
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Main Content */}
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">General</TabsTrigger>
                <TabsTrigger value="polls">Encuestas</TabsTrigger>
                <TabsTrigger value="activity">Actividad</TabsTrigger>
                <TabsTrigger value="achievements">Logros</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                {/* Detailed Stats */}
                <Card className="glass-card">
                  <CardHeader>
                    <CardTitle>Estadísticas Detalladas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Promedio de votos por encuesta</span>
                          <span className="text-sm font-bold">{stats.avgVotesPerPoll}</span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Total de comentarios generados</span>
                          <span className="text-sm font-bold">{stats.totalComments}</span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Tasa de engagement</span>
                          <span className="text-sm font-bold">{stats.engagementRate}%</span>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Actividad de creación</span>
                            <span>{stats.totalPolls}/50</span>
                          </div>
                          <Progress value={(stats.totalPolls / 50) * 100} className="h-2" />
                        </div>
                        
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Participación en votaciones</span>
                            <span>{stats.totalVotes}/100</span>
                          </div>
                          <Progress value={(stats.totalVotes / 100) * 100} className="h-2" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Activity Preview */}
                <Card className="glass-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      Actividad Reciente
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {history.createdPolls.slice(0, 3).map((poll) => (
                      <div key={poll.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{poll.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {poll.votes_count} votos
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {poll.likes_count} likes
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Polls Tab */}
              <TabsContent value="polls" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Mis Encuestas ({history.totalCreated})</h3>
                </div>
                
                {history.createdPolls.length === 0 ? (
                  <Card className="glass-card">
                    <CardContent className="p-8 text-center">
                      <Trophy className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        Aún no has creado ninguna encuesta
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {history.createdPolls.map((poll) => (
                      poll.type === 'versus' ? (
                        <VersusCard
                          key={poll.id}
                          poll={poll}
                          onVote={() => {}}
                          onLike={() => {}}
                          onComment={() => {}}
                          onShare={() => {}}
                        />
                      ) : (
                        <PollCard
                          key={poll.id}
                          poll={poll}
                          onVote={() => {}}
                          onLike={() => {}}
                          onComment={() => {}}
                          onShare={() => {}}
                        />
                      )
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Activity Tab */}
              <TabsContent value="activity" className="space-y-4">
                <h3 className="text-lg font-semibold">Historial de Votaciones ({history.totalVotes})</h3>
                
                {history.votedPolls.length === 0 ? (
                  <Card className="glass-card">
                    <CardContent className="p-8 text-center">
                      <Vote className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        Aún no has votado en ninguna encuesta
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {history.votedPolls.map((poll) => (
                      poll.type === 'versus' ? (
                        <VersusCard
                          key={poll.id}
                          poll={poll}
                          onVote={() => {}}
                          onLike={() => {}}
                          onComment={() => {}}
                          onShare={() => {}}
                        />
                      ) : (
                        <PollCard
                          key={poll.id}
                          poll={poll}
                          onVote={() => {}}
                          onLike={() => {}}
                          onComment={() => {}}
                          onShare={() => {}}
                        />
                      )
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Achievements Tab */}
              <TabsContent value="achievements" className="space-y-4">
                <h3 className="text-lg font-semibold">Logros y Badges</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {achievements.map((achievement) => (
                    <Card key={achievement.id} className={`glass-card transition-all ${achievement.unlocked ? 'border-primary/50 bg-primary/5' : 'opacity-60'}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${achievement.unlocked ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                            <achievement.icon className="w-5 h-5" />
                          </div>
                          
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{achievement.name}</h4>
                              {achievement.unlocked && (
                                <Badge variant="secondary" className="text-xs">
                                  Desbloqueado
                                </Badge>
                              )}
                            </div>
                            
                            <p className="text-sm text-muted-foreground">
                              {achievement.description}
                            </p>
                            
                            {!achievement.unlocked && (
                              <div className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span>Progreso</span>
                                  <span>{achievement.progress}/10</span>
                                </div>
                                <Progress 
                                  value={(achievement.progress / 10) * 100} 
                                  className="h-1.5" 
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}