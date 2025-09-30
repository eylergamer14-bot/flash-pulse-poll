import React, { memo } from 'react';
import { VersusCard } from './VersusCard';
import { PollContent } from '@/types/feedTypes';

interface VersusCardMemoProps {
  poll: PollContent;
  onVote: (optionId: string) => void;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  showResults?: boolean;
}

// Memoized version of VersusCard to prevent unnecessary re-renders
export const VersusCardMemo = memo(
  VersusCard,
  (prevProps, nextProps) => {
    // Custom comparison function
    return (
      prevProps.poll.id === nextProps.poll.id &&
      prevProps.poll.votes_count === nextProps.poll.votes_count &&
      prevProps.poll.likes_count === nextProps.poll.likes_count &&
      prevProps.poll.comments_count === nextProps.poll.comments_count &&
      prevProps.poll.user_vote?.option_id === nextProps.poll.user_vote?.option_id &&
      prevProps.poll.user_like?.id === nextProps.poll.user_like?.id &&
      prevProps.showResults === nextProps.showResults
    );
  }
);

VersusCardMemo.displayName = 'VersusCardMemo';
