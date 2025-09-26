import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Flag } from 'lucide-react';
import { ReportModal } from '@/components/report/ReportModal';

interface ReportButtonProps {
  contentType: 'poll' | 'comment' | 'profile';
  contentId: string;
  reportedUserId?: string;
  className?: string;
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function ReportButton({
  contentType,
  contentId,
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
        contentType={contentType}
        contentId={contentId}
        reportedUserId={reportedUserId}
      />
    </>
  );
}