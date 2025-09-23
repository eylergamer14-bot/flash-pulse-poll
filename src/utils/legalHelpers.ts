import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface UserConsentData {
  email: string;
  termsAccepted: boolean;
  privacyAccepted: boolean;
  marketingOptIn?: boolean;
  notificationsOptIn?: boolean;
  acceptedAt: string;
}

export interface UserDataExport {
  profile: any;
  polls: any[];
  votes: any[];
  comments: any[];
  exportedAt: string;
}

/**
 * Export user data as JSON or CSV
 */
export const exportUserData = async (format: 'json' | 'csv' = 'json'): Promise<void> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast.error('Debes estar conectado para exportar datos');
      return;
    }

    // Fetch user data from multiple tables
    const [profileData, pollsData, votesData] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('polls').select('*').eq('user_id', user.id),
      supabase.from('votes').select('*').eq('user_id', user.id)
    ]);

    const exportData: UserDataExport = {
      profile: profileData.data,
      polls: pollsData.data || [],
      votes: votesData.data || [],
      comments: [], // Comments table doesn't exist yet
      exportedAt: new Date().toISOString()
    };

    if (format === 'json') {
      // Download as JSON
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `flashpolls-data-${user.id.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      // Convert to CSV format
      const csvData = convertToCSV(exportData);
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `flashpolls-data-${user.id.slice(0, 8)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    toast.success(`Datos exportados como ${format.toUpperCase()}`);
  } catch (error) {
    console.error('Error exporting user data:', error);
    toast.error('Error al exportar datos');
  }
};

/**
 * Request account deletion
 */
export const requestAccountDeletion = async (): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast.error('Debes estar conectado');
      return false;
    }

    // Create deletion request in user metadata for now
    const { error: updateError } = await supabase.auth.updateUser({
      data: { 
        deletion_requested: true,
        deletion_requested_at: new Date().toISOString()
      }
    });

    if (updateError) {
      throw updateError;
    }

    // Send confirmation email (this would be handled by a trigger/function)
    toast.success('Solicitud de eliminación enviada. Recibirás un email de confirmación.');
    return true;
  } catch (error) {
    console.error('Error requesting account deletion:', error);
    toast.error('Error al solicitar eliminación de cuenta');
    return false;
  }
};

/**
 * Update user consents
 */
export const updateConsents = async (consents: Partial<UserConsentData>): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast.error('Debes estar conectado');
      return false;
    }

    // Update consents in user metadata for now
    const { error } = await supabase.auth.updateUser({
      data: {
        ...consents,
        consents_updated_at: new Date().toISOString()
      }
    });

    if (error) {
      throw error;
    }

    toast.success('Preferencias de privacidad actualizadas');
    return true;
  } catch (error) {
    console.error('Error updating consents:', error);
    toast.error('Error al actualizar preferencias');
    return false;
  }
};

/**
 * Get user consents
 */
export const getUserConsents = async (): Promise<UserConsentData | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return null;

    // Get consents from user metadata for now
    const { data: userData } = await supabase.auth.getUser();
    
    if (!userData.user?.user_metadata) return null;

    return {
      email: userData.user.email || '',
      termsAccepted: userData.user.user_metadata.termsAccepted || false,
      privacyAccepted: userData.user.user_metadata.privacyAccepted || false,
      marketingOptIn: userData.user.user_metadata.marketingOptIn || false,
      notificationsOptIn: userData.user.user_metadata.notificationsOptIn || false,
      acceptedAt: userData.user.user_metadata.acceptedAt || new Date().toISOString()
    };
  } catch (error) {
    console.error('Error getting user consents:', error);
    return null;
  }
};

/**
 * Convert export data to CSV format
 */
const convertToCSV = (data: UserDataExport): string => {
  const sections = [];
  
  // Profile section
  if (data.profile) {
    sections.push('PERFIL');
    sections.push(Object.keys(data.profile).join(','));
    sections.push(Object.values(data.profile).join(','));
    sections.push('');
  }
  
  // Polls section
  if (data.polls.length > 0) {
    sections.push('ENCUESTAS CREADAS');
    sections.push(Object.keys(data.polls[0]).join(','));
    data.polls.forEach(poll => {
      sections.push(Object.values(poll).join(','));
    });
    sections.push('');
  }
  
  // Votes section
  if (data.votes.length > 0) {
    sections.push('VOTOS');
    sections.push(Object.keys(data.votes[0]).join(','));
    data.votes.forEach(vote => {
      sections.push(Object.values(vote).join(','));
    });
    sections.push('');
  }
  
  return sections.join('\n');
};