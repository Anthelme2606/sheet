import { useState, useEffect, useCallback } from "react";
import { isWithinInterval, parseISO, isToday, format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Search, Calendar, RefreshCw, Edit, Package, FileSpreadsheet, Settings, CheckCircle, Wifi, WifiOff, ExternalLink } from "lucide-react";
import { useOrdersStock } from "@/hooks/useOrdersStock";
import { DateFilter } from "@/components/ui/date-filter";
import { useToast } from "@/hooks/use-toast";
import { useGoogleSheets } from "@/hooks/useGoogleSheets";
import { GoogleSheetViewer } from "./GoogleSheetViewer";
import { parseSheetUrl } from "@/lib/sheetsUrl";
import { useUserUIState } from "@/hooks/useUserUIState";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";

export type DateRange = {
  from: Date;
  to: Date;
};

const statusColors = {
  "commande closée": "bg-blue-500 text-blue-50",
  "en cours de livraison": "bg-indigo-500 text-indigo-50",
  "livré": "bg-success text-success-foreground",
  "rejeté": "bg-destructive text-destructive-foreground",
  "injoignable": "bg-warning text-warning-foreground"
};

const motifOptions = [
  "refus",
  "pas intéressé",
  "adresse incorrecte",
  "téléphone invalide",
  "absent",
  "remis à plus tard",
  "autre"
];

export function Orders() {
  const { orders, updateOrderStatus } = useOrdersStock();
  const {
    config: sheetsConfig,
    updateConfig: updateSheetsConfig,
    updateOrderStatusInSheet,
    syncOrdersWithSheet,
    fetchOrdersFromSheet,
    isLoading: isSheetsLoading,
  } = useGoogleSheets();
  const { state: uiState, saveOrdersFilters, saveSheetsConfig } = useUserUIState();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [userCountry] = useState("Sénégal");
  const [dateRange, setDateRange] = useState<DateRange>({ from: new Date(), to: new Date() });
  const [pendingFilters, setPendingFilters] = useState<{ search: string; status: string; country: string; from: Date; to: Date } | null>(null);
  const [fraisLivraison, setFraisLivraison] = useState<string>("");
  const [selectedMotif, setSelectedMotif] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [showQuickSetup, setShowQuickSetup] = useState(false);
  const [quickSheetUrl, setQuickSheetUrl] = useState("");
  const { toast } = useToast();

  // Per-user Google Sheets config (editable in Vue Logiciel)
  const [sheetsForm, setSheetsForm] = useState({
    spreadsheetId: "",
    sheetName: "Commandes",
    apiKey: "",
    sheetUrl: "",
    isConnected: false,
  });

  // Initialize sheets form from user UI state or from current hook config
  useEffect(() => {
    const sc = uiState?.sheets_config as
      | { spreadsheetId: string; sheetName: string; apiKey: string; sheetUrl: string; isConnected: boolean }
      | null
      | undefined;
    if (sc) {
      setSheetsForm({
        spreadsheetId: sc.spreadsheetId || "",
        sheetName: sc.sheetName || "Commandes",
        apiKey: sc.apiKey || "",
        sheetUrl: sc.sheetUrl || "",
        isConnected: !!sc.isConnected,
      });
    } else if (sheetsConfig) {
      setSheetsForm({
        spreadsheetId: sheetsConfig.spreadsheetId || "",
        sheetName: sheetsConfig.sheetName || "Commandes",
        apiKey: sheetsConfig.apiKey || "",
        sheetUrl: sheetsConfig.sheetUrl || "",
        isConnected: !!sheetsConfig.isConnected,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiState?.sheets_config, sheetsConfig.spreadsheetId, sheetsConfig.sheetName, sheetsConfig.apiKey, sheetsConfig.sheetUrl, sheetsConfig.isConnected]);

  const handleSaveSheetsConfig = async () => {
    try {
      await saveSheetsConfig({ ...sheetsForm });
      updateSheetsConfig({ ...sheetsForm });
      toast({ title: "Paramètres enregistrés", description: "Config Google Sheets mise à jour" });
    } catch (e: any) {
      toast({ title: "Erreur", description: e?.message ?? "Impossible d'enregistrer la configuration", variant: "destructive" });
    }
  };

  // Initialize orders filters from user UI state
  useEffect(() => {
    if (!uiState?.orders_filters) return;
    const f = uiState.orders_filters;
    setSearch(f.search ?? "");
    setStatusFilter(f.status ?? "all");
    setCountryFilter(f.country ?? "all");
    setDateRange({ from: new Date(f.from), to: new Date(f.to) });
  }, [uiState?.orders_filters]);

  // Register Save handler when there are pending filter changes
  useEffect(() => {
    if (!pendingFilters) {
      registerSaveHandler(null);
      return;
    }
    registerSaveHandler(async () => {
      await saveOrdersFilters({
        search: pendingFilters.search,
        status: pendingFilters.status,
        country: pendingFilters.country,
        from: pendingFilters.from.toISOString(),
        to: pendingFilters.to.toISOString(),
      });
      setPendingFilters(null);
      setDirty(false);
      toast({ title: "Filtres enregistrés", description: "Vos filtres de commandes ont été sauvegardés" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFilters]);

  const onFiltersChange = useCallback((patch: Partial<{ search: string; status: string; country: string; from: Date; to: Date }>) => {
    const next = {
      search,
      status: statusFilter,
      country: countryFilter,
      from: dateRange.from,
      to: dateRange.to,
      ...patch,
    };
    setPendingFilters(next);
    setDirty(true);
  }, [search, statusFilter, countryFilter, dateRange, setDirty]);

  // Auto sync with Google Sheets every 5 minutes if connected
  useEffect(() => {
    if (!sheetsConfig.isConnected) return;

    const interval = setInterval(async () => {
      try {
        const updatedOrders = await syncOrdersWithSheet(orders);
        setLastSync(new Date());
      } catch (error) {
        console.error('Auto sync failed:', error);
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [sheetsConfig.isConnected, orders, syncOrdersWithSheet]);

  const filteredOrders = orders.filter(order => {
    const matchesSearch =
      order.id.toLowerCase().includes(search.toLowerCase()) ||
      order.produit.toLowerCase().includes(search.toLowerCase()) ||
      order.client.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === "all" || order.statut === statusFilter;
    const matchesCountry = countryFilter === "all" || order.pays === countryFilter;
    const matchesUserCountry = order.pays === userCountry;

    const orderDate = parseISO(order.date);
    const matchesDate = isWithinInterval(orderDate, {
      start: dateRange.from,
      end: dateRange.to
    });

    return matchesSearch && matchesStatus && matchesCountry && matchesUserCountry && matchesDate;
  });

  const syncWithShopify = async () => {
    setIsSyncing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      if (sheetsConfig.isConnected) {
        await syncOrdersWithSheet(orders);
        setLastSync(new Date());
        toast({
          title: "Synchronisation complète",
          description: "Données synchronisées avec Google Sheets",
        });
      } else {
        toast({
          title: "Synchronisation",
          description: "Les commandes ont été synchronisées",
        });
      }
    } catch (error) {
      toast({
        title: "Erreur de synchronisation",
        description: "Erreur lors de la synchronisation. Vérifiez vos paramètres.",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOrderStatusUpdate = async (orderId: string, newStatus: string) => {
    updateOrderStatus(orderId, newStatus);

    if (sheetsConfig.isConnected) {
      await updateOrderStatusInSheet(orderId, newStatus);
      toast({
        title: "Statut mis à jour",
        description: `Commande ${orderId} mise à jour dans Google Sheets`,
      });
    }
  };

  const handleQuickSetup = async () => {
    if (!quickSheetUrl) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer l'URL du Google Sheet",
        variant: "destructive",
      });
      return;
    }

    try {
      const { sheetId } = parseSheetUrl(quickSheetUrl);
      updateSheetsConfig({
        spreadsheetId: sheetId,
        sheetUrl: quickSheetUrl,
        sheetName: "Commandes",
        isConnected: true
      });
    } catch (e) {
      toast({
        title: "URL invalide",
        description: "L'URL du Google Sheet n'est pas valide",
        variant: "destructive",
      });
      return;
    }

    setShowQuickSetup(false);
    setQuickSheetUrl("");
    toast({
      title: "Google Sheets connecté",
      description: "Synchronisation automatique activée",
    });
  };

  const countries = [...new Set(orders.map(order => order.pays))];
  const statuses = [...new Set(orders.map(order => order.statut))];

  return (
    <div className="space-y-6">
      {/* Google Sheets Status Alert */}
      {!sheetsConfig.isConnected && (
        <Alert className="border-warning bg-warning/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between w-full">
            <span>Google Sheets Easy Sell non connecté - Synchronisation manuelle uniquement</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowQuickSetup(true)}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Connecter rapidement
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {sheetsConfig.isConnected && (
        <Alert className="border-success bg-success/10">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4">
              <span>Google Sheets Easy Sell connecté - Synchronisation automatique active</span>
              {lastSync && (
                <span className="text-xs text-muted-foreground">
                  Dernière sync: {lastSync.toLocaleTimeString('fr-FR')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-success" />
              <Button variant="outline" size="sm" asChild>
                <a href={sheetsConfig.sheetUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Ouvrir le sheet
                </a>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Setup Dialog */}
      <Dialog open={showQuickSetup} onOpenChange={setShowQuickSetup}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connexion rapide Google Sheets</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Lien de votre Google Sheet Easy Sell</label>
              <Input
                placeholder="https://docs.google.com/spreadsheets/d/..."
                value={quickSheetUrl}
                onChange={(e) => setQuickSheetUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Collez le lien complet de votre Google Sheet Easy Sell
              </p>
            </div>

            <div className="bg-muted p-3 rounded-lg">
              <h4 className="font-medium text-sm mb-2">Instructions rapides :</h4>
              <ol className="text-xs space-y-1 list-decimal list-inside">
                <li>Ouvrez votre Google Sheet Easy Sell</li>
                <li>Cliquez sur "Partager" → "Toute personne avec le lien peut modifier"</li>
                <li>Copiez le lien et collez-le ci-dessus</li>
                <li>Cliquez sur "Connecter"</li>
              </ol>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleQuickSetup} className="flex-1">
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Connecter
              </Button>
              <Button variant="outline" asChild>
                <a href="/settings" target="_blank">
                  <Settings className="h-4 w-4 mr-2" />
                  Config avancée
                </a>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="local" className="w-full">
        <div className="flex items-center justify-between mb-4">
          <TabsList className="grid w-fit grid-cols-2">
            <TabsTrigger value="local" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Vue Logiciel
            </TabsTrigger>
            <TabsTrigger value="sheet" className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Google Sheet Live
            </TabsTrigger>
          </TabsList>

          <Button
            onClick={syncWithShopify}
            disabled={isSyncing}
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Synchronisation...' : sheetsConfig.isConnected ? 'Sync All' : 'Synchroniser'}
          </Button>
        </div>

        <TabsContent value="local" className="space-y-0">
          <Card className="border-0 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xl font-semibold flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Gestion des commandes - {userCountry}
                  {sheetsConfig.isConnected && (
                    <Badge variant="default" className="bg-success text-success-foreground">
                      <Wifi className="h-3 w-3 mr-1" />
                      Easy Sell connecté
                    </Badge>
                  )}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Vue locale avec filtres avancés et actions rapides
                  {sheetsConfig.isConnected && " - Synchronisation automatique active"}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {/* Per-user Google Sheets config (visible in Vue Logiciel) */}
              <div className="mb-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">Connexion Google Sheets (Utilisateur)</h3>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="gs-connected"
                      checked={sheetsForm.isConnected}
                      onCheckedChange={(v) => setSheetsForm((f) => ({ ...f, isConnected: !!v }))}
                    />
                    <label htmlFor="gs-connected" className="text-sm">Activer</label>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium">Sheet URL</label>
                    <Input value={sheetsForm.sheetUrl} onChange={(e) => setSheetsForm(f => ({ ...f, sheetUrl: e.target.value }))} placeholder="https://docs.google.com/..." />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Spreadsheet ID</label>
                    <Input value={sheetsForm.spreadsheetId} onChange={(e) => setSheetsForm(f => ({ ...f, spreadsheetId: e.target.value }))} placeholder="sheet id" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Nom de la feuille</label>
                    <Input value={sheetsForm.sheetName} onChange={(e) => setSheetsForm(f => ({ ...f, sheetName: e.target.value }))} placeholder="Commandes" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">API Key</label>
                    <Input value={sheetsForm.apiKey} onChange={(e) => setSheetsForm(f => ({ ...f, apiKey: e.target.value }))} placeholder="clé API" />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button onClick={handleSaveSheetsConfig} className="w-full sm:w-auto">Enregistrer</Button>
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => { setSheetsForm(f => ({ ...f, isConnected: false })); handleSaveSheetsConfig(); }}
                  >
                    Déconnecter
                  </Button>
                </div>
              </div>
              {/* Date Filter */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Période d'analyse</span>
                </div>
                <DateFilter onDateChange={(rng) => { setDateRange(rng); onFiltersChange({ from: rng.from, to: rng.to }); }} />
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher par ID, produit ou client..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); onFiltersChange({ search: e.target.value }); }}
                    className="pl-8"
                  />
                </div>

                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); onFiltersChange({ status: v }); }}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Statut" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    {statuses.map(status => (
                      <SelectItem key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={countryFilter} onValueChange={(v) => { setCountryFilter(v); onFiltersChange({ country: v }); }}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Pays" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    <SelectItem value="all">Tous les pays</SelectItem>
                    {countries.map(country => (
                      <SelectItem key={country} value={country}>
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

              </div>

              {/* Orders Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                   <thead>
                     <tr className="border-b border-border">
                       <th className="text-left py-3 px-4 font-medium text-muted-foreground">ID</th>
                       <th className="text-left py-3 px-4 font-medium text-muted-foreground">Produit</th>
                       <th className="text-left py-3 px-4 font-medium text-muted-foreground">Client</th>
                       <th className="text-center py-3 px-4 font-medium text-muted-foreground">Actions Livraison</th>
                       <th className="text-left py-3 px-4 font-medium text-muted-foreground">Statut</th>
                       <th className="text-center py-3 px-4 font-medium text-muted-foreground">Frais Liv.</th>
                       <th className="text-right py-3 px-4 font-medium text-muted-foreground">Montant (FCFA)</th>
                       <th className="text-center py-3 px-4 font-medium text-muted-foreground">Actions</th>
                     </tr>
                   </thead>
                   <tbody>
                     {filteredOrders.map(order => (
                       <tr key={order.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                         <td className="py-3 px-4 font-mono text-sm">{order.id}</td>
                         <td className="py-3 px-4">{order.produit}</td>
                         <td className="py-3 px-4">{order.client}</td>

                         {/* Delivery Actions */}
                         <td className="py-3 px-4">
                           <div className="flex flex-col gap-1">
                              <div className="flex items-center space-x-2">
                                 <Checkbox
                                   id={`commande-close-${order.id}`}
                                   checked={order.statut === "commande closée"}
                                   onCheckedChange={() => handleOrderStatusUpdate(order.id, "commande closée")}
                                   className="h-4 w-4"
                                 />
                                <label htmlFor={`commande-close-${order.id}`} className="text-xs text-blue-600 cursor-pointer">
                                  Commande Closée
                                </label>
                              </div>

                              <div className="flex items-center space-x-2">
                                 <Checkbox
                                   id={`en-cours-${order.id}`}
                                   checked={order.statut === "en cours de livraison"}
                                   onCheckedChange={() => handleOrderStatusUpdate(order.id, "en cours de livraison")}
                                   className="h-4 w-4"
                                 />
                                <label htmlFor={`en-cours-${order.id}`} className="text-xs text-indigo-600 cursor-pointer">
                                  En cours de livraison
                                </label>
                              </div>

                              <div className="flex items-center space-x-2">
                                 <Checkbox
                                   id={`livre-${order.id}`}
                                   checked={order.statut === "livré"}
                                   onCheckedChange={() => handleOrderStatusUpdate(order.id, "livré")}
                                   className="h-4 w-4"
                                 />
                                <label htmlFor={`livre-${order.id}`} className="text-xs text-success cursor-pointer">
                                  Livré
                                </label>
                              </div>

                              <div className="flex items-center space-x-2">
                                 <Checkbox
                                   id={`rejete-${order.id}`}
                                   checked={order.statut === "rejeté"}
                                   onCheckedChange={() => handleOrderStatusUpdate(order.id, "rejeté")}
                                   className="h-4 w-4"
                                 />
                                <label htmlFor={`rejete-${order.id}`} className="text-xs text-destructive cursor-pointer">
                                  Rejeté
                                </label>
                              </div>

                              <div className="flex items-center space-x-2">
                                 <Checkbox
                                   id={`injoignable-${order.id}`}
                                   checked={order.statut === "injoignable"}
                                   onCheckedChange={() => handleOrderStatusUpdate(order.id, "injoignable")}
                                   className="h-4 w-4"
                                 />
                                <label htmlFor={`injoignable-${order.id}`} className="text-xs text-warning cursor-pointer">
                                  Injoignable
                                </label>
                              </div>
                           </div>
                         </td>

                         <td className="py-3 px-4">
                           <div className="flex flex-col gap-1">
                             <Badge
                               variant="secondary"
                               className={statusColors[order.statut as keyof typeof statusColors]}
                             >
                               {order.statut}
                             </Badge>
                             {order.motifRejet && (
                               <span className="text-xs text-muted-foreground">
                                 {order.motifRejet}
                               </span>
                             )}
                           </div>
                         </td>

                         <td className="py-3 px-4 text-center">
                           {order.fraisLivraison.toLocaleString()} F
                         </td>

                         <td className="py-3 px-4 text-right font-medium">
                           {order.montant.toLocaleString()} F
                         </td>

                         <td className="py-3 px-4 text-center">
                           <Dialog>
                             <DialogTrigger asChild>
                               <Button variant="outline" size="sm">
                                 <Edit className="h-4 w-4" />
                               </Button>
                             </DialogTrigger>
                             <DialogContent className="pointer-events-auto">
                               <DialogHeader>
                                 <DialogTitle>Modifier la commande {order.id}</DialogTitle>
                               </DialogHeader>
                               <div className="space-y-4">
                                 <div>
                                   <label className="text-sm font-medium">Frais de livraison (FCFA)</label>
                                   <Input
                                     type="number"
                                     value={fraisLivraison}
                                     onChange={(e) => setFraisLivraison(e.target.value)}
                                     placeholder={order.fraisLivraison.toString()}
                                   />
                                 </div>

                                  {(order.statut === "rejeté" || order.statut === "injoignable") && (
                                   <div>
                                     <label className="text-sm font-medium">Motif</label>
                                     <Select value={selectedMotif} onValueChange={setSelectedMotif}>
                                       <SelectTrigger>
                                         <SelectValue placeholder="Sélectionner un motif" />
                                       </SelectTrigger>
                                       <SelectContent className="bg-background z-50">
                                         {motifOptions.map(motif => (
                                           <SelectItem key={motif} value={motif}>
                                             {motif}
                                           </SelectItem>
                                         ))}
                                       </SelectContent>
                                     </Select>
                                   </div>
                                 )}

                                 <Button className="w-full">
                                   Sauvegarder les modifications
                                 </Button>
                               </div>
                             </DialogContent>
                           </Dialog>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                </table>
              </div>

              {filteredOrders.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Aucune commande trouvée avec ces filtres.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sheet" className="space-y-0">
          <GoogleSheetViewer
            sheetUrl={sheetsConfig.sheetUrl || ''}
            isConnected={sheetsConfig.isConnected}
            onRefresh={syncWithShopify}
            isLoading={isSyncing}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
