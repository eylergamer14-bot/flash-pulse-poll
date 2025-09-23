import { Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface RayoBrandProps {
  variant?: 'default' | 'compact' | 'badge' | 'icon-only';
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export function RayoBrand({ 
  variant = 'default', 
  size = 'md', 
  showIcon = true,
  className = '' 
}: RayoBrandProps) {
  const baseClasses = "inline-flex items-center gap-1.5 font-semibold";
  
  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4', 
    lg: 'w-5 h-5'
  };

  if (variant === 'badge') {
    return (
      <Badge className={`${baseClasses} bg-blue-600 hover:bg-blue-700 text-white border-blue-600 ${sizeClasses[size]} ${className}`}>
        {showIcon && <Zap className={`${iconSizes[size]} text-yellow-300`} />}
        Rayo ⚡
      </Badge>
    );
  }

  if (variant === 'icon-only') {
    return (
      <div className={`inline-flex items-center justify-center rounded-full bg-blue-600 text-yellow-300 ${className}`}>
        <Zap className={iconSizes[size]} />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <span className={`${baseClasses} text-blue-600 ${sizeClasses[size]} ${className}`}>
        {showIcon && <Zap className={`${iconSizes[size]} text-yellow-500`} />}
        Rayo ⚡
      </span>
    );
  }

  return (
    <div className={`${baseClasses} text-blue-600 ${sizeClasses[size]} ${className}`}>
      {showIcon && (
        <div className="relative">
          <Zap className={`${iconSizes[size]} text-yellow-500`} />
          <div className="absolute inset-0 animate-pulse">
            <Zap className={`${iconSizes[size]} text-yellow-300`} />
          </div>
        </div>
      )}
      <span className="bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
        Rayo
      </span>
      <span className="text-yellow-500">⚡</span>
    </div>
  );
}