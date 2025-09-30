import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Flag } from 'lucide-react';
import { ReportModal } from '@/components/report/ReportModal';

interface ReportButtonProps {
  pollId?: string;
  commentId?: string;
  profileId?: string;
  reportedUserId?: string;
  className?: string;
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function ReportButton({
  pollId,
  commentId,
  profileId,
  reportedUserId,
  className = '',
  variant = 'ghost',
  size = 'sm'
}: ReportButtonProps) {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setIsReportModalOpen(true)}
        className={`text-muted-foreground hover:text-destructive ${className}`}
      >
        <Flag className="h-4 w-4 mr-1" />
        Reportar
      </Button>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        pollId={pollId}
        commentId={commentId}
        profileId={profileId}
        reportedUserId={reportedUserId}
      />
    </>
  );
}