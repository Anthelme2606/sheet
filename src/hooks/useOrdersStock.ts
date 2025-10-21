import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { getCurrencyForCountry } from '@/lib/currencies';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { useGoogleSheets } from '@/hooks/useGoogleSheets';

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
  const { fetchOrdersFromSheet } = useGoogleSheets();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [stock, setStock] = useState<StockItem[]>(initialStock);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  // Function to save orders data to database
  const saveOrdersToDB = async (ordersData: Order[]) => {
    if (!user?.id) return;

    try {
      const ordersForDB = ordersData.map(item => ({
        user_id: user.id,
        id: item.id,
        product_name: item.produit,
        client_name: item.client,
        country: item.pays,
        status: item.statut,
        amount: item.montant,
        date: item.date,
        quantity: item.quantite,
        delivery_cost: item.fraisLivraison,
        rejection_reason: item.motifRejet,
        product_cost: item.coutProduit,
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('orders')
        .upsert(ordersForDB, { onConflict: 'user_id,id' });

      if (error) {
        // If table doesn't exist, log and continue (don't throw error)
        if (error.code === '42P01') { // Table doesn't exist error
          console.log('Orders table does not exist, cannot save orders data');
          return;
        }
        console.error('Error saving orders to database:', error);
        throw error;
      }
    } catch (error) {
      console.error('Failed to save orders to database:', error);
      throw error;
    }
  };

  // Load orders data from database on mount
  useEffect(() => {
    const loadOrdersFromDB = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*'); // Supprime le filtre `user_id`

        if (error) {
          console.error('Error loading orders:', error);
          // If table doesn't exist, fall back to initial orders
          if (error.code === '42P01') { // Table doesn't exist error
            console.log('Orders table does not exist, using initial orders data');
            setOrders(initialOrders);
            return;
          }
          // Fall back to initial orders if database query fails
          setOrders(initialOrders);
        } else if (data && data.length > 0) {
          // Convert database format to Order format
          const ordersFromDB: Order[] = data.map(item => ({
            id: item.id,
            produit: item.product_name,
            client: item.client_name,
            pays: item.country,
            statut: item.status as Order['statut'],
            montant: item.amount,
            date: item.date,
            quantite: item.quantity,
            fraisLivraison: item.delivery_cost,
            motifRejet: item.rejection_reason,
            coutProduit: item.product_cost,
          }));
          setOrders(ordersFromDB);
        } else {
          // No orders data in database, use initial orders and save them
          setOrders(initialOrders);
          await saveOrdersToDB(initialOrders);
        }
      } catch (error) {
        console.error('Error loading orders from database:', error);
        setOrders(initialOrders);
      } finally {
        setLoading(false);
      }
    };

    loadOrdersFromDB();
  }, [user?.id]);

  // Load stock data from database on mount
  useEffect(() => {
    const loadStockFromDB = async () => {
      if (!user?.id) {
        return;
      }

      try {
        const { data, error } = await supabase
          .from('stock')
          .select('*')
          .eq('user_id', user.id);

        if (error) {
          console.error('Error loading stock:', error);
          // If table doesn't exist, fall back to initial stock
          if (error.code === '42P01') { // Table doesn't exist error
            console.log('Stock table does not exist, using initial stock data');
            setStock(initialStock);
            return;
          }
          // Fall back to initial stock if database query fails
          setStock(initialStock);
        } else if (data && data.length > 0) {
          // Convert database format to StockItem format
          const stockFromDB: StockItem[] = data.map(item => ({
            id: item.product_id,
            produit: item.product_name,
            maroc: item.maroc || 0,
            senegal: item.senegal || 0,
            coteivoire: item.coteivoire || 0,
            tunisie: item.tunisie || 0,
            cameroun: item.cameroun || 0,
            total: (item.maroc || 0) + (item.senegal || 0) + (item.coteivoire || 0) + (item.tunisie || 0) + (item.cameroun || 0)
          }));
          setStock(stockFromDB);
        } else {
          // No stock data in database, use initial stock and save it
          setStock(initialStock);
          await saveStockToDB(initialStock);
        }
      } catch (error) {
        console.error('Error loading stock from database:', error);
        setStock(initialStock);
      }
    };

    loadStockFromDB();
  }, [user?.id]);

  // Function to save stock data to database
  const saveStockToDB = async (stockData: StockItem[]) => {
    if (!user?.id) return;

    try {
      const stockForDB = stockData.map(item => ({
        user_id: user.id,
        product_id: item.id,
        product_name: item.produit,
        maroc: item.maroc,
        senegal: item.senegal,
        coteivoire: item.coteivoire,
        tunisie: item.tunisie,
        cameroun: item.cameroun,
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('stock')
        .upsert(stockForDB, { onConflict: 'user_id,product_id' });

      if (error) {
        // If table doesn't exist, log and continue (don't throw error)
        if (error.code === '42P01') { // Table doesn't exist error
          console.log('Stock table does not exist, cannot save stock data');
          return;
        }
        console.error('Error saving stock to database:', error);
        throw error;
      }
    } catch (error) {
      console.error('Failed to save stock to database:', error);
      throw error;
    }
  }

  // Function to get country key from country name
  const getCountryKey = (country: string): keyof Omit<StockItem, 'id' | 'produit' | 'total'> => {
    const direct = {
      'Maroc': 'maroc',
      'Sénégal': 'senegal',
      'Côte d\'Ivoire': 'coteivoire',
      'Tunisie': 'tunisie',
      'Cameroun': 'cameroun',
    };
    if (direct[country]) return direct[country];

    // Map by currency region for other African countries
    try {
      const info = getCurrencyForCountry(country as any);
      switch (info?.currency) {
        case 'XOF':
          return 'senegal';
        case 'XAF':
          return 'cameroun';
        case 'MAD':
          return 'maroc';
        case 'TND':
          return 'tunisie';
        default:
          return 'maroc';
      }
    } catch {
      return 'maroc';
    }
  };

  const updateOrderStatus = (orderId: string, newStatus: string) => {
    setOrders((currentOrders) => {
      const updatedOrders = currentOrders.map((order) => {
        if (order.id === orderId) {
          const updatedOrder = { ...order, statut: newStatus as Order['statut'] };

          // Si la commande passe à "livré", décrémenter le stock
          if (newStatus === "livré" && order.statut !== "livré") {
            setStock((currentStock) => {
              return currentStock.map((stockItem) => {
                if (stockItem.produit === order.produit) {
                  const countryKey = getCountryKey(order.pays);
                  const newCountryStock = Math.max(0, stockItem[countryKey] - order.quantite);
                  const newStockItem = {
                    ...stockItem,
                    [countryKey]: newCountryStock,
                  } as StockItem;
                  const newTotal = newStockItem.maroc + newStockItem.senegal + newStockItem.coteivoire + newStockItem.tunisie + newStockItem.cameroun;
                  return { ...newStockItem, total: newTotal };
                }
                return stockItem;
              });
            });
          }

          // Si la commande était "livré" et passe à autre chose, réincrémenter le stock
          if (order.statut === "livré" && newStatus !== "livré") {
            setStock((currentStock) => {
              return currentStock.map((stockItem) => {
                if (stockItem.produit === order.produit) {
                  const countryKey = getCountryKey(order.pays);
                  const newCountryStock = stockItem[countryKey] + order.quantite;
                  const newStockItem = {
                    ...stockItem,
                    [countryKey]: newCountryStock,
                  } as StockItem;
                  const newTotal = newStockItem.maroc + newStockItem.senegal + newStockItem.coteivoire + newStockItem.tunisie + newStockItem.cameroun;
                  return { ...newStockItem, total: newTotal };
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
  };

  // Synchronisation des données avec Google Sheets
  useEffect(() => {
    const syncData = async () => {
      try {
        const fetchedOrders = await fetchOrdersFromSheet();
        setOrders(fetchedOrders);

        const stockData = fetchedOrders.reduce((acc, order) => {
          const existingProduct = acc.find(item => item.nomProduit === order.nomProduit);
          if (existingProduct) {
            existingProduct.quantite += order.quantite;
          } else {
            acc.push({
              nomProduit: order.nomProduit,
              quantite: order.quantite,
              prixTotal: order.prixTotal,
            });
          }
          return acc;
        }, []);

        setStock(stockData);
      } catch (error) {
        console.error('Erreur lors de la synchronisation des données avec Google Sheets:', error);
      }
    };

    syncData();
  }, [fetchOrdersFromSheet]);

  return {
    orders,
    stock,
    loading,
    updateOrderStatus,
  };
}