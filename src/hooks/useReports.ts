import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ReportData {
  contentType: 'poll' | 'comment' | 'profile';
  contentId: string;
  reportedUserId?: string;
  reason: string;
  description?: string;
}

export const useReports = () => {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const submitReport = async (reportData: ReportData) => {
    if (!user) {
      toast({
        title: "Error",
        description: "Debes iniciar sesión para reportar contenido",
        variant: "destructive"
      });
      return false;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('content_reports')
        .insert({
          reporter_id: user.id,
          reported_user_id: reportData.reportedUserId,
          ...(reportData.contentType === 'poll' && { poll_id: reportData.contentId }),
          ...(reportData.contentType === 'comment' && { comment_id: reportData.contentId }),
          ...(reportData.contentType === 'profile' && { profile_id: reportData.contentId }),
          content_type: reportData.contentType,
          content_id: reportData.contentId,
          report_reason: reportData.reason,
          report_description: reportData.description
        });

      if (error) {
        console.error('Error submitting report:', error);
        toast({
          title: "Error",
          description: "No se pudo enviar el reporte. Inténtalo de nuevo.",
          variant: "destructive"
        });
        return false;
      }

      toast({
        title: "Reporte enviado",
        description: "Hemos recibido tu reporte y lo revisaremos pronto.",
      });

      return true;
    } catch (error) {
      console.error('Error submitting report:', error);
      toast({
        title: "Error",
        description: "No se pudo enviar el reporte. Inténtalo de nuevo.",
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    submitReport,
    loading
  };
};