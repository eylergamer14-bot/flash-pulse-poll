import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export interface AnimatedCardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverScale?: boolean;
  clickAnimation?: boolean;
  glowOnHover?: boolean;
  floatEffect?: boolean;
  children: React.ReactNode;
}

const AnimatedCard = React.forwardRef<HTMLDivElement, AnimatedCardProps>(
  ({ className, hoverScale = true, clickAnimation = true, glowOnHover = false, floatEffect = false, children, ...props }, ref) => {
    const [isPressed, setIsPressed] = React.useState(false);
    const [isHovered, setIsHovered] = React.useState(false);

    const handleMouseDown = () => {
      if (clickAnimation) setIsPressed(true);
    };

    const handleMouseUp = () => {
      if (clickAnimation) setIsPressed(false);
    };

    const handleMouseEnter = () => {
      setIsHovered(true);
    };

    const handleMouseLeave = () => {
      setIsHovered(false);
      setIsPressed(false);
    };

    return (
      <Card
        ref={ref}
        className={cn(
          "transition-all duration-300 ease-out cursor-pointer",
          {
            "hover:scale-[1.02] active:scale-[0.98]": hoverScale,
            "transform-gpu": hoverScale || clickAnimation,
            "animate-float": floatEffect,
            "hover:shadow-lg hover:shadow-primary/10": glowOnHover,
            "scale-[0.98]": isPressed && clickAnimation,
          },
          className
        )}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        <div className={cn(
          "transition-all duration-300",
          {
            "animate-pulse-glow": isHovered && glowOnHover,
          }
        )}>
          {children}
        </div>
      </Card>
    );
  }
);

AnimatedCard.displayName = "AnimatedCard";

export { AnimatedCard };