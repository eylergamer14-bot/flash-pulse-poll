import { useState, useEffect } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { DesktopTopbar } from '@/components/layout/DesktopTopbar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { GlobalDailySection } from '@/components/feed/GlobalDailySection';
import { NewPollCard } from '@/components/feed/NewPollCard';
import { NewVersusCard } from '@/components/feed/NewVersusCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePolls } from '@/hooks/usePolls';
import { useAuth } from '@/contexts/AuthContext';
import { TrendingUp, Users, Building2, Shield, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

function HomeContent() {
  const [activeTab, setActiveTab] = useState('feed');
  const { polls, globalDaily, loading, vote, like } = usePolls();
  const { isGuest, profile } = useAuth();

  const handleVote = (pollId: string, optionId: string) => {
    vote(pollId, optionId);
  };

  const handleLike = (pollId: string) => {
    like(pollId);
  };

  const handleComment = (pollId: string) => {
    toast.info('Función de comentarios próximamente');
  };

  const handleShare = (pollId: string) => {
    const url = `${window.location.origin}/poll/${pollId}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copiado al portapapeles');
  };

  const handleSearch = (query: string) => {
    console.log('Search:', query);
    toast.info('Búsqueda próximamente');
  };

  const renderFeed = () => {
    return (
      <div className="space-y-6">
        {/* Global Daily Section */}
        {globalDaily && (
          <GlobalDailySection
            poll={globalDaily}
            onVote={(optionId) => handleVote(globalDaily.id, optionId)}
            onLike={() => handleLike(globalDaily.id)}
            onComment={() => handleComment(globalDaily.id)}
            onShare={() => handleShare(globalDaily.id)}
          />
        )}

        {/* Community Feed */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">Feed de la Comunidad</h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : polls.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">
                  No hay encuestas disponibles. ¡Sé el primero en crear una!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {polls.map((poll) => (
                poll.type === 'versus' ? (
                  <NewVersusCard
                    key={poll.id}
                    poll={poll}
                    onVote={(optionId) => handleVote(poll.id, optionId)}
                    onLike={() => handleLike(poll.id)}
                    onComment={() => handleComment(poll.id)}
                    onShare={() => handleShare(poll.id)}
                  />
                ) : (
                  <NewPollCard
                    key={poll.id}
                    poll={poll}
                    onVote={(optionId) => handleVote(poll.id, optionId)}
                    onLike={() => handleLike(poll.id)}
                    onComment={() => handleComment(poll.id)}
                    onShare={() => handleShare(poll.id)}
                  />
                )
              ))}
            </div>
          )}
        </section>
      </div>
    );
  };

  const renderTrending = () => {
    const trendingPolls = polls
      .filter(poll => poll.trending_score > 50)
      .sort((a, b) => b.trending_score - a.trending_score);

    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-6">
          <TrendingUp className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">🔥 Tendencias</h1>
          <Badge className="gradient-brand text-white">
            Hot
          </Badge>
        </div>

        {trendingPolls.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                No hay tendencias en este momento
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {trendingPolls.map((poll) => (
              poll.type === 'versus' ? (
                <NewVersusCard
                  key={poll.id}
                  poll={poll}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                />
              ) : (
                <NewPollCard
                  key={poll.id}
                  poll={poll}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                />
              )
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderBrands = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Building2 className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">🏢 Marcas</h1>
      </div>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Contenido Patrocinado</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Las encuestas patrocinadas por marcas aparecerán aquí.
            ¡Conecta con tus marcas favoritas y participa en sus campañas!
          </p>
        </CardContent>
      </Card>
    </div>
  );

  const renderProfile = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Users className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">👤 Perfil</h1>
      </div>
      {isGuest ? (
        <Card className="glass-card">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground mb-4">
              Estás navegando como invitado. ¡Regístrate para crear encuestas,
              seguir usuarios y desbloquear todas las funciones!
            </p>
            <Button className="gradient-brand">
              Crear Cuenta
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass-card">
          <CardContent className="p-8">
            <p>Contenido del perfil de usuario aquí</p>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const renderAdmin = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Shield className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">⚙️ Panel Admin</h1>
      </div>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Dashboard Administrativo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Panel de administración próximamente...
          </p>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Topbar */}
      <DesktopTopbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSearch={handleSearch}
      />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 pt-24 md:pt-24 pb-24 md:pb-6">
        <div className="max-w-2xl mx-auto">
          {activeTab === 'feed' && renderFeed()}
          {activeTab === 'trending' && renderTrending()}
          {activeTab === 'versus' && renderTrending()} {/* Reuse trending for now */}
          {activeTab === 'map' && renderBrands()} {/* Placeholder */}
          {activeTab === 'brands' && renderBrands()}
          {activeTab === 'profile' && renderProfile()}
          {activeTab === 'admin' && profile?.is_admin && renderAdmin()}
        </div>
      </main>

      {/* Mobile Navigation */}
      <MobileNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </div>
  );
}

export default function NewHome() {
  return (
    <AuthProvider>
      <HomeContent />
    </AuthProvider>
  );
}