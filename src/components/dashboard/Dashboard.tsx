import { useState } from "react";
import { isWithinInterval, parseISO } from "date-fns";
import { StatsCard } from "@/components/ui/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Package, ShoppingCart, CheckCircle, XCircle, Phone, DollarSign, TrendingUp, Calendar } from "lucide-react";
import { useOrdersStock } from "@/hooks/useOrdersStock";
import { DateFilter } from "@/components/ui/date-filter";

export type DateRange = {
  from: Date;
  to: Date;
};

// Données simulées pour le dashboard
const weeklyData = [
  { day: 'Lun', commandes: 45, revenus: 825000 },
  { day: 'Mar', commandes: 52, revenus: 957500 },
  { day: 'Mer', commandes: 38, revenus: 646000 },
  { day: 'Jeu', commandes: 61, revenus: 1108000 },
  { day: 'Ven', commandes: 48, revenus: 871200 },
  { day: 'Sam', commandes: 67, revenus: 1247300 },
  { day: 'Dim', commandes: 42, revenus: 759000 }
];

// Produits livrés aujourd'hui
const productsDelivered = [
  { produit: "Smartphone Samsung A54", quantite: 12, pourcentage: 85 },
  { produit: "Écouteurs Bluetooth", quantite: 28, pourcentage: 95 },
  { produit: "Montre connectée", quantite: 8, pourcentage: 60 },
  { produit: "Chargeur sans fil", quantite: 15, pourcentage: 75 },
  { produit: "Coque iPhone", quantite: 34, pourcentage: 100 },
  { produit: "Tablette 10 pouces", quantite: 5, pourcentage: 45 }
].sort((a, b) => b.quantite - a.quantite);

export function Dashboard() {
  const { orders } = useOrdersStock();
  const [dateRange, setDateRange] = useState<DateRange>({ 
    from: new Date(), 
    to: new Date() 
  });

  // Filtrer les commandes par date
  const filteredOrders = orders.filter(order => {
    const orderDate = parseISO(order.date);
    return isWithinInterval(orderDate, { 
      start: dateRange.from, 
      end: dateRange.to 
    });
  });

  // Calculer les KPI basés sur les données filtrées
  const deliveredOrders = filteredOrders.filter(order => order.statut === "livré");
  const rejectedOrders = filteredOrders.filter(order => order.statut === "rejeté");
  const unreachableOrders = filteredOrders.filter(order => order.statut === "injoignable");
  
  const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.montant, 0);
  const deliveryRate = filteredOrders.length > 0 ? (deliveredOrders.length / filteredOrders.length) * 100 : 0;

  // Produits livrés dans la période sélectionnée
  const productsDeliveredInPeriod = deliveredOrders.reduce((acc, order) => {
    const existing = acc.find(p => p.produit === order.produit);
    if (existing) {
      existing.quantite += order.quantite;
    } else {
      acc.push({
        produit: order.produit,
        quantite: order.quantite,
        pourcentage: 0 // Sera calculé après
      });
    }
    return acc;
  }, [] as Array<{ produit: string; quantite: number; pourcentage: number }>);

  // Calculer les pourcentages
  const maxQuantity = Math.max(...productsDeliveredInPeriod.map(p => p.quantite), 1);
  productsDeliveredInPeriod.forEach(product => {
    product.pourcentage = Math.round((product.quantite / maxQuantity) * 100);
  });
  productsDeliveredInPeriod.sort((a, b) => b.quantite - a.quantite);

  return (
    <div className="space-y-6">
      {/* Filtre de dates */}
      <Card className="border-0 shadow-sm">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Période d'analyse</span>
          </div>
          <DateFilter onDateChange={setDateRange} />
        </CardContent>
      </Card>
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Commandes reçues"
          value={filteredOrders.length.toString()}
          subtitle="Période sélectionnée"
          trend={{ value: 12.5, isPositive: true }}
          icon={<ShoppingCart className="h-4 w-4" />}
        />
        <StatsCard
          title="Commandes livrées"
          value={deliveredOrders.length.toString()}
          subtitle={`${deliveryRate.toFixed(1)}% taux de livraison`}
          trend={{ value: 8.2, isPositive: true }}
          icon={<CheckCircle className="h-4 w-4" />}
        />
        <StatsCard
          title="Commandes rejetées"
          value={rejectedOrders.length.toString()}
          subtitle={`${((rejectedOrders.length / Math.max(filteredOrders.length, 1)) * 100).toFixed(1)}% du total`}
          trend={{ value: 3.1, isPositive: false }}
          icon={<XCircle className="h-4 w-4" />}
        />
        <StatsCard
          title="Clients injoignables"
          value={unreachableOrders.length.toString()}
          subtitle={`${((unreachableOrders.length / Math.max(filteredOrders.length, 1)) * 100).toFixed(1)}% du total`}
          trend={{ value: 1.8, isPositive: false }}
          icon={<Phone className="h-4 w-4" />}
        />
      </div>

      {/* Revenus Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title="Revenus encaissés"
          value={`${totalRevenue.toLocaleString()} F`}
          subtitle="Cash on Delivery"
          trend={{ value: 15.3, isPositive: true }}
          icon={<DollarSign className="h-4 w-4" />}
        />
        <StatsCard
          title="Marge brute"
          value={`${Math.round(totalRevenue * 0.4).toLocaleString()} F`}
          subtitle="40% de marge"
          trend={{ value: 11.7, isPositive: true }}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatsCard
          title="Coût de livraison"
          value={`${(deliveredOrders.length * 5000).toLocaleString()} F`}
          subtitle="Frais moyens: 5,000 F"
          icon={<Package className="h-4 w-4" />}
        />
      </div>

      {/* Produits livrés aujourd'hui */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Package className="h-5 w-5 text-success" />
            Produits livrés dans la période
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {productsDeliveredInPeriod.length > 0 ? productsDeliveredInPeriod.map((product, index) => (
              <div key={product.produit} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{product.produit}</p>
                    <p className="text-sm text-muted-foreground">
                      {product.quantite} unités livrées
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 min-w-[120px]">
                  <div className="flex-1">
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-success h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${product.pourcentage}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-foreground">{product.quantite}</span>
                    <span className="text-xs text-muted-foreground ml-1">
                      ({product.pourcentage}%)
                    </span>
                  </div>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-muted-foreground">
                Aucune livraison dans la période sélectionnée.
              </div>
            )}
          </div>
          
          {productsDeliveredInPeriod.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total livré dans la période:</span>
                <span className="font-semibold text-foreground">
                  {productsDeliveredInPeriod.reduce((sum, product) => sum + product.quantite, 0)} produits
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Graphiques */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Évolution des commandes</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="commandes" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Revenus quotidiens</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value.toLocaleString()} F`, 'Revenus']} />
                <Bar dataKey="revenus" fill="hsl(var(--success))" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}