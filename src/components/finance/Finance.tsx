import { useMemo } from "react";
import { useFinance } from "@/hooks/useFinance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DateFilter } from "@/components/ui/date-filter";
import { Download, Calculator, TrendingUp, TrendingDown, Megaphone } from "lucide-react";
import { formatFCFA } from "@/utils/finance";

export function Finance() {
  const {
    orders,
    totals,
    filters,
    isLoading,
    updateDateRange,
    updateFraisAds,
    exportToCsv,
  } = useFinance();

  // Memoized filtered orders for display (only delivered orders)
  const commandesLivrees = useMemo(() => {
    return orders.filter(order => order.statut === 'livré');
  }, [orders]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Chargement des données financières...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-semibold">Module Financier</CardTitle>
          <div className="flex gap-2">
            <DateFilter onDateChange={updateDateRange} />
            <Button onClick={exportToCsv} variant="outline">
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
              value={filters.fraisAds}
              onChange={(e) => updateFraisAds(Number(e.target.value) || 0)}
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
                    {formatFCFA(totals.chiffreAffaireBrut)}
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
                    -{formatFCFA(totals.fraisLivraisonTotal)}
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
                    -{formatFCFA(totals.coutProduitsTotal)}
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
                    -{formatFCFA(totals.fraisAds)}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-success" />
                <div>
                  <p className="text-sm text-muted-foreground">Solde Net</p>
                  <p className={`text-2xl font-bold ${totals.soldeNet >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatFCFA(totals.soldeNet)}
                  </p>
                  <Badge variant={totals.margeNette >= 20 ? "default" : totals.margeNette >= 10 ? "secondary" : "destructive"} className="text-xs">
                    {totals.margeNette.toFixed(1)}% marge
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
                        {formatFCFA(order.montant)}
                      </td>
                      <td className="py-3 px-4 text-center text-destructive">
                        -{formatFCFA(order.fraisLivraison)}
                      </td>
                      <td className="py-3 px-4 text-center text-warning">
                        -{formatFCFA(coutTotal)}
                      </td>
                      <td className={`py-3 px-4 text-center font-semibold ${benefice >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {formatFCFA(benefice)}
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
