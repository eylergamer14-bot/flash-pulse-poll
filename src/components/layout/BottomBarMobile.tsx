import { Home, TrendingUp, Plus, Building2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BottomBarMobileProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreateClick: () => void;
  className?: string;
}

const tabs = [
  { id: 'feed', icon: Home, label: 'Feed' },
  { id: 'trending', icon: TrendingUp, label: 'Trending' },
  { id: 'create', icon: Plus, label: 'Create', isCreate: true },
  { id: 'brands', icon: Building2, label: 'Brands' },
  { id: 'profile', icon: User, label: 'Profile' },
];

export const BottomBarMobile = ({ 
  activeTab, 
  onTabChange, 
  onCreateClick,
  className 
}: BottomBarMobileProps) => {
  return (
    <nav className={cn(
      "fixed bottom-0 left-0 right-0 z-50 glass-nav border-t border-border/50",
      "h-[var(--bottom-nav-height)] px-4 py-2",
      "md:hidden", // Only show on mobile
      className
    )}>
      <div className="flex items-center justify-around h-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isCreate = tab.isCreate;
          
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              onClick={() => isCreate ? onCreateClick() : onTabChange(tab.id)}
              className={cn(
                "flex flex-col items-center gap-1 h-auto p-2 min-w-0 flex-1",
                "transition-all duration-200",
                isCreate && "relative",
                isActive && !isCreate && "text-primary bg-primary/10"
              )}
            >
              {isCreate ? (
                <div className="w-10 h-10 bg-gradient-to-r from-primary to-primary-glow rounded-full flex items-center justify-center shadow-lg">
                  <Icon className="w-5 h-5 text-white" />
                </div>
              ) : (
                <Icon className={cn(
                  "w-5 h-5 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )} />
              )}
              
              <span className={cn(
                "text-xs font-medium",
                isCreate ? "text-transparent" : isActive ? "text-primary" : "text-muted-foreground"
              )}>
                {tab.label}
              </span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
};