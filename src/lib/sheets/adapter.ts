import { parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

export interface Order {
  id: string;
  date: string;
  client: string;
  produit: string;
  montant: number;
  fraisLivraison: number;
  coutProduit: number;
  statut: 'received' | 'delivered' | 'rejected' | 'unreachable' | 'pending';
}

export interface DateRange {
  from: Date;
  to: Date;
}

export interface Stats {
  totalOrders: number;
  deliveredOrders: number;
  rejectedOrders: number;
  unreachableOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  deliveryRate: number;
  netMargin: number;
}

/**
 * Convert raw data from Google Sheets or CSV/Excel to Order format
 */
export function convertToOrders(rawData: any[]): Order[] {
  return rawData.map(row => ({
    id: row.id,
    date: row.date,
    client: row.client,
    produit: row.produit,
    montant: parseFloat(row.montant),
    fraisLivraison: parseFloat(row.frais_livraison),
    coutProduit: parseFloat(row.cout_produit),
    statut: mapStatus(row.statut),
  }));
}

/**
 * Map localized status to standardized status
 */
function mapStatus(status: string): Order['statut'] {
  const statusMap: Record<string, Order['statut']> = {
    'reçu': 'received',
    'livré': 'delivered',
    'rejeté': 'rejected',
    'injoignable': 'unreachable',
    'en attente': 'pending',
  };
  return statusMap[status.toLowerCase()] || 'pending';
}

/**
 * Filter orders by date range
 */
export function filterOrdersByDate(orders: Order[], dateRange: DateRange): Order[] {
  const rangeStart = startOfDay(dateRange.from);
  const rangeEnd = endOfDay(dateRange.to);

  return orders.filter(order => {
    const orderDate = parseISO(order.date);
    return isWithinInterval(orderDate, { start: rangeStart, end: rangeEnd });
  });
}

/**
 * Compute statistics for dashboard analytics
 */
export function computeStats(orders: Order[]): Stats {
  const deliveredOrders = orders.filter(order => order.statut === 'delivered');
  const rejectedOrders = orders.filter(order => order.statut === 'rejected');
  const unreachableOrders = orders.filter(order => order.statut === 'unreachable');
  const pendingOrders = orders.filter(order => order.statut === 'pending');

  const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.montant, 0);
  const deliveryRate = orders.length > 0 ? (deliveredOrders.length / orders.length) * 100 : 0;

  const totalOrders = orders.length;
  const netMargin = totalRevenue > 0
    ? ((totalRevenue - deliveredOrders.reduce((sum, order) => sum + order.fraisLivraison + order.coutProduit, 0)) / totalRevenue) * 100
    : 0;

  return {
    totalOrders,
    deliveredOrders: deliveredOrders.length,
    rejectedOrders: rejectedOrders.length,
    unreachableOrders: unreachableOrders.length,
    pendingOrders: pendingOrders.length,
    totalRevenue,
    deliveryRate,
    netMargin,
  };
}