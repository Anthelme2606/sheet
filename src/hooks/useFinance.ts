import { useState, useMemo, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { FinanceOrder, FinanceTotals, FinanceFilters } from '@/types/finance';
import { computeFinance, toCsvExportData, generateCsvContent, downloadCsv } from '@/utils/finance';
import { format } from 'date-fns';

export function useFinance() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Local state for filters
  const [filters, setFilters] = useState<FinanceFilters>({
    dateRange: {
      from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      to: new Date(),
    },
    fraisAds: 0,
  });

  // Fetch orders from Supabase
  const {
    data: orders = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['finance-orders', user?.id],
    queryFn: async (): Promise<FinanceOrder[]> => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (error) {
        console.error('Error fetching orders:', error);
        // If orders table doesn't exist, return empty array
        if (error.code === '42P01') {
          console.log('Orders table does not exist');
          return [];
        }
        throw error;
      }

      // Transform database format to FinanceOrder format
      return data?.map(order => ({
        id: order.id,
        produit: order.product_name,
        client: order.client_name,
        pays: order.country,
        statut: order.status as FinanceOrder['statut'],
        montant: order.amount,
        date: order.date,
        quantite: order.quantity,
        fraisLivraison: order.delivery_cost,
        motifRejet: order.rejection_reason,
        coutProduit: order.product_cost,
      })) || [];
    },
    enabled: !!user?.id,
  });

  // Memoized computed totals
  const totals = useMemo(() => {
    return computeFinance(orders, filters);
  }, [orders, filters]);

  // Memoized export data
  const exportData = useMemo(() => {
    return toCsvExportData(orders, filters);
  }, [orders, filters]);

  // Update filters
  const updateDateRange = useCallback((dateRange: { from: Date; to: Date }) => {
    setFilters(prev => ({ ...prev, dateRange }));
  }, []);

  const updateFraisAds = useCallback((fraisAds: number) => {
    setFilters(prev => ({ ...prev, fraisAds }));
  }, []);

  // Export to CSV
  const exportToCsv = useCallback(() => {
    if (exportData.length === 0) {
      toast({
        title: "Aucune donnée",
        description: "Aucune commande à exporter pour la période sélectionnée",
        variant: "destructive",
      });
      return;
    }

    const csvContent = generateCsvContent(exportData);
    const filename = `finance_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    downloadCsv(csvContent, filename);

    toast({
      title: "Export réussi",
      description: `${exportData.length} commandes exportées vers ${filename}`,
    });
  }, [exportData, toast]);

  // Load persisted preferences on mount
  useEffect(() => {
    if (!user?.id) return;

    const loadPrefs = async () => {
      try {
        const { data, error } = await supabase
          .from('user_preferences')
          .select('finance_prefs')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
          console.error('Error loading finance preferences:', error);
          return;
        }

        if (data?.finance_prefs) {
          const prefs = data.finance_prefs;
          setFilters(prev => ({
            dateRange: {
              from: new Date(prefs.from || prev.dateRange.from),
              to: new Date(prefs.to || prev.dateRange.to),
            },
            fraisAds: prefs.fraisAds || 0,
          }));
        }
      } catch (error) {
        console.error('Error loading finance preferences:', error);
      }
    };

    loadPrefs();
  }, [user?.id]);

  // Save preferences when filters change
  useEffect(() => {
    if (!user?.id) return;

    const savePrefs = async () => {
      try {
        const { error } = await supabase
          .from('user_preferences')
          .upsert({
            user_id: user.id,
            finance_prefs: {
              from: filters.dateRange.from.toISOString(),
              to: filters.dateRange.to.toISOString(),
              fraisAds: filters.fraisAds,
            },
          }, {
            onConflict: 'user_id',
          });

        if (error) {
          console.error('Error saving finance preferences:', error);
        }
      } catch (error) {
        console.error('Error saving finance preferences:', error);
      }
    };

    // Debounce saves to avoid too many requests
    const timeoutId = setTimeout(savePrefs, 500);
    return () => clearTimeout(timeoutId);
  }, [user?.id, filters]);

  return {
    orders,
    totals,
    filters,
    exportData,
    isLoading,
    error,
    updateDateRange,
    updateFraisAds,
    exportToCsv,
    refetch,
  };
}
