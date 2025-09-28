import { VoteLocation } from '@/hooks/useMapData';

/**
 * Centralized color palette for map options
 * Uses semantic design tokens for consistency
 */
export const getOptionColor = (index: number): string => {
  const colors = [
    'hsl(var(--primary))',
    'hsl(var(--secondary))',
    'hsl(var(--accent))',
    'hsl(var(--muted))',
    'hsl(220, 70%, 50%)',
    'hsl(340, 70%, 50%)',
    'hsl(280, 70%, 50%)',
    'hsl(120, 70%, 45%)',
  ];
  return colors[index % colors.length];
};

/**
 * Centralized vote grouping logic
 * Groups vote data by option text
 */
export const groupVotesByOption = (voteData: VoteLocation[]): Record<string, VoteLocation[]> => {
  return voteData.reduce((acc, vote) => {
    const option = vote.option_text;
    if (!acc[option]) {
      acc[option] = [];
    }
    acc[option].push(vote);
    return acc;
  }, {} as Record<string, VoteLocation[]>);
};

/**
 * Get option statistics with colors
 */
export const getOptionStats = (voteData: VoteLocation[]) => {
  const optionGroups = groupVotesByOption(voteData);
  
  return Object.entries(optionGroups).map(([option, votes], index) => ({
    option,
    count: votes.length,
    percentage: (votes.length / voteData.length) * 100,
    color: getOptionColor(index),
    countries: [...new Set(votes.map(v => v.country).filter(Boolean))].length,
    cities: [...new Set(votes.map(v => v.city).filter(Boolean))].length,
  })).sort((a, b) => b.count - a.count);
};

/**
 * Get color for specific option by text (for consistency across components)
 */
export const getColorForOption = (optionText: string, voteData: VoteLocation[]): string => {
  const optionGroups = groupVotesByOption(voteData);
  const optionIndex = Object.keys(optionGroups).indexOf(optionText);
  return getOptionColor(optionIndex);
};