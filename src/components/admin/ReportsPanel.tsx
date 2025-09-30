import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Flag, CheckCircle, XCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface Report {
  id: string;
  poll_id?: string;
  comment_id?: string;
  profile_id?: string;
  report_reason: string;
  report_description?: string;
  status: string;
  created_at: string;
  reporter_id?: string;
  reported_user_id?: string;
  // Datos del contenido reportado
  poll_title?: string;
  poll_description?: string;
  comment_content?: string;
  // Datos del usuario reportado
  reported_username?: string;
  reported_user_email?: string;
  reported_user_ban_count?: number;
}

export function ReportsPanel() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchReports = async (status?: string) => {
    try {
      let query = supabase
        .from('content_reports')
        .select(`
          *,
          polls (id, title, description, user_id),
          comments (id, content, user_id, poll_id),
          profiles!content_reports_profile_id_fkey (user_id, username, display_name),
          reported_user:profiles!content_reports_reported_user_id_fkey (username)
        `)
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching reports:', error);
        return;
      }

      // Enriquecer datos con historial de bans usando los nuevos JOINs
      const enrichedReports = await Promise.all(
        (data || []).map(async (report: any) => {
          let banCount = 0;
          if (report.reported_user_id) {
            const { count } = await supabase
              .from('user_ban_history')
              .select('*', { count: 'exact', head: true })
              .eq('user_id', report.reported_user_id);
            banCount = count || 0;
          }

          return {
            ...report,
            poll_title: report.polls?.title,
            poll_description: report.polls?.description,
            comment_content: report.comments?.content,
            profile_username: report.profiles?.username,
            reported_username: report.reported_user?.username,
            reported_user_ban_count: banCount
          };
        })
      );

      setReports(enrichedReports);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateReportStatus = async (reportId: string, newStatus: string, notes?: string) => {
    try {
      const { error } = await supabase
        .from('content_reports')
        .update({
          status: newStatus,
          moderator_id: user?.id,
          moderator_notes: notes,
          updated_at: new Date().toISOString()
        })
        .eq('id', reportId);

      if (error) {
        console.error('Error updating report:', error);
        toast({
          title: "Error",
          description: "No se pudo actualizar el reporte",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Reporte actualizado",
        description: `El reporte ha sido marcado como ${newStatus}`,
      });

      // Refresh the reports
      fetchReports(activeTab === 'all' ? undefined : activeTab);
    } catch (error) {
      console.error('Error updating report:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el reporte",
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'dismissed':
        return <XCircle className="h-4 w-4 text-gray-500" />;
      default:
        return <Flag className="h-4 w-4 text-blue-500" />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'destructive';
      case 'resolved':
        return 'default';
      case 'dismissed':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  useEffect(() => {
    fetchReports(activeTab === 'all' ? undefined : activeTab);
  }, [activeTab]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-muted rounded"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flag className="h-5 w-5" />
          Panel de Reportes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pending">Pendientes</TabsTrigger>
            <TabsTrigger value="reviewed">Revisados</TabsTrigger>
            <TabsTrigger value="resolved">Resueltos</TabsTrigger>
            <TabsTrigger value="all">Todos</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-4">
            {reports.length === 0 ? (
              <Alert>
                <Flag className="h-4 w-4" />
                <AlertDescription>
                  No hay reportes en esta categoría.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <Card key={report.id} className="border-l-4 border-l-destructive">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(report.status)}
                          <Badge variant={getStatusVariant(report.status)}>
                            {report.status}
                          </Badge>
                          <Badge variant="outline">
                            {report.poll_id ? 'poll' : report.comment_id ? 'comment' : 'profile'}
                          </Badge>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {new Date(report.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="space-y-3 mb-4">
                        <div>
                          <p className="font-medium text-sm text-muted-foreground">Motivo del reporte:</p>
                          <p className="font-semibold">{report.report_reason}</p>
                          {report.report_description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {report.report_description}
                            </p>
                          )}
                        </div>

                        {/* Contenido reportado */}
                        {report.poll_title && (
                          <div className="p-3 bg-secondary/30 rounded-lg">
                            <p className="font-medium text-sm text-muted-foreground mb-1">Poll reportado:</p>
                            <p className="font-semibold">{report.poll_title}</p>
                            {report.poll_description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {report.poll_description}
                              </p>
                            )}
                          </div>
                        )}

                        {report.comment_content && (
                          <div className="p-3 bg-secondary/30 rounded-lg">
                            <p className="font-medium text-sm text-muted-foreground mb-1">Comentario reportado:</p>
                            <p className="text-sm">{report.comment_content}</p>
                          </div>
                        )}

                        {/* Usuario reportado */}
                        {report.reported_username && (
                          <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                            <p className="font-medium text-sm text-muted-foreground mb-1">Usuario reportado:</p>
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-semibold">@{report.reported_username}</p>
                                <p className="text-xs text-muted-foreground">{report.reported_user_email}</p>
                              </div>
                              {report.reported_user_ban_count !== undefined && report.reported_user_ban_count > 0 && (
                                <Badge variant="destructive">
                                  {report.reported_user_ban_count} ban{report.reported_user_ban_count > 1 ? 's' : ''} previo{report.reported_user_ban_count > 1 ? 's' : ''}
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {report.status === 'pending' && (
                        <div className="flex gap-2 flex-wrap">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => updateReportStatus(report.id, 'resolved')}
                          >
                            ✓ Resolver
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateReportStatus(report.id, 'dismissed')}
                          >
                            ✗ Descartar
                          </Button>
                          {(report.poll_id || report.comment_id) && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={async () => {
                                if (window.confirm('¿Eliminar este contenido?')) {
                                  const table = report.poll_id ? 'polls' : 'comments';
                                  const contentId = report.poll_id || report.comment_id;
                                  await supabase.from(table).delete().eq('id', contentId);
                                  updateReportStatus(report.id, 'resolved', 'Contenido eliminado');
                                }
                              }}
                            >
                              🗑️ Eliminar Contenido
                            </Button>
                          )}
                          {report.reported_user_id && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={async () => {
                                if (window.confirm('¿Suspender a este usuario temporalmente?')) {
                                  await supabase.rpc('ban_user', {
                                    target_user_id: report.reported_user_id,
                                    ban_duration: 'temporary',
                                    ban_reason: `Reportado: ${report.report_reason}`
                                  });
                                  updateReportStatus(report.id, 'resolved', 'Usuario suspendido');
                                }
                              }}
                            >
                              🚫 Suspender Usuario
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}