import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body_html: string;
  body_text?: string;
  template_variables: any;
  category: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationCampaign {
  id: string;
  name: string;
  campaign_type: string;
  template_id?: string;
  subject?: string;
  message: string;
  target_audience: any;
  status: string;
  scheduled_for?: string;
  started_at?: string;
  completed_at?: string;
  total_recipients: number;
  sent_count: number;
  delivered_count: number;
  opened_count: number;
  clicked_count: number;
  failed_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignStatistics {
  campaign_id: string;
  name: string;
  status: string;
  campaign_type: string;
  total_recipients: number;
  sent_count: number;
  delivered_count: number;
  opened_count: number;
  clicked_count: number;
  failed_count: number;
  delivery_rate: number;
  open_rate: number;
  click_rate: number;
  failure_rate: number;
  created_at: string;
  started_at?: string;
  completed_at?: string;
}

export const useEmailCampaigns = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch email templates
  const fetchTemplates = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las plantillas de email',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, toast]);

  // Fetch campaigns
  const fetchCampaigns = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('notification_campaigns')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCampaigns(data || []);
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las campañas',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, toast]);

  // Create email template
  const createTemplate = async (template: Omit<EmailTemplate, 'id' | 'created_at' | 'updated_at' | 'created_by'>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('email_templates')
        .insert({
          ...template,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setTemplates(prev => [data, ...prev]);
      toast({
        title: 'Éxito',
        description: 'Plantilla de email creada correctamente',
      });

      return data;
    } catch (error) {
      console.error('Error creating template:', error);
      toast({
        title: 'Error',
        description: 'No se pudo crear la plantilla de email',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Update email template
  const updateTemplate = async (id: string, updates: Partial<EmailTemplate>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('email_templates')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setTemplates(prev => prev.map(t => t.id === id ? data : t));
      toast({
        title: 'Éxito',
        description: 'Plantilla actualizada correctamente',
      });

      return data;
    } catch (error) {
      console.error('Error updating template:', error);
      toast({
        title: 'Error',
        description: 'No se pudo actualizar la plantilla',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Delete email template
  const deleteTemplate = async (id: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('email_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTemplates(prev => prev.filter(t => t.id !== id));
      toast({
        title: 'Éxito',
        description: 'Plantilla eliminada correctamente',
      });
    } catch (error) {
      console.error('Error deleting template:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar la plantilla',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Create campaign
  const createCampaign = async (campaign: Omit<NotificationCampaign, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'total_recipients' | 'sent_count' | 'delivered_count' | 'opened_count' | 'clicked_count' | 'failed_count'>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('notification_campaigns')
        .insert({
          ...campaign,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setCampaigns(prev => [data, ...prev]);
      toast({
        title: 'Éxito',
        description: 'Campaña creada correctamente',
      });

      return data;
    } catch (error) {
      console.error('Error creating campaign:', error);
      toast({
        title: 'Error',
        description: 'No se pudo crear la campaña',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Launch campaign
  const launchCampaign = async (campaignId: string) => {
    if (!user) return;

    try {
      const { data, error } = await supabase.rpc('launch_campaign', {
        campaign_uuid: campaignId
      });

      if (error) throw error;

      // Refresh campaigns to get updated status
      await fetchCampaigns();

      const result = data as any;
      toast({
        title: 'Campaña Lanzada',
        description: result.message || 'Campaña lanzada exitosamente',
      });

      return result;
    } catch (error: any) {
      console.error('Error launching campaign:', error);
      toast({
        title: 'Error',
        description: error.message || 'No se pudo lanzar la campaña',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Get campaign statistics
  const getCampaignStats = async (campaignId: string): Promise<CampaignStatistics> => {
    if (!user) throw new Error('Usuario no autenticado');

    try {
      const { data, error } = await supabase.rpc('get_campaign_statistics', {
        campaign_uuid: campaignId
      });

      if (error) throw error;
      return data as unknown as CampaignStatistics;
    } catch (error: any) {
      console.error('Error getting campaign stats:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las estadísticas',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Update campaign
  const updateCampaign = async (id: string, updates: Partial<NotificationCampaign>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('notification_campaigns')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setCampaigns(prev => prev.map(c => c.id === id ? data : c));
      toast({
        title: 'Éxito',
        description: 'Campaña actualizada correctamente',
      });

      return data;
    } catch (error) {
      console.error('Error updating campaign:', error);
      toast({
        title: 'Error',
        description: 'No se pudo actualizar la campaña',
        variant: 'destructive',
      });
      throw error;
    }
  };

  // Delete campaign
  const deleteCampaign = async (id: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notification_campaigns')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setCampaigns(prev => prev.filter(c => c.id !== id));
      toast({
        title: 'Éxito',
        description: 'Campaña eliminada correctamente',
      });
    } catch (error) {
      console.error('Error deleting campaign:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar la campaña',
        variant: 'destructive',
      });
      throw error;
    }
  };

  useEffect(() => {
    if (user) {
      fetchTemplates();
      fetchCampaigns();
    }
  }, [user, fetchTemplates, fetchCampaigns]);

  return {
    templates,
    campaigns,
    isLoading,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    launchCampaign,
    getCampaignStats,
    refetchTemplates: fetchTemplates,
    refetchCampaigns: fetchCampaigns,
  };
};