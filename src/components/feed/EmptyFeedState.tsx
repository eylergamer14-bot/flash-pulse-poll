import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Users, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';

interface EmptyFeedStateProps {
  onCreateClick: () => void;
  type?: 'empty' | 'error' | 'no-results';
  onRetry?: () => void;
  message?: string;
}

export function EmptyFeedState({ 
  onCreateClick, 
  type = 'empty', 
  onRetry, 
  message 
}: EmptyFeedStateProps) {
  
  if (type === 'error') {
    return (
      <div className="space-y-6 py-8">
        <Card className="glass-card text-center">
          <CardHeader>
            <CardTitle className="flex items-center justify-center space-x-2 text-destructive">
              <AlertCircle className="w-6 h-6" />
              <span>Error al cargar contenido</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              {message || 'No pudimos cargar las encuestas. Por favor, inténtalo de nuevo.'}
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {onRetry && (
                <Button 
                  onClick={onRetry} 
                  variant="outline"
                  className="flex items-center space-x-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Reintentar</span>
                </Button>
              )}
              <Button 
                onClick={onCreateClick} 
                className="flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Crear Encuesta</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (type === 'no-results') {
    return (
      <div className="space-y-6 py-8">
        <Card className="glass-card text-center">
          <CardHeader>
            <CardTitle className="flex items-center justify-center space-x-2">
              <Sparkles className="w-6 h-6 text-muted-foreground" />
              <span>No hay resultados</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              {message || 'No encontramos encuestas que coincidan con tu búsqueda.'}
            </p>
            
            <Button 
              onClick={onCreateClick} 
              className="flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Crear Nueva Encuesta</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  return (
    <div className="space-y-6 py-8">
      <Card className="glass-card text-center">
        <CardHeader>
          <CardTitle className="flex items-center justify-center space-x-2">
            <Sparkles className="w-6 h-6 text-primary" />
            <span>¡Bienvenido a FlashPolls!</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Parece que aún no hay encuestas en tu feed. ¡Sé el primero en crear contenido increíble!
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              onClick={onCreateClick} 
              className="flex items-center space-x-2"
              size="lg"
            >
              <Plus className="w-5 h-5" />
              <span>Crear Primera Encuesta</span>
            </Button>
          </div>

          <div className="pt-4">
            <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4" />
              <span>¡Únete a miles de usuarios creando contenido viral!</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Feature highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-2">
              <Plus className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-semibold mb-1">Crea Encuestas</h3>
            <p className="text-sm text-muted-foreground">
              Diseña encuestas atractivas con imágenes y opciones múltiples
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-2">
              <Users className="w-5 h-5 text-accent-foreground" />
            </div>
            <h3 className="font-semibold mb-1">Conecta</h3>
            <p className="text-sm text-muted-foreground">
              Interactúa con la comunidad votando y comentando
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-2">
              <Sparkles className="w-5 h-5 text-secondary-foreground" />
            </div>
            <h3 className="font-semibold mb-1">Descubre</h3>
            <p className="text-sm text-muted-foreground">
              Explora tendencias y opiniones de todo el mundo
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}