import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";

interface ThemeToggleProps {
  showLabel?: boolean;
  showDescription?: boolean;
}

export function ThemeToggle({ showLabel = true, showDescription = true }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // useEffect only runs on the client, so now we can safely show the UI
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const isDark = theme === "dark";

  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5 flex-1">
        {showLabel && (
          <Label className="text-sm font-medium flex items-center gap-2">
            {isDark ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
            Modo {isDark ? "Oscuro" : "Claro"}
          </Label>
        )}
        {showDescription && (
          <p className="text-xs text-muted-foreground">
            {isDark 
              ? "Usar tema oscuro para una experiencia más suave" 
              : "Usar tema claro para mejor visibilidad"}
          </p>
        )}
      </div>
      <Switch
        checked={isDark}
        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
      />
    </div>
  );
}