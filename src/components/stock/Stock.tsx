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

const countries = [
  { key: "maroc", label: "Maroc" },
  { key: "senegal", label: "Sénégal" },
  { key: "coteivoire", label: "Côte d'Ivoire" },
  { key: "tunisie", label: "Tunisie" },
  { key: "cameroun", label: "Cameroun" }
];

export function Stock() {
  const { stock, updateStock } = useOrdersStock();
  const { state: uiState, saveStockPrefs } = useUserUIState();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [operation, setOperation] = useState<"add" | "remove">("add");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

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

  const handleStockAdjustment = () => {
    if (!selectedProduct || !selectedCountry || !quantity) return;
    
    updateStock(selectedProduct, selectedCountry, parseInt(quantity), operation);
    
    // Reset form
    setSelectedProduct("");
    setSelectedCountry("");
    setQuantity("");
    setIsDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-semibold">Gestion du stock</CardTitle>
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
                      {countries.map(country => (
                        <SelectItem key={country.key} value={country.label}>
                          {country.label}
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
          {/* Tableau du stock */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Produit</th>
                  <th className="text-center py-3 px-2 font-medium text-muted-foreground">Maroc</th>
                  <th className="text-center py-3 px-2 font-medium text-muted-foreground">Sénégal</th>
                  <th className="text-center py-3 px-2 font-medium text-muted-foreground">C. Ivoire</th>
                  <th className="text-center py-3 px-2 font-medium text-muted-foreground">Tunisie</th>
                  <th className="text-center py-3 px-2 font-medium text-muted-foreground">Cameroun</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Total</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Statut</th>
                </tr>
              </thead>
              <tbody>
                {stock.map(item => {
                  const status = getStockStatus(item.total);
                  return (
                    <tr key={item.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium">{item.produit}</td>
                      <td className="py-3 px-2 text-center">{item.maroc}</td>
                      <td className="py-3 px-2 text-center">{item.senegal}</td>
                      <td className="py-3 px-2 text-center">{item.coteivoire}</td>
                      <td className="py-3 px-2 text-center">{item.tunisie}</td>
                      <td className="py-3 px-2 text-center">{item.cameroun}</td>
                      <td className="py-3 px-4 text-center font-semibold">{item.total}</td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {item.total < 10 && <AlertTriangle className="h-4 w-4 text-destructive" />}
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

          {/* Alertes de stock faible */}
          <div className="mt-6">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Alertes de stock</h3>
            <div className="space-y-2">
              {stock
                .filter(item => item.total < 30)
                .map(item => (
                  <div key={item.id} className="flex items-center gap-2 p-2 bg-warning/10 rounded-md">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span className="text-sm">
                      <strong>{item.produit}</strong> - Stock faible ({item.total} unités)
                    </span>
                  </div>
                ))
              }
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}