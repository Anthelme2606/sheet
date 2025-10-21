import { format, startOfDay, endOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import type { FinanceOrder, FinanceTotals, FinanceFilters, FinanceExportData } from "@/types/finance";

/**
 * Format amount in FCFA (West African CFA Franc)
 * Since we're dealing with African markets, we'll use XOF/XAF formatting
 */
export function formatFCFA(amount: number): string {
  // For amounts in FCFA, we use the XOF/XAF format with "F" symbol
  return `${amount.toLocaleString()} F`;
}

/**
 * Compute all finance metrics for the given orders and filters
 */
export function computeFinance(
  orders: FinanceOrder[],
  filters: FinanceFilters
): FinanceTotals {
  // Normalize date range to include entire days and filter orders by date range
  const rangeStart = startOfDay(filters.dateRange.from);
  const rangeEnd = endOfDay(filters.dateRange.to);

  const filteredOrders = orders.filter(order => {
    const orderDate = new Date(order.date);
    return orderDate >= rangeStart && orderDate <= rangeEnd;
  });

  // Only consider delivered orders for financial calculations
  const commandesLivrees = filteredOrders.filter(order => order.statut === 'livré');

  const chiffreAffaireBrut = commandesLivrees.reduce((sum, order) => sum + order.montant, 0);
  const fraisLivraisonTotal = commandesLivrees.reduce((sum, order) => sum + order.fraisLivraison, 0);
  const coutProduitsTotal = commandesLivrees.reduce((sum, order) => sum + (order.coutProduit * order.quantite), 0);

  const soldeNet = chiffreAffaireBrut - fraisLivraisonTotal - coutProduitsTotal - filters.fraisAds;
  const margeNette = chiffreAffaireBrut > 0 ? ((soldeNet / chiffreAffaireBrut) * 100) : 0;

  return {
    chiffreAffaireBrut,
    fraisLivraisonTotal,
    coutProduitsTotal,
    fraisAds: filters.fraisAds,
    soldeNet,
    margeNette,
    commandesLivrees: commandesLivrees.length,
  };
}

/**
 * Convert orders data to CSV export format
 */
export function toCsvExportData(orders: FinanceOrder[], filters: FinanceFilters): FinanceExportData[] {
  const rangeStart = startOfDay(filters.dateRange.from);
  const rangeEnd = endOfDay(filters.dateRange.to);

  const filteredOrders = orders.filter(order => {
    const orderDate = new Date(order.date);
    return orderDate >= rangeStart && orderDate <= rangeEnd;
  });

  const commandesLivrees = filteredOrders.filter(order => order.statut === 'livré');

  return commandesLivrees.map(order => {
    const coutTotal = order.coutProduit * order.quantite;
    const benefice = order.montant - order.fraisLivraison - coutTotal;

    return {
      ID: order.id,
      Client: order.client,
      Produit: order.produit,
      Pays: order.pays,
      Date: format(new Date(order.date), 'dd/MM/yyyy', { locale: fr }),
      Montant: order.montant,
      "Frais livraison": order.fraisLivraison,
      "Coût produit": coutTotal,
      "Bénéfice": benefice,
    };
  });
}

/**
 * Generate CSV content from export data
 */
export function generateCsvContent(data: FinanceExportData[]): string {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(row => Object.values(row).join(','));
  return [headers, ...rows].join('\n');
}

/**
 * Download CSV file
 */
export function downloadCsv(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
