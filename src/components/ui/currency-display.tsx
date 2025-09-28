import { Badge } from "@/components/ui/badge";
import { useUserPreferences } from "@/contexts/UserPreferencesContext";

export function CurrencyDisplay({ amount, className }: { amount: number; className?: string }) {
  const { formatCurrency, preferences } = useUserPreferences();

  if (!preferences.country) {
    return (
      <Badge variant="outline" className={className}>
        {amount.toLocaleString()} {preferences.currency}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={className}>
      {formatCurrency(amount)}
    </Badge>
  );
}
