import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { UserProfileSkeleton } from '@/components/ui/skeletons';
import { ArrowLeft, MapPin, Calendar, Trophy, BarChart3, Heart, MessageCircle, Users, Crown, Camera } from 'lucide-react';
import { useProVerification } from '@/hooks/useProVerification';
import { MessagesModal } from '@/components/messages/MessagesModal';
import { FollowersModal } from '@/components/profile/FollowersModal';
import { PollCard } from '@/components/feed/PollCard';
import { VersusCard } from '@/components/feed/VersusCard';
import { useUserProfile } from '@/hooks/useUserProfile';
import { usePolls } from '@/hooks/usePolls';
import { useFollows } from '@/hooks/useFollows';
import { useIsMobile } from '@/hooks/use-mobile';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ImageUploadButton } from '@/components/ui/image-upload-button';
import { supabase } from '@/integrations/supabase/client';

export default function UserProfile() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user, isGuest } = useAuth();
  const isMobile = useIsMobile();
  const { isProVerified, verificationText, verificationBadgeVariant } = useProVerification();
  const [activeTab, setActiveTab] = useState("polls");
  const [showMessages, setShowMessages] = useState(false);
  const [showFollowers, setShowFollowers] = useState(false);
  const [followersModalTab, setFollowersModalTab] = useState<'followers' | 'following'>('followers');
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);

  const { 
    profile, 
    userPolls, 
    userStats, 
    isLoading, 
    error,
    isOwnProfile,
    refetch: refetchProfile
  } = useUserProfile(username);
  
  const { vote, like } = usePolls();
  
  // Hook for follow/unfollow functionality
  const { 
    stats: followStats, 
    loading: followLoading, 
    toggleFollow 
  } = useFollows(profile?.user_id);

  if (isLoading) {
    return (
      <div className={`min-h-[100dvh] bg-background ${isMobile ? 'pt-16 pb-20' : ''}`}>
        <div className="max-w-4xl mx-auto p-3 md:p-4">
          <UserProfileSkeleton />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className={`min-h-[100dvh] bg-background ${isMobile ? 'pt-16 pb-20' : ''}`}>
        <div className="max-w-4xl mx-auto p-3 md:p-4">
          <Card className="glass-card">
            <CardContent className="pt-6 text-center">
              <h2 className="text-lg md:text-xl font-semibold mb-2">Usuario no encontrado</h2>
              <p className="text-sm md:text-base text-muted-foreground mb-4">
                El perfil que buscas no existe o no está disponible.
              </p>
              <Button onClick={() => navigate('/')} className="w-full sm:w-auto">
                Volver al inicio
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const handleAvatarUpdate = async (url: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('user_id', user?.id);
      
      if (error) throw error;
      
      toast.success('Avatar actualizado correctamente');
      refetchProfile();
      setIsEditingAvatar(false);
    } catch (error) {
      toast.error('Error al actualizar el avatar');
      console.error(error);
    }
  };

  const handleAvatarRemove = async () => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('user_id', user?.id);
      
      if (error) throw error;
      
      toast.success('Avatar eliminado');
      refetchProfile();
      setIsEditingAvatar(false);
    } catch (error) {
      toast.error('Error al eliminar el avatar');
      console.error(error);
    }
  };

  const achievements = [
    {
      id: 'first_poll',
      name: 'Primera Encuesta',
      description: 'Creaste tu primera encuesta',
      icon: '🎯',
      unlocked: userStats.polls_created > 0
    },
    {
      id: 'poll_master',
      name: 'Maestro de Encuestas',
      description: 'Creaste 10 encuestas',
      icon: '🏆',
      unlocked: userStats.polls_created >= 10
    },
    {
      id: 'voter',
      name: 'Votante Activo',
      description: 'Votaste en 50 encuestas',
      icon: '🗳️',
      unlocked: userStats.votes_given >= 50
    },
    {
      id: 'popular',
      name: 'Popular',
      description: 'Recibiste 100 likes',
      icon: '❤️',
      unlocked: userStats.likes_received >= 100
    }
  ];

  return (
    <div className={`min-h-[100dvh] bg-background ${isMobile ? 'pt-16 pb-20' : ''}`}>
      {/* Header */}
      <div className={`border-b bg-card/50 backdrop-blur-sm sticky ${isMobile ? 'top-16' : 'top-0'} z-10`}>
        <div className="max-w-4xl mx-auto px-3 md:px-4 py-3 md:py-4">
          <div className="flex items-center gap-2 md:gap-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(-1)}
              className="shrink-0"
            >
              <ArrowLeft className="w-4 h-4 mr-1 md:mr-2" />
              <span className="hidden sm:inline">Volver</span>
            </Button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl md:text-2xl font-bold truncate">
                Perfil de {profile.display_name || profile.username}
              </h1>
              {isOwnProfile && (
                <p className="text-xs md:text-sm text-muted-foreground">
                  Este es tu perfil público
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-3 md:p-4 space-y-4 md:space-y-6">
        {/* Profile Card */}
        <Card className="glass-card">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4 md:gap-6">
              {/* Avatar */}
              <div className="flex justify-center md:justify-start">
                {isOwnProfile ? (
                  <div className="relative group">
                    <Avatar className="h-20 w-20 sm:h-24 sm:w-24 ring-2 ring-primary/20">
                      <AvatarImage 
                        src={profile.avatar_url} 
                        alt={profile.display_name || profile.username}
                        loading="lazy"
                      />
                      <AvatarFallback className="text-xl sm:text-2xl font-bold bg-primary/10">
                        {(profile.display_name || profile.username).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    
                    {/* Overlay con botón de cambiar */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 
                                  transition-opacity rounded-full flex items-center justify-center cursor-pointer"
                         onClick={() => setIsEditingAvatar(true)}>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="text-white hover:text-white hover:bg-white/20"
                      >
                        <Camera className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Avatar className="h-20 w-20 sm:h-24 sm:w-24 ring-2 ring-primary/20">
                    <AvatarImage 
                      src={profile.avatar_url} 
                      alt={profile.display_name || profile.username}
                      loading="lazy"
                    />
                    <AvatarFallback className="text-xl sm:text-2xl font-bold bg-primary/10">
                      {(profile.display_name || profile.username).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                  <h2 className="text-2xl font-bold">
                    {profile.display_name || profile.username}
                  </h2>
                  {profile.is_verified && verificationText && (
                    <Badge variant={verificationBadgeVariant} className="w-fit mx-auto md:mx-0 flex items-center gap-1">
                      {isProVerified ? (
                        <Crown className="w-3 h-3" />
                      ) : (
                        <span>✓</span>
                      )}
                      {verificationText}
                    </Badge>
                  )}
                </div>

                <p className="text-muted-foreground mb-2">@{profile.username}</p>

                {profile.bio && (
                  <p className="text-sm mb-4">{profile.bio}</p>
                )}

                <div className="flex items-center justify-center md:justify-start gap-4 text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Se unió {format(new Date(profile.created_at), 'MMMM yyyy', { locale: es })}
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="flex justify-center md:justify-start gap-4 md:gap-6 lg:gap-8 text-sm">
                  <div className="text-center min-w-0">
                    <div className="font-bold text-lg md:text-xl lg:text-2xl">{userStats.polls_created}</div>
                    <div className="text-muted-foreground text-xs md:text-sm">Encuestas</div>
                  </div>
                  <button 
                    className="text-center hover:bg-muted/50 rounded-lg p-1 md:p-2 transition-colors min-w-0"
                    onClick={() => {
                      setFollowersModalTab('followers');
                      setShowFollowers(true);
                    }}
                  >
                    <div className="font-bold text-lg md:text-xl lg:text-2xl">{followStats.followersCount}</div>
                    <div className="text-muted-foreground text-xs md:text-sm">Seguidores</div>
                  </button>
                  <button 
                    className="text-center hover:bg-muted/50 rounded-lg p-1 md:p-2 transition-colors min-w-0"
                    onClick={() => {
                      setFollowersModalTab('following');
                      setShowFollowers(true);
                    }}
                  >
                    <div className="font-bold text-lg md:text-xl lg:text-2xl">{followStats.followingCount}</div>
                    <div className="text-muted-foreground text-xs md:text-sm">Siguiendo</div>
                  </button>
                  <div className="text-center min-w-0">
                    <div className="font-bold text-lg md:text-xl lg:text-2xl">{userStats.likes_received}</div>
                    <div className="text-muted-foreground text-xs md:text-sm">Likes</div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 md:min-w-[140px]">
                {isOwnProfile ? (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => navigate('/settings')}
                    className="w-full"
                  >
                    Editar perfil
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2">
                    {/* Follow/Unfollow Button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div>
                          <Button 
                            variant={followStats.isFollowing ? "outline" : "default"}
                            size="sm"
                            onClick={() => {
                              if (isGuest) {
                                toast.error('Debes registrarte para seguir usuarios');
                              } else {
                                toggleFollow();
                              }
                            }}
                            disabled={followLoading || isGuest}
                            className="flex items-center gap-2 w-full"
                          >
                            <Users className="h-3 w-3 md:h-4 md:w-4" />
                            <span className="text-xs md:text-sm">
                              {followLoading ? 'Cargando...' : followStats.isFollowing ? 'Siguiendo' : 'Seguir'}
                            </span>
                          </Button>
                        </div>
                      </TooltipTrigger>
                      {isGuest && (
                        <TooltipContent>
                          <p>Regístrate para seguir a otros usuarios</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                    
                    {/* Message Button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              if (isGuest) {
                                toast.error('Debes registrarte para enviar mensajes');
                              } else {
                                setShowMessages(true);
                              }
                            }}
                            disabled={isGuest}
                            className="flex items-center gap-2 w-full"
                          >
                            <MessageCircle className="h-3 w-3 md:h-4 md:w-4" />
                            <span className="text-xs md:text-sm">Mensaje</span>
                          </Button>
                        </div>
                      </TooltipTrigger>
                      {isGuest && (
                        <TooltipContent>
                          <p>Regístrate para enviar mensajes</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 glass-card h-12 md:h-14 p-1">
            <TabsTrigger value="polls" className="flex items-center gap-1 md:gap-2 h-full text-xs md:text-sm font-medium">
              <BarChart3 className="h-4 w-4 md:h-5 md:w-5" />
              <span className="hidden sm:inline">Encuestas</span>
              <span className="sm:hidden">📊</span>
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-1 md:gap-2 h-full text-xs md:text-sm font-medium">
              <Trophy className="h-4 w-4 md:h-5 md:w-5" />
              <span className="hidden sm:inline">Estadísticas</span>
              <span className="sm:hidden">📈</span>
            </TabsTrigger>
            <TabsTrigger value="achievements" className="flex items-center gap-1 md:gap-2 h-full text-xs md:text-sm font-medium">
              <Trophy className="h-4 w-4 md:h-5 md:w-5" />
              <span className="hidden sm:inline">Logros</span>
              <span className="sm:hidden">🏆</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center gap-1 md:gap-2 h-full text-xs md:text-sm font-medium">
              <Users className="h-4 w-4 md:h-5 md:w-5" />
              <span className="hidden sm:inline">Actividad</span>
              <span className="sm:hidden">👥</span>
            </TabsTrigger>
          </TabsList>

          {/* Polls Tab */}
          <TabsContent value="polls" className="space-y-6 mt-6">
            <Card className="glass-card">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <BarChart3 className="h-6 w-6" />
                  Encuestas Creadas ({userPolls.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userPolls.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <BarChart3 className="h-16 w-16 mx-auto mb-6 opacity-50" />
                    <p className="text-base">
                      {isOwnProfile 
                        ? 'Aún no has creado ninguna encuesta' 
                        : 'Este usuario no ha creado encuestas aún'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {userPolls.map((poll) => {
                      const handleVote = async (optionId: string) => {
                        try {
                          await vote(poll.id, optionId);
                          toast.success('¡Voto registrado!');
                          refetchProfile();
                        } catch (error) {
                          toast.error('Error al votar');
                        }
                      };

                      const handleLike = async () => {
                        try {
                          await like(poll.id);
                          toast.success(poll.user_like ? 'Like eliminado' : '¡Te gusta esta encuesta!');
                          refetchProfile();
                        } catch (error) {
                          toast.error('Error al dar like');
                        }
                      };

                      const handleComment = () => {
                        refetchProfile();
                      };

                      const handleShare = () => {
                        navigator.clipboard.writeText(`${window.location.origin}/poll/${poll.id}`);
                        toast.success('Link copiado al portapapeles');
                      };

                      const handlePollClick = () => {
                        navigate(`/poll/${poll.id}`);
                      };

                      return poll.type === 'versus' ? (
                        <div key={poll.id} onClick={handlePollClick} className="cursor-pointer">
                          <VersusCard 
                            poll={poll as any}
                            onVote={handleVote}
                            onLike={handleLike}
                            onComment={handleComment}
                            onShare={handleShare}
                            showResults={true}
                          />
                        </div>
                      ) : (
                        <div key={poll.id} onClick={handlePollClick} className="cursor-pointer">
                          <PollCard 
                            poll={poll as any}
                            onVote={handleVote}
                            onLike={handleLike}
                            onComment={handleComment}
                            onShare={handleShare}
                            showResults={true}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="space-y-6 mt-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="glass-card">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-lg">
                    <BarChart3 className="h-6 w-6" />
                    Estadísticas de Creación
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Encuestas creadas:</span>
                    <span className="font-bold text-lg">{userStats.polls_created}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Votos recibidos:</span>
                    <span className="font-bold text-lg">{userStats.votes_received}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Likes recibidos:</span>
                    <span className="font-bold text-lg">{userStats.likes_received}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Comentarios recibidos:</span>
                    <span className="font-bold text-lg">{userStats.comments_received}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-lg">
                    <Users className="h-6 w-6" />
                    Estadísticas de Participación
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Votos dados:</span>
                    <span className="font-bold text-lg">{userStats.votes_given}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Likes dados:</span>
                    <span className="font-bold text-lg">{userStats.likes_given}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-base">Comentarios hechos:</span>
                    <span className="font-bold text-lg">{userStats.comments_made}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Achievements Tab */}
          <TabsContent value="achievements" className="space-y-6 mt-6">
            <Card className="glass-card">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <Trophy className="h-6 w-6" />
                  Logros y Badges
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 sm:grid-cols-2">
                  {achievements.map((achievement) => (
                    <div
                      key={achievement.id}
                      className={`p-5 rounded-lg border transition-colors ${
                        achievement.unlocked
                          ? 'bg-primary/5 border-primary/20'
                          : 'bg-muted/20 border-muted opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <span className="text-3xl shrink-0">{achievement.icon}</span>
                        <div className="flex-1">
                          <h4 className={`font-semibold text-base mb-2 ${
                            achievement.unlocked ? 'text-foreground' : 'text-muted-foreground'
                          }`}>
                            {achievement.name}
                          </h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {achievement.description}
                          </p>
                          {achievement.unlocked && (
                            <Badge variant="secondary" className="mt-3">
                              ✓ Desbloqueado
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-4">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Actividad Reciente
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Función de actividad reciente próximamente</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      <MessagesModal 
        isOpen={showMessages}
        onClose={() => setShowMessages(false)}
        initialRecipientId={!isOwnProfile ? profile?.user_id : undefined}
      />
      
      <FollowersModal
        open={showFollowers}
        onOpenChange={setShowFollowers}
        userId={profile?.user_id || ''}
        username={profile?.username || ''}
        initialTab={followersModalTab}
      />
      
      {/* Avatar Edit Dialog */}
      <Dialog open={isEditingAvatar} onOpenChange={setIsEditingAvatar}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cambiar foto de perfil</DialogTitle>
            <DialogDescription>
              Sube una nueva foto o elimina la actual para volver a tus iniciales
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <ImageUploadButton
              currentImage={profile.avatar_url || undefined}
              onImageUpload={handleAvatarUpdate}
              onImageRemove={handleAvatarRemove}
              placeholder="Subir nueva foto de perfil"
              className="w-full"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}