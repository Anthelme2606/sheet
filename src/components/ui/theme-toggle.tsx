import { Moon, Sun } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/hooks/useTheme";

export function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <div className="flex items-center gap-2">
      <Sun className={`h-4 w-4 transition-colors ${
        isDarkMode
          ? 'text-muted-foreground/50'
          : 'text-yellow-500'
      }`} />
      <Switch
        checked={isDarkMode}
        onCheckedChange={toggleTheme}
        aria-label="Toggle dark mode"
        className="data-[state=checked]:bg-slate-600 data-[state=unchecked]:bg-slate-200"
      />
      <Moon className={`h-4 w-4 transition-colors ${
        isDarkMode
          ? 'text-blue-400'
          : 'text-muted-foreground/50'
      }`} />
    </div>
  );
}
