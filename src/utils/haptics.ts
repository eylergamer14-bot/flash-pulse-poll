/**
 * Haptic Feedback Utilities for Mobile Interactions
 * Provides subtle vibration feedback for enhanced UX
 */

type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning';

interface HapticOptions {
  duration?: number;
  intensity?: number;
}

/**
 * Check if vibration API is supported
 */
export const isHapticsSupported = (): boolean => {
  return 'vibrate' in navigator;
};

/**
 * Trigger haptic feedback based on interaction type
 */
export const triggerHaptic = (type: HapticType = 'light', options?: HapticOptions): void => {
  if (!isHapticsSupported()) return;

  const patterns: Record<HapticType, number | number[]> = {
    light: 10,
    medium: 20,
    heavy: 30,
    success: [10, 50, 10],
    error: [20, 100, 20, 100, 20],
    warning: [15, 80, 15]
  };

  try {
    const pattern = patterns[type];
    if (options?.duration) {
      navigator.vibrate(options.duration);
    } else {
      navigator.vibrate(pattern);
    }
  } catch (error) {
    // Silently fail if vibration fails
    console.debug('Haptic feedback not available:', error);
  }
};

/**
 * Specific haptic feedback for common interactions
 */
export const haptics = {
  // Button presses
  buttonPress: () => triggerHaptic('light'),
  
  // Navigation
  tabSwitch: () => triggerHaptic('medium'),
  
  // Voting actions
  vote: () => triggerHaptic('medium'),
  
  // Like/Unlike
  like: () => triggerHaptic('light'),
  
  // Success feedback
  success: () => triggerHaptic('success'),
  
  // Error feedback
  error: () => triggerHaptic('error'),
  
  // Warning feedback
  warning: () => triggerHaptic('warning'),
  
  // Modal/drawer open
  modalOpen: () => triggerHaptic('light'),
  
  // Pull to refresh
  refresh: () => triggerHaptic('medium'),
  
  // Long press
  longPress: () => triggerHaptic('heavy'),
  
  // Selection
  select: () => triggerHaptic('light'),
};
