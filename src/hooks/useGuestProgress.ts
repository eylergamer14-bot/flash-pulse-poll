import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useGuestSession } from './useGuestSession';

interface GuestProgress {
  votesGiven: number;
  pollsViewed: number;
  timeSpent: number; // in minutes
  favoriteCategories: string[];
  engagementScore: number;
  lastVoteTime?: string;
}

const GUEST_PROGRESS_KEY = 'guest_progress';

export function useGuestProgress() {
  const { isGuest } = useAuth();
  const { guestSession } = useGuestSession();
  const [progress, setProgress] = useState<GuestProgress | null>(null);

  const initializeProgress = (): GuestProgress => {
    const stored = localStorage.getItem(GUEST_PROGRESS_KEY);
    
    if (stored) {
      try {
        return JSON.parse(stored) as GuestProgress;
      } catch (error) {
        console.error('Error parsing guest progress:', error);
      }
    }

    return {
      votesGiven: 0,
      pollsViewed: 0,
      timeSpent: 0,
      favoriteCategories: [],
      engagementScore: 0
    };
  };

  const updateProgress = (updates: Partial<GuestProgress>) => {
    if (!isGuest || !progress) return;

    const updatedProgress = {
      ...progress,
      ...updates,
      engagementScore: calculateEngagementScore({
        ...progress,
        ...updates
      })
    };

    setProgress(updatedProgress);
    localStorage.setItem(GUEST_PROGRESS_KEY, JSON.stringify(updatedProgress));
  };

  const calculateEngagementScore = (progressData: GuestProgress): number => {
    const { votesGiven, pollsViewed, timeSpent } = progressData;
    
    // Simple scoring algorithm
    const voteScore = votesGiven * 10;
    const viewScore = pollsViewed * 2;
    const timeScore = Math.min(timeSpent * 0.5, 50); // Cap time contribution
    
    return Math.round(voteScore + viewScore + timeScore);
  };

  const recordVote = (category?: string) => {
    const updates: Partial<GuestProgress> = {
      votesGiven: (progress?.votesGiven || 0) + 1,
      lastVoteTime: new Date().toISOString()
    };

    if (category && progress) {
      const categories = [...progress.favoriteCategories];
      const existingIndex = categories.indexOf(category);
      
      if (existingIndex === -1) {
        categories.push(category);
      }
      
      updates.favoriteCategories = categories.slice(0, 5); // Keep top 5
    }

    updateProgress(updates);
  };

  const recordPollView = () => {
    updateProgress({
      pollsViewed: (progress?.pollsViewed || 0) + 1
    });
  };

  const recordTimeSpent = (minutes: number) => {
    updateProgress({
      timeSpent: (progress?.timeSpent || 0) + minutes
    });
  };

  const getConversionMessage = (): string => {
    if (!progress) return '';

    const { votesGiven, pollsViewed, engagementScore } = progress;

    if (votesGiven >= 5) {
      return `¡Has votado en ${votesGiven} encuestas! 🗳️ Regístrate para crear las tuyas y desbloquear más funciones.`;
    }
    
    if (pollsViewed >= 10) {
      return `Has visto ${pollsViewed} encuestas. 👀 ¡Únete para participar más activamente!`;
    }
    
    if (engagementScore >= 50) {
      return `Puntuación de engagement: ${engagementScore} ⭐ ¡Eres muy activo! Registrate para obtener todas las funciones.`;
    }

    return '';
  };

  const shouldShowConversionPrompt = (): boolean => {
    if (!progress) return false;
    
    const { votesGiven, pollsViewed, engagementScore } = progress;
    
    // Show prompt at key milestones
    return votesGiven === 3 || votesGiven === 7 || 
           pollsViewed === 8 || pollsViewed === 15 ||
           engagementScore === 25 || engagementScore === 75;
  };

  const getProgressPercentage = (): number => {
    if (!progress) return 0;
    
    // Progress towards "power user" status (arbitrary milestones)
    const maxVotes = 10;
    const maxViews = 20;
    
    const voteProgress = Math.min(progress.votesGiven / maxVotes, 1) * 50;
    const viewProgress = Math.min(progress.pollsViewed / maxViews, 1) * 50;
    
    return Math.round(voteProgress + viewProgress);
  };

  const clearProgress = () => {
    localStorage.removeItem(GUEST_PROGRESS_KEY);
    setProgress(null);
  };

  useEffect(() => {
    if (isGuest) {
      const initialProgress = initializeProgress();
      setProgress(initialProgress);
    } else {
      clearProgress();
    }
  }, [isGuest]);

  return {
    progress,
    recordVote,
    recordPollView,
    recordTimeSpent,
    getConversionMessage,
    shouldShowConversionPrompt,
    getProgressPercentage,
    clearProgress
  };
}