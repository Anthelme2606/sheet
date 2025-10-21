import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Minus, Package, AlertTriangle } from "lucide-react";
import { useOrdersStock } from "@/hooks/useOrdersStock";
import { useUserUIState } from "@/hooks/useUserUIState";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { getCountriesList, getCurrencyForCountry } from "@/lib/currencies";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { useGoogleSheets } from '@/hooks/useGoogleSheets';

const countries = getCountriesList();

export function Stock() {
  const { fetchOrdersFromSheet } = useGoogleSheets();
  const { stock, updateStock, loading } = useOrdersStock();
  const { state: uiState, saveStockPrefs } = useUserUIState();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();
  const { user } = useAuth();
  const [userCountry, setUserCountry] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [operation, setOperation] = useState<"add" | "remove">("add");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [googleSheetProducts, setGoogleSheetProducts] = useState<any[]>([]);

  // Récupérer le pays de l'utilisateur depuis son profil
  useEffect(() => {
    const loadUserCountry = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('country')
          .eq('id', user.id)
          .maybeSingle();

        if (!error && data?.country) {
          const country = String(data.country);
          setUserCountry(country);
          setSelectedCountry(country); // Pré-sélectionner le pays de l'utilisateur
        }
      } catch (error) {
        console.error('Error loading user country:', error);
      }
    };

    loadUserCountry();
  }, [user?.id]);

  // Initialize from persisted prefs
  useEffect(() => {
    if (!uiState?.stock_prefs) return;
    if (uiState.stock_prefs.lastCountry) setSelectedCountry(uiState.stock_prefs.lastCountry);
    if (uiState.stock_prefs.lastOperation) setOperation(uiState.stock_prefs.lastOperation);
  }, [uiState?.stock_prefs]);

  // Pending prefs accumulation
  const [pendingPrefs, setPendingPrefs] = useState<{ lastCountry?: string | null; lastOperation?: "add" | "remove" | null } | null>(null);

  useEffect(() => {
    if (!pendingPrefs) { registerSaveHandler(null); return; }
    registerSaveHandler(async () => {
      await saveStockPrefs({
        lastCountry: (pendingPrefs.lastCountry ?? selectedCountry) || null,
        lastOperation: (pendingPrefs.lastOperation ?? operation) || null,
      });
      setPendingPrefs(null);
      setDirty(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrefs]);

  // Auto-save preferences when they change (no popup needed)
  useEffect(() => {
    if (pendingPrefs) {
      const autoSave = async () => {
        try {
          await saveStockPrefs({
            lastCountry: (pendingPrefs.lastCountry ?? selectedCountry) || null,
            lastOperation: (pendingPrefs.lastOperation ?? operation) || null,
          });
          setPendingPrefs(null);
          setDirty(false);
        } catch (error) {
          console.error('Failed to auto-save preferences:', error);
        }
      };
      autoSave();
    }
  }, [pendingPrefs, selectedCountry, operation, saveStockPrefs, setDirty]);

  // Hydrate default country from user's profile when prefs missing
  useEffect(() => {
    const loadProfileCountry = async () => {
      if (!user?.id) return;
      // if already have a country in prefs or selected, skip
      if (uiState?.stock_prefs?.lastCountry || selectedCountry) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('country')
        .eq('id', user.id)
        .maybeSingle();
      if (!error && data?.country) {
        const country = String(data.country);
        setSelectedCountry(country);
        // persist silently without unsaved banner
        await saveStockPrefs({ lastCountry: country, lastOperation: uiState?.stock_prefs?.lastOperation ?? operation });
      }
    };
    loadProfileCountry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const onPrefsChange = useCallback((patch: Partial<{ lastCountry: string | null; lastOperation: "add" | "remove" | null }>) => {
    setPendingPrefs({
      lastCountry: selectedCountry || null,
      lastOperation: operation || null,
      ...patch,
    });
    setDirty(true);
  }, [selectedCountry, operation, setDirty]);

  const getStockStatus = (stock: number) => {
    if (stock < 10) return { label: "Critique", color: "bg-destructive text-destructive-foreground" };
    if (stock < 30) return { label: "Faible", color: "bg-warning text-warning-foreground" };
    return { label: "OK", color: "bg-success text-success-foreground" };
  };

  // Compute displayed columns - seulement le pays de l'utilisateur
  type BucketKey = "maroc" | "senegal" | "coteivoire" | "tunisie" | "cameroun";
  const baseColumns: { key: BucketKey; label: string }[] = [
    { key: "maroc", label: "Maroc" },
    { key: "senegal", label: "Sénégal" },
    { key: "coteivoire", label: "C. Ivoire" },
    { key: "tunisie", label: "Tunisie" },
    { key: "cameroun", label: "Cameroun" },
  ];

  const mapCountryToBucket = (country: string): BucketKey => {
    if (!country) return "maroc";
    const direct: Record<string, BucketKey> = {
      "Maroc": "maroc",
      "Sénégal": "senegal",
      "Côte d'Ivoire": "coteivoire",
      "Tunisie": "tunisie",
      "Cameroun": "cameroun",
    };
    if (direct[country]) return direct[country];
    try {
      const info = getCurrencyForCountry(country as any);
      switch (info?.currency) {
        case "XOF": return "senegal";
        case "XAF": return "cameroun";
        case "MAD": return "maroc";
        case "TND": return "tunisie";
        default: return "maroc";
      }
    } catch {
      return "maroc";
    }
  };

  // Récupérer le bucket du pays de l'utilisateur
  const bucketForUser = mapCountryToBucket(userCountry);
  const userColumn = baseColumns.find(col => col.key === bucketForUser);

  const handleStockAdjustment = () => {
    if (!selectedProduct || !selectedCountry || !quantity) return;
    
    updateStock(selectedProduct, selectedCountry, parseInt(quantity), operation);
    
    // Reset form
    setSelectedProduct("");
    setSelectedCountry("");
    setQuantity("");
    setIsDialogOpen(false);
  };

  useEffect(() => {
    const fetchProductsFromSheets = async () => {
      try {
        const orders = await fetchOrdersFromSheet();
        setGoogleSheetProducts(orders);
      } catch (error) {
        console.error('Erreur lors de la récupération des produits depuis Google Sheets:', error);
      }
    };

    fetchProductsFromSheets();
  }, [fetchOrdersFromSheet]);

  const filteredStock = stock.filter(item => googleSheetProducts.map(p => p.produit).includes(item.produit));

  return (
    <div className="space-y-6">
      {loading ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Chargement du stock...</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-xl font-semibold">
              Gestion du stock - {userCountry || 'Pays non défini'}
            </CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Package className="h-4 w-4 mr-2" />
                Ajuster stock
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajustement du stock</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Produit</label>
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un produit" />
                    </SelectTrigger>
                    <SelectContent>
                      {stock.map(item => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.produit}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium">Pays</label>
                  <Select value={selectedCountry} onValueChange={(v) => { setSelectedCountry(v); onPrefsChange({ lastCountry: v }); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un pays" />
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((country) => (
                        <SelectItem key={country} value={country}>
                          {country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium">Opération</label>
                  <div className="flex gap-2 mt-1">
                    <Button 
                      variant={operation === "add" ? "default" : "outline"}
                      size="sm"
                      onClick={() => { setOperation("add"); onPrefsChange({ lastOperation: "add" }); }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Entrée
                    </Button>
                    <Button 
                      variant={operation === "remove" ? "default" : "outline"}
                      size="sm"
                      onClick={() => { setOperation("remove"); onPrefsChange({ lastOperation: "remove" }); }}
                    >
                      <Minus className="h-4 w-4 mr-1" />
                      Sortie
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Quantité</label>
                  <Input 
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="0"
                  />
                </div>

                <Button className="w-full" onClick={handleStockAdjustment}>
                  Confirmer l'ajustement
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {/* Tableau du stock simplifié - seulement produit et stock du pays utilisateur */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Produit</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">
                    Stock {userColumn ? userColumn.label : userCountry}
                  </th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Statut</th>
                </tr>
              </thead>
              <tbody>
                {filteredStock.map((item) => {
                  const userStockValue = userColumn ? item[userColumn.key] : 0;
                  const status = getStockStatus(userStockValue);
                  return (
                    <tr key={item.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium">{item.produit}</td>
                      <td className="py-3 px-4 text-center font-semibold">{userStockValue}</td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {userStockValue < 10 && <AlertTriangle className="h-4 w-4 text-destructive" />}
                          <Badge variant="secondary" className={status.color}>
                            {status.label}
                          </Badge>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Alertes de stock faible pour le pays de l'utilisateur */}
          <div className="mt-6">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">
              Alertes de stock - {userColumn ? userColumn.label : userCountry}
            </h3>
            <div className="space-y-2">
              {filteredStock
                .filter(item => {
                  const userStockValue = userColumn ? item[userColumn.key] : 0;
                  return userStockValue < 30;
                })
                .map(item => {
                  const userStockValue = userColumn ? item[userColumn.key] : 0;
                  return (
                    <div key={item.id} className="flex items-center gap-2 p-2 bg-warning/10 rounded-md">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      <span className="text-sm">
                        <strong>{item.produit}</strong> - Stock faible ({userStockValue} unités)
                      </span>
                    </div>
                  );
                })
              }
            </div>
          </div>
        </CardContent>
      </Card>
      )}
    </div>
  );
}