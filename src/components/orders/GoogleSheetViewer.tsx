import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, RefreshCw, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface GoogleSheetViewerProps {
  sheetUrl: string;
  isConnected: boolean;
  onRefresh?: () => void;
  isLoading?: boolean;
}

export function GoogleSheetViewer({ sheetUrl, isConnected, onRefresh, isLoading }: GoogleSheetViewerProps) {
  if (!isConnected || !sheetUrl) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Google Sheet non connecté</h3>
          <p className="text-muted-foreground text-center mb-4">
            Connectez votre Google Sheet Easy Sell pour voir les commandes directement ici
          </p>
          <Button onClick={() => window.location.href = '/settings'}>
            Aller aux paramètres
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Convertir l'URL de visualisation en URL d'édition intégrée
  const embedUrl = sheetUrl.includes('/edit') 
    ? sheetUrl.replace('/edit#gid=', '/edit?usp=sharing&embedded=true#gid=')
    : sheetUrl + (sheetUrl.includes('?') ? '&' : '?') + 'usp=sharing&embedded=true';

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <CardTitle className="text-xl font-semibold">
            Google Sheet Easy Sell
          </CardTitle>
          <Badge variant="default" className="bg-success text-success-foreground">
            Connecté
          </Badge>
        </div>
        <div className="flex gap-2">
          {onRefresh && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={onRefresh}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <a href={sheetUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              Ouvrir dans Google
            </a>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Alert className="mx-6 mb-4">
          <AlertDescription>
            <strong>Vue en temps réel :</strong> Tous les changements de statut effectués ici sont automatiquement synchronisés avec votre Google Sheet.
          </AlertDescription>
        </Alert>
        
        <div className="mx-6 mb-6 overflow-hidden rounded-lg border bg-background">
          <iframe
            src={embedUrl}
            width="100%"
            height="600"
            frameBorder="0"
            scrolling="auto"
            className="w-full"
            title="Google Sheet Easy Sell"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            sandbox="allow-scripts allow-forms allow-popups allow-same-origin allow-top-navigation"
          />
        </div>
        
        <div className="mx-6 pb-6">
          <Alert>
            <AlertDescription className="text-sm">
              <strong>Comment utiliser :</strong>
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>Modifiez directement la colonne "Status" dans le sheet</li>
                <li>Les changements sont synchronisés automatiquement</li>
                <li>Pour une meilleure expérience, utilisez les onglets en haut</li>
              </ul>
            </AlertDescription>
          </Alert>
        </div>
      </CardContent>
    </Card>
  );
}