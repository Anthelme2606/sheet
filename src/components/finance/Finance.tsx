import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DateFilter, DateRange } from "@/components/ui/date-filter";
import { useOrdersStock } from "@/hooks/useOrdersStock";
import { Download, Calculator, TrendingUp, TrendingDown, Megaphone } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useUserUIState } from "@/hooks/useUserUIState";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { CurrencyDisplay } from "@/components/ui/currency-display";

export function Finance() {
  const { orders } = useOrdersStock();
  const { state: uiState, saveFinancePrefs } = useUserUIState();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();
  const [selectedDateRange, setSelectedDateRange] = useState<DateRange>({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    to: new Date()
  });
  const [fraisAds, setFraisAds] = useState<number>(0);

  // Load persisted finance prefs
  useEffect(() => {
    if (!uiState?.finance_prefs) return;
    const f = uiState.finance_prefs;
    setSelectedDateRange({ from: new Date(f.from), to: new Date(f.to) });
    setFraisAds(f.fraisAds ?? 0);
  }, [uiState?.finance_prefs]);

  // Register save handler when changes pending
  useEffect(() => {
    registerSaveHandler(async () => {
      await saveFinancePrefs({
        from: selectedDateRange.from.toISOString(),
        to: selectedDateRange.to.toISOString(),
        fraisAds,
      });
      setDirty(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDateRange.from, selectedDateRange.to, fraisAds]);

  // Filtrer les commandes par date
  const filteredOrders = orders.filter(order => {
    const orderDate = new Date(order.date);
    return orderDate >= selectedDateRange.from && orderDate <= selectedDateRange.to;
  });

  // Calculer les métriques financières
  const commandesLivrees = filteredOrders.filter(order => order.statut === 'livré');

  const chiffreAffaireBrut = commandesLivrees.reduce((sum, order) => sum + order.montant, 0);
  const fraisLivraisonTotal = commandesLivrees.reduce((sum, order) => sum + order.fraisLivraison, 0);
  const coutProduitsTotal = commandesLivrees.reduce((sum, order) => sum + (order.coutProduit * order.quantite), 0);
  const soldeNet = chiffreAffaireBrut - fraisLivraisonTotal - coutProduitsTotal - fraisAds;

  const margeNette = chiffreAffaireBrut > 0 ? ((soldeNet / chiffreAffaireBrut) * 100) : 0;

  // Données pour export
  const dataForExport = commandesLivrees.map(order => ({
    ID: order.id,
    Client: order.client,
    Produit: order.produit,
    Pays: order.pays,
    Date: format(order.date, 'dd/MM/yyyy', { locale: fr }),
    Montant: order.montant,
    "Frais livraison": order.fraisLivraison,
    "Coût produit": order.coutProduit * order.quantite,
    "Bénéfice": order.montant - order.fraisLivraison - (order.coutProduit * order.quantite)
  }));

  const exportToCSV = () => {
    if (dataForExport.length === 0) return;

    const headers = Object.keys(dataForExport[0]).join(',');
    const csvContent = [
      headers,
      ...dataForExport.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `finance_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-semibold">Module Financier</CardTitle>
          <div className="flex gap-2">
            <DateFilter onDateChange={setSelectedDateRange} />
            <Button onClick={exportToCSV} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Saisie Frais Publicité */}
          <div className="mb-6 p-4 bg-muted/30 rounded-lg">
            <Label htmlFor="frais-ads" className="text-sm font-medium">Frais de Publicité (FCFA)</Label>
            <Input
              id="frais-ads"
              type="number"
              value={fraisAds}
              onChange={(e) => setFraisAds(Number(e.target.value) || 0)}
              placeholder="Saisir les frais publicitaires"
              className="mt-2 max-w-xs"
            />
          </div>

          {/* KPIs Financiers */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">CA Brut</p>
                  <p className="text-2xl font-bold">
                    <CurrencyDisplay amount={chiffreAffaireBrut} />
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-destructive" />
                <div>
                  <p className="text-sm text-muted-foreground">Frais Livraison</p>
                  <p className="text-2xl font-bold text-destructive">
                    -<CurrencyDisplay amount={fraisLivraisonTotal} />
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-warning" />
                <div>
                  <p className="text-sm text-muted-foreground">Coût Produits</p>
                  <p className="text-2xl font-bold text-warning">
                    -<CurrencyDisplay amount={coutProduitsTotal} />
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Frais Publicité</p>
                  <p className="text-2xl font-bold text-orange-500">
                    -<CurrencyDisplay amount={fraisAds} />
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-success" />
                <div>
                  <p className="text-sm text-muted-foreground">Solde Net</p>
                  <p className={`text-2xl font-bold ${soldeNet >= 0 ? 'text-success' : 'text-destructive'}`}>
                    <CurrencyDisplay amount={soldeNet} />
                  </p>
                  <Badge variant={margeNette >= 20 ? "default" : margeNette >= 10 ? "secondary" : "destructive"} className="text-xs">
                    {margeNette.toFixed(1)}% marge
                  </Badge>
                </div>
              </div>
            </Card>
          </div>

          {/* Tableau détaillé */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Commande</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Client</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Produit</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Montant</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Frais Liv.</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Coût Prod.</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Bénéfice</th>
                </tr>
              </thead>
              <tbody>
                {commandesLivrees.map(order => {
                  const coutTotal = order.coutProduit * order.quantite;
                  const benefice = order.montant - order.fraisLivraison - coutTotal;

                  return (
                    <tr key={order.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium">{order.id}</td>
                      <td className="py-3 px-4">{order.client}</td>
                      <td className="py-3 px-4">{order.produit}</td>
                      <td className="py-3 px-4 text-center font-semibold">
                        <CurrencyDisplay amount={order.montant} />
                      </td>
                      <td className="py-3 px-4 text-center text-destructive">
                        -<CurrencyDisplay amount={order.fraisLivraison} />
                      </td>
                      <td className="py-3 px-4 text-center text-warning">
                        -<CurrencyDisplay amount={coutTotal} />
                      </td>
                      <td className={`py-3 px-4 text-center font-semibold ${benefice >= 0 ? 'text-success' : 'text-destructive'}`}>
                        <CurrencyDisplay amount={benefice} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
