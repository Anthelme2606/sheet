import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Order } from './useOrdersStock';

export interface GoogleSheetsOrder {
  date: string;
  numeroCommande: string;
  nomComplet: string;
  numero: string;
  ville: string;
  note: string;
  nomProduit: string;
  prix: number;
  quantite: number;
  prixTotal: number;
  details: string;
  status: string;
}

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  sheetName: string;
  apiKey: string;
  sheetUrl: string;
  isConnected: boolean;
}

export function useGoogleSheets() {
  const [config, setConfig] = useState<GoogleSheetsConfig>({
    spreadsheetId: '',
    sheetName: 'Commandes',
    apiKey: '',
    sheetUrl: '',
    isConnected: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const updateConfig = useCallback((newConfig: Partial<GoogleSheetsConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  const convertGoogleSheetsToOrder = (gsOrder: GoogleSheetsOrder): Order => {
    return {
      id: gsOrder.numeroCommande,
      produit: gsOrder.nomProduit,
      client: gsOrder.nomComplet,
      pays: "Sénégal", // Par défaut, peut être modifié selon la ville
      statut: gsOrder.status as Order['statut'],
      montant: gsOrder.prixTotal,
      date: gsOrder.date,
      quantite: gsOrder.quantite,
      fraisLivraison: 0, // À calculer ou récupérer
      coutProduit: gsOrder.prix * gsOrder.quantite
    };
  };

  const convertOrderToGoogleSheets = (order: Order): GoogleSheetsOrder => {
    return {
      date: order.date,
      numeroCommande: order.id,
      nomComplet: order.client,
      numero: '', // À récupérer de la source
      ville: order.pays,
      note: '',
      nomProduit: order.produit,
      prix: order.coutProduit / order.quantite,
      quantite: order.quantite,
      prixTotal: order.montant,
      details: '',
      status: order.statut
    };
  };

  const fetchOrdersFromSheet = useCallback(async (): Promise<Order[]> => {
    if (!config.isConnected) {
      throw new Error('Google Sheets non connecté');
    }

    setIsLoading(true);
    try {
      // Ici, nous ferions l'appel à l'API Google Sheets
      // Pour l'instant, simulation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simuler des données récupérées du sheet
      const mockGoogleSheetsData: GoogleSheetsOrder[] = [
        {
          date: new Date().toISOString().split('T')[0],
          numeroCommande: 'ES001',
          nomComplet: 'Moussa Ba',
          numero: '+221771234567',
          ville: 'Dakar',
          note: 'Livraison rapide demandée',
          nomProduit: 'iPhone 15 Pro',
          prix: 450000,
          quantite: 1,
          prixTotal: 450000,
          details: 'Couleur: Noir',
          status: 'commande closée'
        }
      ];

      const orders = mockGoogleSheetsData.map(convertGoogleSheetsToOrder);
      
      toast({
        title: "Synchronisation réussie",
        description: `${orders.length} commandes récupérées depuis Google Sheets`,
      });

      return orders;
    } catch (error) {
      toast({
        title: "Erreur de synchronisation",
        description: "Impossible de récupérer les données de Google Sheets",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [config, toast]);

  const updateOrderStatusInSheet = useCallback(async (orderId: string, newStatus: string): Promise<void> => {
    if (!config.isConnected) {
      return;
    }

    try {
      // Ici, nous mettrions à jour le status dans Google Sheets
      // Pour l'instant, simulation
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log(`Mise à jour du statut de la commande ${orderId} vers ${newStatus} dans Google Sheets`);
      
    } catch (error) {
      console.error('Erreur lors de la mise à jour du status dans Google Sheets:', error);
      toast({
        title: "Erreur de synchronisation",
        description: "Impossible de mettre à jour le status dans Google Sheets",
        variant: "destructive",
      });
    }
  }, [config, toast]);

  const syncOrdersWithSheet = useCallback(async (localOrders: Order[]): Promise<Order[]> => {
    if (!config.isConnected) {
      return localOrders;
    }

    try {
      const sheetOrders = await fetchOrdersFromSheet();
      
      // Fusionner les commandes locales avec celles du sheet
      // Priorité aux données du sheet pour les nouvelles commandes
      const mergedOrders = [...localOrders];
      
      sheetOrders.forEach(sheetOrder => {
        const existingIndex = mergedOrders.findIndex(order => order.id === sheetOrder.id);
        if (existingIndex >= 0) {
          // Mettre à jour la commande existante
          mergedOrders[existingIndex] = sheetOrder;
        } else {
          // Ajouter la nouvelle commande
          mergedOrders.push(sheetOrder);
        }
      });

      return mergedOrders;
    } catch (error) {
      console.error('Erreur lors de la synchronisation:', error);
      return localOrders;
    }
  }, [config, fetchOrdersFromSheet]);

  return {
    config,
    updateConfig,
    isLoading,
    fetchOrdersFromSheet,
    updateOrderStatusInSheet,
    syncOrdersWithSheet,
    convertGoogleSheetsToOrder,
    convertOrderToGoogleSheets
  };
}