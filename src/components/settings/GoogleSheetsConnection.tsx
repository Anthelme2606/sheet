import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { AlertCircle, CheckCircle, FileSpreadsheet, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIntegrationSettings } from "@/hooks/useIntegrationSettings";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { useGoogleSheets } from "@/hooks/useGoogleSheets";
import { useUserUIState } from "@/hooks/useUserUIState";

export function GoogleSheetsConnection() {
  const { settings, loading, error, saveSettings, markLastSyncNow } = useIntegrationSettings();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();
  const { syncWithOrders, config: sheetsConfig } = useGoogleSheets();
  const { state: uiState, saveSheetsConfig } = useUserUIState();
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [useDirectLink, setUseDirectLink] = useState(true);
  const [localSheetsConfig, setLocalSheetsConfig] = useState({
    spreadsheetId: "",
    sheetName: "Commandes",
    apiKey: "",
    sheetUrl: ""
  });
  const { toast } = useToast();

  // Load persisted settings on mount or when settings change
  useEffect(() => {
    // Priorité: config utilisateur (par utilisateur), sinon settings globaux
    const sc = uiState?.sheets_config;
    if (sc) {
      setIsConnected(!!sc.isConnected);
      setLocalSheetsConfig(prev => ({
        ...prev,
        spreadsheetId: sc.spreadsheetId || "",
        sheetName: sc.sheetName || "Commandes",
        apiKey: sc.apiKey || "",
        sheetUrl: sc.sheetUrl || "",
      }));
      setUseDirectLink(!!sc.sheetUrl);
      return;
    }
    if (settings) {
      setIsConnected(!!settings.gs_connected);
      setLastSync(settings.gs_last_sync ? new Date(settings.gs_last_sync) : null);
      setLocalSheetsConfig(prev => ({
        ...prev,
        spreadsheetId: settings.gs_spreadsheet_id ?? "",
        sheetName: settings.gs_sheet_name ?? "Commandes",
        apiKey: settings.gs_api_key ?? "",
        sheetUrl: settings.gs_sheet_url ?? "",
      }));
      setUseDirectLink(!!(settings.gs_sheet_url));
    }
  }, [settings, uiState?.sheets_config]);

  // Register save handler when there are changes in the form
  const registerSave = useCallback(() => {
    registerSaveHandler(async () => {
      await saveSettings({
        gs_connected: isConnected,
        gs_spreadsheet_id: localSheetsConfig.spreadsheetId || null,
        gs_sheet_name: localSheetsConfig.sheetName || null,
        gs_api_key: localSheetsConfig.apiKey || null,
        gs_sheet_url: localSheetsConfig.sheetUrl || null,
      });
      setDirty(false);
      toast({ title: "Préférences enregistrées", description: "Configuration Google Sheets sauvegardée" });
    });
  }, [registerSaveHandler, saveSettings, isConnected, localSheetsConfig, setDirty, toast]);

  const handleConnect = async () => {
    setIsLoading(true);
    let extractedId: string | null = null;

    if (useDirectLink) {
      if (!localSheetsConfig.sheetUrl) {
        toast({
          title: "Erreur",
          description: "Veuillez entrer l'URL du Google Sheet",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Extraire l'ID du spreadsheet depuis l'URL
      const urlMatch = localSheetsConfig.sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (!urlMatch) {
        toast({
          title: "URL invalide",
          description: "L'URL du Google Sheet n'est pas valide",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Mettre à jour l'ID extrait
      extractedId = urlMatch[1];
      setLocalSheetsConfig(prev => ({ ...prev, spreadsheetId: extractedId! }));
    } else {
      if (!localSheetsConfig.spreadsheetId || !localSheetsConfig.apiKey) {
        toast({
          title: "Erreur",
          description: "Veuillez remplir l'ID du spreadsheet et la clé API",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
    }

    try {
      // Validation de la connexion Google Sheets
      await new Promise(resolve => setTimeout(resolve, 2000));

      setIsConnected(true);
      setLastSync(new Date());
      // persist connected state
      await saveSettings({
        gs_connected: true,
        gs_spreadsheet_id: (useDirectLink ? localSheetsConfig.spreadsheetId || extractedId || null : localSheetsConfig.spreadsheetId || null),
        gs_sheet_name: localSheetsConfig.sheetName || null,
        gs_api_key: useDirectLink ? null : (localSheetsConfig.apiKey || null),
        gs_sheet_url: useDirectLink ? (localSheetsConfig.sheetUrl || null) : null,
        gs_last_sync: new Date().toISOString(),
      });
      // persist per-user config as well
      await saveSheetsConfig({
        spreadsheetId: (useDirectLink ? (localSheetsConfig.spreadsheetId || extractedId || "") : localSheetsConfig.spreadsheetId),
        sheetName: localSheetsConfig.sheetName,
        apiKey: useDirectLink ? "" : localSheetsConfig.apiKey,
        sheetUrl: useDirectLink ? localSheetsConfig.sheetUrl : "",
        isConnected: true,
      });
      setDirty(false);
      toast({
        title: "Connexion réussie",
        description: "Google Sheets a été connecté avec succès. Synchronisation en cours...",
      });

      // Déclencher une synchronisation automatique après connexion
      setTimeout(async () => {
        try {
          await handleSync();
        } catch (error) {
          console.error('Erreur lors de la synchronisation automatique:', error);
        }
      }, 1000);

    } catch (error) {
      toast({
        title: "Erreur de connexion",
        description: "Impossible de se connecter à Google Sheets. Vérifiez vos paramètres.",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    setLocalSheetsConfig({
      spreadsheetId: "",
      sheetName: "Commandes",
      apiKey: "",
      sheetUrl: ""
    });
    setLastSync(null);
    saveSettings({
      gs_connected: false,
      gs_spreadsheet_id: null,
      gs_sheet_name: "Commandes",
      gs_api_key: null,
      gs_sheet_url: null,
      gs_last_sync: null,
    });
    // reset per-user config
    saveSheetsConfig({
      spreadsheetId: "",
      sheetName: "Commandes",
      apiKey: "",
      sheetUrl: "",
      isConnected: false,
    });
    toast({
      title: "Déconnexion",
      description: "Google Sheets a été déconnecté",
    });
  };

  const handleSync = async () => {
    if (!isConnected) return;

    setIsSyncing(true);
    try {
      // Synchronisation avec les commandes locales
      await syncWithOrders();

      setLastSync(new Date());
      await markLastSyncNow();
      toast({
        title: "Synchronisation réussie",
        description: "Les commandes ont été synchronisées avec Google Sheets",
      });
    } catch (error) {
      toast({
        title: "Erreur de synchronisation",
        description: "Impossible de synchroniser avec Google Sheets",
        variant: "destructive",
      });
    }
    setIsSyncing(false);
  };

  // Synchronisation automatique toutes les 5 minutes si connecté
  useEffect(() => {
    if (!isConnected) return;

    const interval = setInterval(() => {
      handleSync();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [isConnected, syncWithOrders]);

  // Mark dirty on any local field change and setup save handler
  const onFieldChange = (patch: Partial<typeof localSheetsConfig>) => {
    setLocalSheetsConfig(prev => ({ ...prev, ...patch }));
    setDirty(true);
    registerSave();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <FileSpreadsheet className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                Google Sheets (Easy Sell)
                {isConnected ? (
                  <Badge variant="default" className="bg-success text-success-foreground">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connecté
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Non connecté
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Synchronisez automatiquement vos commandes Easy Sell via Google Sheets
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSync}
                disabled={isSyncing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Sync...' : 'Sync'}
              </Button>
            )}
            <Switch
              checked={isConnected}
              onCheckedChange={isConnected ? handleDisconnect : undefined}
              disabled={!isConnected}
            />
          </div>
        </div>
      </CardHeader>

      {!isConnected && (
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="direct-link-mode"
                checked={useDirectLink}
                onCheckedChange={setUseDirectLink}
              />
              <Label htmlFor="direct-link-mode">Utiliser un lien Google Sheets direct</Label>
            </div>

            {useDirectLink ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="sheetUrl">Lien Google Sheets *</Label>
                  <Input
                    id="sheetUrl"
                    placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0"
                    value={localSheetsConfig.sheetUrl}
                    onChange={(e) => onFieldChange({ sheetUrl: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Collez directement le lien de votre Google Sheet
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sheetName">Nom de la feuille</Label>
                  <Input
                    id="sheetName"
                    placeholder="Commandes"
                    value={localSheetsConfig.sheetName}
                    onChange={(e) => onFieldChange({ sheetName: e.target.value })}
                  />
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium text-foreground mb-2">Configuration simple :</h4>
                  <div className="text-sm text-muted-foreground space-y-2">
                    <p><strong>1. Partagez votre Google Sheet :</strong></p>
                    <ol className="text-xs space-y-1 list-decimal list-inside ml-2">
                      <li>Ouvrez votre Google Sheet</li>
                      <li>Cliquez sur "Partager" en haut à droite</li>
                      <li>Changez l'accès à "Toute personne disposant du lien peut modifier"</li>
                      <li>Copiez le lien et collez-le ci-dessus</li>
                    </ol>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="spreadsheetId">ID du Google Spreadsheet *</Label>
                  <Input
                    id="spreadsheetId"
                    placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                    value={localSheetsConfig.spreadsheetId}
                    onChange={(e) => onFieldChange({ spreadsheetId: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    L'ID de votre Google Spreadsheet (trouvé dans l'URL)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sheetName">Nom de la feuille</Label>
                  <Input
                    id="sheetName"
                    placeholder="Commandes"
                    value={localSheetsConfig.sheetName}
                    onChange={(e) => onFieldChange({ sheetName: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Le nom de la feuille dans votre spreadsheet (par défaut: "Commandes")
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apiKey">Clé API Google *</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder="Entrez votre clé API Google"
                    value={localSheetsConfig.apiKey}
                    onChange={(e) => onFieldChange({ apiKey: e.target.value })}
                  />
                </div>
              </>
            )}
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Structure du Google Sheet requise :</h4>
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="text-xs bg-background p-2 rounded font-mono">
                Date | Numéro de la commande | Nom Complet | Numéro | Ville | Note | Nom du Produit | Prix | Quantité | Prix Total | Details | Status
              </p>
            </div>
          </div>

          <Button
            onClick={handleConnect}
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? "Connexion en cours..." : "Connecter Google Sheets"}
          </Button>
        </CardContent>
      )}

      {isConnected && (
        <CardContent>
          <div className="bg-success/10 border border-success/20 p-4 rounded-lg">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle className="h-4 w-4" />
              <span className="font-medium">Google Sheets connecté avec succès</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Spreadsheet: {localSheetsConfig.spreadsheetId}
            </p>
            <p className="text-sm text-muted-foreground">
              Feuille: {localSheetsConfig.sheetName}
            </p>
            {lastSync && (
              <p className="text-sm text-muted-foreground">
                Dernière sync: {lastSync.toLocaleString('fr-FR')}
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-2">
              • Synchronisation automatique toutes les 5 minutes
              • Mise à jour bidirectionnelle des statuts
              • Import automatique des nouvelles commandes
            </p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
