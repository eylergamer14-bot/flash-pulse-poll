import { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface LegalPageProps {
  title: string;
  lastUpdated: string;
  children: ReactNode;
}

export const LegalPage = ({ title, lastUpdated, children }: LegalPageProps) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] bg-background">
      {/* Header */}
      <div className="glass-nav sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                className="text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver
              </Button>
              
              <div>
                <h1 className="text-xl font-bold">{title}</h1>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  <span>Actualizado: {lastUpdated}</span>
                </div>
              </div>
            </div>
            
            <Badge className="bg-primary/20 text-primary border-primary/30">
              FlashPolls
            </Badge>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-6 py-8 max-w-4xl">
        <Card className="glass-card">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {title}
            </CardTitle>
          </CardHeader>
          <CardContent className="prose prose-slate dark:prose-invert max-w-none">
            {children}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};