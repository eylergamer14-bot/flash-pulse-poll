import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BarChart3 } from 'lucide-react';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { GlobalStatsWidget } from '@/components/sidebar/GlobalStatsWidget';
import { VersusOfTheDayWidget } from '@/components/sidebar/VersusOfTheDayWidget';
import { SubscriptionWidget } from '@/components/subscription/SubscriptionWidget';


export function StatsDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="md:flex lg:hidden shrink-0 text-xs">
          <BarChart3 className="w-4 h-4 mr-1" />
          <span className="hidden sm:inline">Estadísticas</span>
          <span className="sm:hidden">Stats</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-96 overflow-y-auto" aria-describedby="stats-drawer-description">
        <SheetHeader>
          <SheetTitle className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5" />
            <span>Estadísticas y Tendencias</span>
          </SheetTitle>
          <p id="stats-drawer-description" className="sr-only">
            Panel de estadísticas con widgets de suscripción, tendencias y datos globales
          </p>
        </SheetHeader>
        
        <div className="mt-6 space-y-6">
          {/* Subscription Widget */}
          <SubscriptionWidget />
          
          {/* Trending Widget */}
          <TrendingWidget />
          
          {/* Global Stats Widget */}
          <GlobalStatsWidget />
          
          {/* Versus of the Day Widget */}
          <VersusOfTheDayWidget />
          
          
        </div>
      </SheetContent>
    </Sheet>
  );
}