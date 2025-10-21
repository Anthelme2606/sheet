import { useState, useEffect } from "react";
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, startOfDay, endOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type DateRange = {
  from: Date;
  to: Date;
};

export type DateFilterProps = {
  onDateChange: (dateRange: DateRange) => void;
  className?: string;
};

const presetRanges = {
  today: {
    label: "Aujourd'hui",
    getRange: () => {
      const today = new Date();
      return { from: startOfDay(today), to: endOfDay(today) };
    }
  },
  yesterday: {
    label: "Hier",
    getRange: () => {
      const yesterday = subDays(new Date(), 1);
      return { from: startOfDay(yesterday), to: endOfDay(yesterday) };
    }
  },
  thisWeek: {
    label: "Cette semaine",
    getRange: () => {
      const today = new Date();
      return { from: startOfWeek(today, { weekStartsOn: 1 }), to: endOfWeek(today, { weekStartsOn: 1 }) };
    }
  },
  thisMonth: {
    label: "Ce mois",
    getRange: () => {
      const today = new Date();
      return { from: startOfMonth(today), to: endOfMonth(today) };
    }
  },
  thisYear: {
    label: "Cette année",
    getRange: () => {
      const today = new Date();
      return { from: startOfYear(today), to: endOfYear(today) };
    }
  }
};

export function DateFilter({ onDateChange, className }: DateFilterProps) {
  const [selectedPreset, setSelectedPreset] = useState("thisMonth");
  const [customRange, setCustomRange] = useState<{ from?: Date; to?: Date }>({});
  const [isCustom, setIsCustom] = useState(false);

  const handlePresetChange = (value: string) => {
    if (value === "custom") {
      setIsCustom(true);
      setSelectedPreset("custom");
      return;
    }
    
    setIsCustom(false);
    setSelectedPreset(value);
    const preset = presetRanges[value as keyof typeof presetRanges];
    if (preset) {
      onDateChange(preset.getRange());
    }
  };

  const handleCustomDateChange = (date: Date | undefined, type: 'from' | 'to') => {
    const newRange = { ...customRange, [type]: date };
    setCustomRange(newRange);
    
    if (newRange.from && newRange.to) {
      onDateChange({ from: newRange.from, to: newRange.to });
    }
  };

  // Initialiser avec le mois actuel
  useEffect(() => {
    const preset = presetRanges.thisMonth;
    onDateChange(preset.getRange());
  }, [onDateChange]);

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Select value={selectedPreset} onValueChange={handlePresetChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Période" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(presetRanges).map(([key, preset]) => (
            <SelectItem key={key} value={key}>
              {preset.label}
            </SelectItem>
          ))}
          <SelectItem value="custom">Période personnalisée</SelectItem>
        </SelectContent>
      </Select>

      {isCustom && (
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-[140px] justify-start text-left font-normal",
                  !customRange.from && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {customRange.from ? (
                  format(customRange.from, "dd MMM yyyy", { locale: fr })
                ) : (
                  <span>Date de début</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={customRange.from}
                onSelect={(date) => handleCustomDateChange(date, 'from')}
                initialFocus
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>

          <span className="text-muted-foreground">à</span>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-[140px] justify-start text-left font-normal",
                  !customRange.to && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {customRange.to ? (
                  format(customRange.to, "dd MMM yyyy", { locale: fr })
                ) : (
                  <span>Date de fin</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={customRange.to}
                onSelect={(date) => handleCustomDateChange(date, 'to')}
                initialFocus
                disabled={(date) => customRange.from ? date < customRange.from : false}
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  );
}