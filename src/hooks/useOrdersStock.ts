import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

export interface Order {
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

export interface StockItem {
  id: string;
  produit: string;
  maroc: number;
  senegal: number;
  coteivoire: number;
  tunisie: number;
  cameroun: number;
  total: number;
}

export type DateRange = {
  from: Date;
  to: Date;
};

// Données initiales des commandes avec quantités
const initialOrders: Order[] = [
  { 
    id: "SH001", 
    produit: "Smartphone Samsung A54", 
    client: "Ahmed Hassan", 
    pays: "Maroc", 
    statut: "commande closée",
    montant: 250000,
    date: "2024-01-15",
    quantite: 2,
    fraisLivraison: 5000,
    coutProduit: 200000
  },
  { 
    id: "SH002", 
    produit: "Écouteurs Bluetooth", 
    client: "Fatou Diallo", 
    pays: "Sénégal", 
    statut: "rejeté", 
    montant: 30000,
    date: "2024-01-14",
    quantite: 1,
    fraisLivraison: 3000,
    motifRejet: "refus",
    coutProduit: 20000
  },
  { 
    id: "SH003", 
    produit: "Montre connectée", 
    client: "Koffi Asante", 
    pays: "Côte d'Ivoire", 
    statut: "en cours de livraison", 
    montant: 80000,
    date: "2024-01-14",
    quantite: 1,
    fraisLivraison: 4000,
    motifRejet: "téléphone invalide",
    coutProduit: 60000
  },
  { 
    id: "SH004", 
    produit: "Chargeur sans fil", 
    client: "Amina Souissi", 
    pays: "Tunisie", 
    statut: "livré", 
    montant: 23000,
    date: "2024-01-13",
    quantite: 3,
    fraisLivraison: 2000,
    coutProduit: 15000
  },
  { 
    id: "SH005", 
    produit: "Coque iPhone", 
    client: "Omar Ben Ali", 
    pays: "Maroc", 
    statut: "commande closée", 
    montant: 17000,
    date: "2024-01-13",
    quantite: 2,
    fraisLivraison: 2500,
    coutProduit: 10000
  },
  { 
    id: "SH006", 
    produit: "Tablette 10 pouces", 
    client: "Grace Mbeki", 
    pays: "Cameroun", 
    statut: "en cours de livraison", 
    montant: 185000,
    date: "2024-01-12",
    quantite: 1,
    fraisLivraison: 8000,
    coutProduit: 140000
  }
];

// Stock initial
const initialStock: StockItem[] = [
  {
    id: "P001",
    produit: "Smartphone Samsung A54", 
    maroc: 45,
    senegal: 23,
    coteivoire: 18,
    tunisie: 32,
    cameroun: 28,
    total: 146
  },
  {
    id: "P002", 
    produit: "Écouteurs Bluetooth",
    maroc: 120,
    senegal: 87,
    coteivoire: 65,
    tunisie: 78,
    cameroun: 92,
    total: 442
  },
  {
    id: "P003",
    produit: "Montre connectée", 
    maroc: 8,
    senegal: 5,
    coteivoire: 3,
    tunisie: 12,
    cameroun: 7,
    total: 35
  },
  {
    id: "P004",
    produit: "Chargeur sans fil",
    maroc: 67,
    senegal: 45,
    coteivoire: 52,
    tunisie: 38,
    cameroun: 41,
    total: 243
  },
  {
    id: "P005",
    produit: "Coque iPhone", 
    maroc: 234,
    senegal: 156,
    coteivoire: 189,
    tunisie: 145,
    cameroun: 167,
    total: 891
  },
  {
    id: "P006",
    produit: "Tablette 10 pouces",
    maroc: 15,
    senegal: 8,
    coteivoire: 12,
    tunisie: 6,
    cameroun: 9,
    total: 50
  }
];

export function useOrdersStock() {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [stock, setStock] = useState<StockItem[]>(initialStock);
  const { toast } = useToast();

  const getCountryKey = (country: string): keyof Omit<StockItem, 'id' | 'produit' | 'total'> => {
    const countryMap: Record<string, keyof Omit<StockItem, 'id' | 'produit' | 'total'>> = {
      'Maroc': 'maroc',
      'Sénégal': 'senegal',
      'Côte d\'Ivoire': 'coteivoire',
      'Tunisie': 'tunisie',
      'Cameroun': 'cameroun'
    };
    return countryMap[country] || 'maroc';
  };

  const updateOrderStatus = useCallback((orderId: string, newStatus: string) => {
    setOrders(currentOrders => {
      const updatedOrders = currentOrders.map(order => {
        if (order.id === orderId) {
          const updatedOrder = { ...order, statut: newStatus as Order['statut'] };
          
          // Si la commande passe à "livré", décrémenter le stock
          if (newStatus === "livré" && order.statut !== "livré") {
            setStock(currentStock => {
              return currentStock.map(stockItem => {
                if (stockItem.produit === order.produit) {
                  const countryKey = getCountryKey(order.pays);
                  const newCountryStock = Math.max(0, stockItem[countryKey] - order.quantite);
                  const newStockItem = {
                    ...stockItem,
                    [countryKey]: newCountryStock
                  };
                  const newTotal = newStockItem.maroc + newStockItem.senegal + newStockItem.coteivoire + newStockItem.tunisie + newStockItem.cameroun;
                  
                  return {
                    ...newStockItem,
                    total: newTotal
                  };
                }
                return stockItem;
              });
            });
          }
          
          // Si la commande était "livré" et passe à autre chose, réincrémenter le stock
          if (order.statut === "livré" && newStatus !== "livré") {
            setStock(currentStock => {
              return currentStock.map(stockItem => {
                if (stockItem.produit === order.produit) {
                  const countryKey = getCountryKey(order.pays);
                  const newCountryStock = stockItem[countryKey] + order.quantite;
                  const newStockItem = {
                    ...stockItem,
                    [countryKey]: newCountryStock
                  };
                  const newTotal = newStockItem.maroc + newStockItem.senegal + newStockItem.coteivoire + newStockItem.tunisie + newStockItem.cameroun;
                  
                  return {
                    ...newStockItem,
                    total: newTotal
                  };
                }
                return stockItem;
              });
            });
          }
          
          return updatedOrder;
        }
        return order;
      });
      
      return updatedOrders;
    });

    toast({
      title: "Statut mis à jour",
      description: `Commande ${orderId} marquée comme ${newStatus}${newStatus === 'livré' ? ' - Stock automatiquement ajusté' : ''}`,
    });
  }, [toast]);

  const updateStock = useCallback((productId: string, country: string, quantity: number, operation: 'add' | 'remove') => {
    setStock(currentStock => {
      return currentStock.map(item => {
        if (item.id === productId) {
          const countryKey = getCountryKey(country);
          const currentValue = item[countryKey];
          const newValue = operation === 'add' 
            ? currentValue + quantity 
            : Math.max(0, currentValue - quantity);
          
          const newStockItem = {
            ...item,
            [countryKey]: newValue
          };
          const newTotal = newStockItem.maroc + newStockItem.senegal + newStockItem.coteivoire + newStockItem.tunisie + newStockItem.cameroun;

          return {
            ...newStockItem,
            total: newTotal
          };
        }
        return item;
      });
    });

    toast({
      title: "Stock mis à jour",
      description: `${quantity} unités ${operation === 'add' ? 'ajoutées au' : 'retirées du'} stock`,
    });
  }, [toast]);

  return {
    orders,
    stock,
    updateOrderStatus,
    updateStock
  };
}