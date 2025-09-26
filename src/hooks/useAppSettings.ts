import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AppSetting {
  id: string;
  setting_key: string;
  setting_value: any;
  category: string;
  description?: string;
  updated_at: string;
}

interface UseAppSettingsReturn {
  settings: Record<string, any>;
  loading: boolean;
  updateSetting: (key: string, value: any) => Promise<void>;
  getSetting: (key: string, defaultValue?: any) => any;
  getSettingsByCategory: (category: string) => Record<string, any>;
}

export const useAppSettings = (): UseAppSettingsReturn => {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*');

      if (error) throw error;

      const settingsMap = data.reduce((acc, setting: AppSetting) => {
        // Parse JSON values, keep primitives as is
        let value = setting.setting_value;
        if (typeof value === 'string') {
          try {
            value = JSON.parse(value);
          } catch {
            // If it's not valid JSON, keep as string
          }
        }
        acc[setting.setting_key] = value;
        return acc;
      }, {} as Record<string, any>);

      setSettings(settingsMap);
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast({
        title: "Error",
        description: "Failed to load system settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key: string, value: any) => {
    try {
      const { error } = await supabase
        .from('app_settings')
        .upsert({
          setting_key: key,
          setting_value: value,
        }, {
          onConflict: 'setting_key'
        });

      if (error) throw error;

      setSettings(prev => ({
        ...prev,
        [key]: value
      }));

      toast({
        title: "Success",
        description: "Setting updated successfully",
      });
    } catch (error) {
      console.error('Error updating setting:', error);
      toast({
        title: "Error",
        description: "Failed to update setting",
        variant: "destructive",
      });
    }
  };

  const getSetting = (key: string, defaultValue: any = null) => {
    return settings[key] !== undefined ? settings[key] : defaultValue;
  };

  const getSettingsByCategory = (category: string): Record<string, any> => {
    // This would need category info from the database
    // For now, return settings that match common category patterns
    const categoryKeys: Record<string, string[]> = {
      limits: ['daily_vote_limit', 'polls_per_user_limit'],
      system: ['maintenance_mode', 'registration_enabled'],
      features: ['global_poll_creation'],
      moderation: ['auto_moderation'],
      security: ['suspicious_activity_threshold', 'session_timeout_hours']
    };

    const keys = categoryKeys[category] || [];
    return keys.reduce((acc, key) => {
      if (settings[key] !== undefined) {
        acc[key] = settings[key];
      }
      return acc;
    }, {} as Record<string, any>);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return {
    settings,
    loading,
    updateSetting,
    getSetting,
    getSettingsByCategory
  };
};
