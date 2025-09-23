import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '@/config/legal';

interface LegalFooterProps {
  className?: string;
  variant?: 'full' | 'minimal';
}

export const LegalFooter = ({ className = '', variant = 'full' }: LegalFooterProps) => {
  if (variant === 'minimal') {
    return (
      <div className={`text-center py-4 text-xs text-muted-foreground border-t border-border/50 ${className}`}>
        <div className="flex justify-center items-center space-x-4">
          <span>{LEGAL_CONFIG.texts.footerCopyright}</span>
          <span>•</span>
          <Link 
            to={LEGAL_CONFIG.urls.terms} 
            className="hover:text-foreground transition-colors"
          >
            Términos
          </Link>
          <span>•</span>
          <Link 
            to={LEGAL_CONFIG.urls.privacy} 
            className="hover:text-foreground transition-colors"
          >
            Privacidad
          </Link>
        </div>
      </div>
    );
  }

  return (
    <footer className={`bg-card/50 border-t border-border/50 mt-auto ${className}`}>
      <div className="container mx-auto px-6 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          {/* Left: Copyright */}
          <div className="flex items-center space-x-3">
            <img src="/logo.png" alt="FlashPolls" className="w-6 h-6" />
            <span className="text-sm text-muted-foreground">
              {LEGAL_CONFIG.texts.footerCopyright}
            </span>
          </div>
          
          {/* Right: Legal Links */}
          <div className="flex items-center space-x-6 text-sm">
            <Link 
              to={LEGAL_CONFIG.urls.terms}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Términos
            </Link>
            
            <span className="text-muted-foreground">•</span>
            
            <Link 
              to={LEGAL_CONFIG.urls.privacy}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Privacidad
            </Link>
            
            <span className="text-muted-foreground">•</span>
            
            <Link 
              to={LEGAL_CONFIG.urls.license}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Licencia
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};