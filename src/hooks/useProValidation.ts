import { useSubscription } from './useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export interface ProValidationResult {
  canAccess: boolean;
  reason?: string;
  action?: () => void;
}

export function useProValidation() {
  const { user } = useAuth();
  const { isPro, hasFeature, currentPlan } = useSubscription();
  const navigate = useNavigate();

  const validateProAccess = (feature?: string): ProValidationResult => {
    if (!user) {
      return {
        canAccess: false,
        reason: 'Debes iniciar sesión',
        action: () => toast.error('Debes iniciar sesión para acceder a esta función')
      };
    }

    if (isPro) {
      return { canAccess: true };
    }

    if (feature && hasFeature(feature)) {
      return { canAccess: true };
    }

    return {
      canAccess: false,
      reason: 'Función disponible solo para usuarios Pro',
      action: () => {
        toast.error('Esta función requiere una suscripción Pro', {
          description: 'Actualiza tu plan para acceder a todas las funciones premium',
          action: {
            label: 'Ver Planes',
            onClick: () => navigate('/subscription')
          }
        });
      }
    };
  };

  const validateRayoAIAccess = (): ProValidationResult => {
    return validateProAccess('Rayo AI ilimitado');
  };

  const validateAdvancedAnalytics = (): ProValidationResult => {
    return validateProAccess('Análisis avanzados');
  };

  const validateUnlimitedPolls = (): ProValidationResult => {
    return validateProAccess('Encuestas ilimitadas');
  };

  const withProValidation = <T extends any[]>(
    callback: (...args: T) => void,
    feature?: string
  ) => {
    return (...args: T) => {
      const validation = validateProAccess(feature);
      
      if (!validation.canAccess) {
        if (validation.action) {
          validation.action();
        }
        return;
      }
      
      callback(...args);
    };
  };

  return {
    isPro,
    currentPlan,
    hasFeature,
    validateProAccess,
    validateRayoAIAccess,
    validateAdvancedAnalytics,
    validateUnlimitedPolls,
    withProValidation,
  };
}