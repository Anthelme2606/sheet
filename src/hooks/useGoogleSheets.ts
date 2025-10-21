import { useState, useCallback, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Order } from './useOrdersStock';
import { useUserUIState } from '@/hooks/useUserUIState';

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
  const { state: uiState, saveSheetsConfig, getSheetsConfig } = useUserUIState();
  const [config, setConfig] = useState<GoogleSheetsConfig>({
    spreadsheetId: '',
    sheetName: 'Commandes',
    apiKey: '',
    sheetUrl: '',
    isConnected: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [syncInterval, setSyncInterval] = useState<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const updateConfig = useCallback((newConfig: Partial<GoogleSheetsConfig>) => {
    setConfig(prev => {
      const updated: GoogleSheetsConfig = { ...prev, ...newConfig } as GoogleSheetsConfig;

      // Persist per-user when possible (fire-and-forget)
      try {
        saveSheetsConfig({
          spreadsheetId: updated.spreadsheetId,
          sheetName: updated.sheetName,
          apiKey: updated.apiKey,
          sheetUrl: updated.sheetUrl,
          isConnected: !!updated.isConnected,
        });
      } catch {}

      // Si la connexion change, déclencher la synchronisation
      if (newConfig.isConnected && newConfig.isConnected !== prev.isConnected) {
        setTimeout(() => {
          syncWithOrders();
        }, 1000);
      }

      return updated;
    });
  }, [saveSheetsConfig]);

  const convertGoogleSheetsToOrder = useCallback((gsOrder: GoogleSheetsOrder): Order => {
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
  }, []);

  const convertOrderToGoogleSheets = useCallback((order: Order): GoogleSheetsOrder => {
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
  }, []);

  const fetchOrdersFromSheet = useCallback(async (): Promise<Order[]> => {
    if (!config.isConnected) {
      throw new Error('Google Sheets non connecté');
    }

    setIsLoading(true);
    try {
      // Ici, nous ferions l'appel à l'API Google Sheets
      // Pour l'instant, simulation avec des données réalistes
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Simuler des données récupérées du sheet avec différentes dates
      const mockGoogleSheetsData: GoogleSheetsOrder[] = [
        {
          date: new Date().toISOString().split('T')[0], // Aujourd'hui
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
        },
        {
          date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Hier
          numeroCommande: 'ES002',
          nomComplet: 'Aïcha Diallo',
          numero: '+221776543210',
          ville: 'Thiès',
          note: 'Livraison urgente',
          nomProduit: 'Samsung Galaxy S24',
          prix: 380000,
          quantite: 2,
          prixTotal: 760000,
          details: 'Couleur: Blanc',
          status: 'livré'
        },
        {
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Il y a 2 jours
          numeroCommande: 'ES003',
          nomComplet: 'Amadou Sow',
          numero: '+221789012345',
          ville: 'Saint-Louis',
          note: 'Commande standard',
          nomProduit: 'AirPods Pro',
          prix: 150000,
          quantite: 1,
          prixTotal: 150000,
          details: '',
          status: 'en cours de livraison'
        }
      ];

      const orders = mockGoogleSheetsData.map(convertGoogleSheetsToOrder);
      setLastSync(new Date());

      console.log('Données récupérées depuis Google Sheets:', mockGoogleSheetsData);
      console.log('Commandes converties:', orders);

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
  }, [config, toast, convertGoogleSheetsToOrder]);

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

  // Fonction de synchronisation automatique avec les commandes locales
  const syncWithOrders = useCallback(async () => {
    if (!config.isConnected) return;

    try {
      setIsLoading(true);

      // Simuler la récupération des commandes depuis une source locale
      // Dans un vrai environnement, ceci viendrait de votre hook useOrdersStock
      const localOrders: Order[] = [];

      const updatedOrders = await syncOrdersWithSheet(localOrders);
      setLastSync(new Date());

      toast({
        title: "Synchronisation automatique",
        description: `Données synchronisées avec Google Sheets`,
      });

      return updatedOrders;
    } catch (error) {
      console.error('Erreur lors de la synchronisation automatique:', error);
      toast({
        title: "Erreur de synchronisation",
        description: "Impossible de synchroniser avec Google Sheets",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [config, syncOrdersWithSheet, toast]);

  // Nettoyer l'intervalle lors du démontage
  useEffect(() => {
    return () => {
      if (syncInterval) {
        clearInterval(syncInterval);
      }
    };
  }, [syncInterval]);

  // Hydrate config from per-user state (and local cache) on mount/changes
  useEffect(() => {
    const sc = uiState?.sheets_config ?? getSheetsConfig();
    if (sc) {
      setConfig(prev => ({
        spreadsheetId: sc.spreadsheetId || prev.spreadsheetId,
        sheetName: sc.sheetName || prev.sheetName,
        apiKey: sc.apiKey || prev.apiKey,
        sheetUrl: sc.sheetUrl || prev.sheetUrl,
        isConnected: !!sc.isConnected,
      }));
    }
  }, [uiState?.sheets_config, getSheetsConfig]);

  return {
    config,
    updateConfig,
    isLoading,
    lastSync,
    fetchOrdersFromSheet,
    updateOrderStatusInSheet,
    syncOrdersWithSheet,
    syncWithOrders,
    convertGoogleSheetsToOrder,
    convertOrderToGoogleSheets
  };
}
