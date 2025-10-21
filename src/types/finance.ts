// Finance module types
export interface FinanceOrder {
  id: string;
  produit: string;
  client: string;
  pays: string;
  statut: "commande closée" | "en cours de livraison" | "livré" | "rejeté" | "injoignable";
  montant: number;
  date: string;
  quantite: number;
  fraisLivraison: number;
  motifRejet?: string;
  coutProduit: number; // Coût d'achat du produit
}

export interface FinanceTotals {
  chiffreAffaireBrut: number; // Total revenue from delivered orders
  fraisLivraisonTotal: number; // Total delivery costs
  coutProduitsTotal: number; // Total product purchase costs
  fraisAds: number; // User-entered ad spend
  soldeNet: number; // Net balance: revenue - (delivery + products + ads)
  margeNette: number; // Net margin percentage
  commandesLivrees: number; // Number of delivered orders
}

export interface FinanceFilters {
  dateRange: {
    from: Date;
    to: Date;
  };
  fraisAds: number;
}

export interface FinanceExportData {
  ID: string;
  Client: string;
  Produit: string;
  Pays: string;
  Date: string;
  Montant: number;
  "Frais livraison": number;
  "Coût produit": number;
  "Bénéfice": number;
}
