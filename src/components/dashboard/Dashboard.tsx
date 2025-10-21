import { useState, useEffect } from "react";
import { isWithinInterval, parseISO } from "date-fns";
import { StatsCard } from "@/components/ui/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Package, ShoppingCart, CheckCircle, XCircle, Phone, DollarSign, TrendingUp, Calendar } from "lucide-react";
import { useOrdersStock } from "@/hooks/useOrdersStock";
import { DateFilter } from "@/components/ui/date-filter";
import { filterOrdersByDate, computeStats } from '@/lib/sheets/adapter';
import { useGoogleSheets } from '@/hooks/useGoogleSheets';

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

export function Dashboard() {
  const { fetchOrdersFromSheet } = useGoogleSheets();
  const [orders, setOrders] = useState([]);
  const [dateRange, setDateRange] = useState<DateRange>({ 
    from: new Date(), 
    to: new Date() 
  });
  const [products, setProducts] = useState<string[]>([]);

  // Récupérer les commandes depuis Google Sheets
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const fetchedOrders = await fetchOrdersFromSheet();
        setOrders(fetchedOrders);
      } catch (error) {
        console.error('Erreur lors de la récupération des données depuis Google Sheets:', error);
      }
    };

    fetchOrders();
  }, [fetchOrdersFromSheet]);

  // Filtrer les commandes par date
  const filteredOrders = filterOrdersByDate(orders, dateRange);

  // Calculer les statistiques basées sur les commandes filtrées
  const stats = computeStats(filteredOrders);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const orders = await fetchOrdersFromSheet();
        const productNames = orders.map(order => order.produit);
        setProducts(productNames);
      } catch (error) {
        console.error('Erreur lors de la récupération des produits depuis Google Sheets:', error);
      }
    };

    fetchProducts();
  }, [fetchOrdersFromSheet]);

  console.log('Plage de dates sélectionnée:', dateRange);
  console.log('Commandes filtrées:', filteredOrders);
  console.log('Statistiques calculées:', stats);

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
          value={stats.totalOrders.toString()}
          subtitle="Période sélectionnée"
          trend={{ value: 12.5, isPositive: true }}
          icon={<ShoppingCart className="h-4 w-4" />}
        />
        <StatsCard
          title="Commandes livrées"
          value={stats.deliveredOrders.toString()}
          subtitle={`${stats.deliveryRate.toFixed(1)}% taux de livraison`}
          trend={{ value: 8.2, isPositive: true }}
          icon={<CheckCircle className="h-4 w-4" />}
        />
        <StatsCard
          title="Commandes rejetées"
          value={stats.rejectedOrders.toString()}
          subtitle={`${((stats.rejectedOrders / Math.max(stats.totalOrders, 1)) * 100).toFixed(1)}% du total`}
          trend={{ value: 3.1, isPositive: false }}
          icon={<XCircle className="h-4 w-4" />}
        />
        <StatsCard
          title="Clients injoignables"
          value={stats.unreachableOrders.toString()}
          subtitle={`${((stats.unreachableOrders / Math.max(stats.totalOrders, 1)) * 100).toFixed(1)}% du total`}
          trend={{ value: 1.8, isPositive: false }}
          icon={<Phone className="h-4 w-4" />}
        />
      </div>

      {/* Revenus Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title="Revenus encaissés"
          value={`${stats.totalRevenue.toLocaleString()} F`}
          subtitle="Cash on Delivery"
          trend={{ value: 15.3, isPositive: true }}
          icon={<DollarSign className="h-4 w-4" />}
        />
        <StatsCard
          title="Marge brute"
          value={`${Math.round(stats.netMargin).toLocaleString()}%`}
          subtitle="Marge nette"
          trend={{ value: 11.7, isPositive: true }}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatsCard
          title="Coût de livraison"
          value={`${(stats.deliveredOrders * 5000).toLocaleString()} F`}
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
            {products.length > 0 ? products.map((product, index) => (
              <div key={product} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{product}</p>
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
          
          {products.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total livré dans la période:</span>
                <span className="font-semibold text-foreground">
                  {products.reduce((sum, product) => sum + product.quantite, 0)} produits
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

      {/* Données des commandes */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Données des commandes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">ID</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Nom complet</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Téléphone</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Lieu de livraison</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Pays</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Nom du produit</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Prix du produit</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Quantité</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Prix total</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Frais de livraison</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order, index) => (
                  <tr key={index} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">{order.date}</td>
                    <td className="py-3 px-4">{order.id}</td>
                    <td className="py-3 px-4">{order.nomComplet}</td>
                    <td className="py-3 px-4">{order.telephone}</td>
                    <td className="py-3 px-4">{order.lieuLivraison}</td>
                    <td className="py-3 px-4">{order.pays}</td>
                    <td className="py-3 px-4">{order.nomProduit}</td>
                    <td className="py-3 px-4">{order.prixProduit}</td>
                    <td className="py-3 px-4">{order.quantite}</td>
                    <td className="py-3 px-4">{order.prixTotal}</td>
                    <td className="py-3 px-4">{order.fraisLivraison}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}