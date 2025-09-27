import React from "react";

function calculateStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score > 4) score = 4; // cap to 4 steps

  const labels = ["Très faible", "Faible", "Moyen", "Bon", "Fort"];
  const colors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-green-500",
    "bg-emerald-600",
  ];

  return { score, label: labels[score], color: colors[score] };
}

export function PasswordStrength({ value }: { value: string }) {
  const { score, label, color } = calculateStrength(value);
  return (
    <div className="space-y-1" aria-live="polite">
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 w-full rounded ${i <= score ? color : "bg-muted"}`}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Force du mot de passe: {label}</p>
    </div>
  );
}
