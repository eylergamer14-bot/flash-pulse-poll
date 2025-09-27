import React, { useState, useRef, useEffect } from 'react';

interface ThemeTransitionProps {
  children: React.ReactNode;
}

export function ThemeTransition({ children }: ThemeTransitionProps) {
  const [isTransitioning, setIsTransitioning] = useState(false);

  const toggleTheme = () => {
    setIsTransitioning(true);
    
    // Add transition effect to document
    document.documentElement.style.transition = 'all 0.3s ease-in-out';
    
    // Toggle theme by adding/removing 'dark' class
    document.documentElement.classList.toggle('dark');
    
    // Remove transition after animation completes
    setTimeout(() => {
      document.documentElement.style.transition = '';
      setIsTransitioning(false);
    }, 300);
  };

  return (
    <div className={`${isTransitioning ? 'pointer-events-none' : ''}`}>
      {children}
    </div>
  );
}

interface AnimatedThemeButtonProps {
  className?: string;
}

export function AnimatedThemeButton({ className }: AnimatedThemeButtonProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check initial theme
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'dark' : 'light');
  }, []);

  if (!mounted) return null;

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    
    // Create ripple effect
    const ripple = document.createElement('div');
    ripple.className = `fixed inset-0 pointer-events-none z-50 
                       ${theme === 'dark' ? 'bg-white' : 'bg-black'}`;
    ripple.style.borderRadius = '50%';
    ripple.style.transform = 'scale(0)';
    ripple.style.opacity = '0.1';
    ripple.style.transition = 'transform 0.6s ease-out, opacity 0.3s ease-out';
    
    document.body.appendChild(ripple);
    
    // Trigger animation
    requestAnimationFrame(() => {
      ripple.style.transform = 'scale(3)';
      ripple.style.opacity = '0';
    });
    
    // Change theme after slight delay
    setTimeout(() => {
      document.documentElement.classList.toggle('dark');
      setTheme(newTheme);
    }, 100);
    
    // Clean up
    setTimeout(() => {
      document.body.removeChild(ripple);
    }, 600);
  };

  return (
    <button
      onClick={toggleTheme}
      className={`relative overflow-hidden p-2 rounded-full 
                 bg-muted hover:bg-muted/80 transition-all duration-200
                 hover:scale-110 active:scale-95 ${className}`}
      aria-label="Toggle theme"
    >
      <div className="relative z-10 w-5 h-5 flex items-center justify-center">
        {theme === 'dark' ? (
          <div className="w-4 h-4 bg-yellow-500 rounded-full animate-pulse" />
        ) : (
          <div className="w-4 h-4 border-2 border-slate-700 rounded-full" />
        )}
      </div>
    </button>
  );
}