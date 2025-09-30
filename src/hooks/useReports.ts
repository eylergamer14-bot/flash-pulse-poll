import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ReportData {
  poll_id?: string;
  comment_id?: string;
  profile_id?: string;
  pollId?: string;      // Backward compatibility
  commentId?: string;   // Backward compatibility
  profileId?: string;   // Backward compatibility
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
      // Support both new (poll_id) and old (pollId) formats
      const poll_id = reportData.poll_id || reportData.pollId;
      const comment_id = reportData.comment_id || reportData.commentId;
      const profile_id = reportData.profile_id || reportData.profileId;

      const { error } = await supabase
        .from('content_reports')
        .insert({
          reporter_id: user.id,
          reported_user_id: reportData.reportedUserId,
          poll_id: poll_id || null,
          comment_id: comment_id || null,
          profile_id: profile_id || null,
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
