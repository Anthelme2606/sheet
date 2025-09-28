import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wifi, WifiOff, RefreshCw, Clock } from "lucide-react";
import { useGoogleSheets } from "@/hooks/useGoogleSheets";

interface SyncNotificationProps {
  className?: string;
}

export function SyncNotification({ className }: SyncNotificationProps) {
  const { config, isLoading, lastSync } = useGoogleSheets();
  const [timeSinceLastSync, setTimeSinceLastSync] = useState<string>("");

  // Calculer le temps écoulé depuis la dernière synchronisation
  useEffect(() => {
    if (!lastSync) {
      setTimeSinceLastSync("");
      return;
    }

    const updateTimeSinceSync = () => {
      const now = new Date();
      const diff = now.getTime() - lastSync.getTime();

      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(minutes / 60);
      const days = Math.floor(hours / 24);

      if (days > 0) {
        setTimeSinceLastSync(`${days}j`);
      } else if (hours > 0) {
        setTimeSinceLastSync(`${hours}h`);
      } else if (minutes > 0) {
        setTimeSinceLastSync(`${minutes}min`);
      } else {
        setTimeSinceLastSync("À l'instant");
      }
    };

    updateTimeSinceSync();
    const interval = setInterval(updateTimeSinceSync, 60000); // Mettre à jour chaque minute

    return () => clearInterval(interval);
  }, [lastSync]);

  if (!config.isConnected) {
    return null;
  }

  return (
    <Card className={`border-0 shadow-sm ${className}`}>
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
            ) : (
              <Wifi className="h-4 w-4 text-green-500" />
            )}
            <div className="flex flex-col">
              <span className="text-sm font-medium">
                {isLoading ? "Synchronisation..." : "Synchronisé"}
              </span>
              {lastSync && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeSinceLastSync}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={isLoading ? "default" : "secondary"} className="text-xs">
              {config.sheetName}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
