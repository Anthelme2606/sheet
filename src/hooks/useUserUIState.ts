import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export type OrdersFilters = {
  search: string;
  status: string;
  country: string;
  from: string; // ISO date
  to: string;   // ISO date
};

export type StockPrefs = {
  lastCountry?: string | null;
  lastOperation?: "add" | "remove" | null;
};

export type FinancePrefs = {
  from: string; // ISO
  to: string;   // ISO
  fraisAds: number;
};

export type SheetsConfig = {
  spreadsheetId: string;
  sheetName: string;
  apiKey: string;
  sheetUrl: string;
  isConnected: boolean;
} | null;

export type UserUIState = {
  user_id: string;
  orders_filters: OrdersFilters | null;
  stock_prefs: StockPrefs | null;
  finance_prefs: FinancePrefs | null;
  sheets_config?: SheetsConfig; // optional for backward compatibility
  updated_at?: string;
};

const defaultOrdersFilters = (): OrdersFilters => ({
  search: "",
  status: "all",
  country: "all",
  from: new Date().toISOString(),
  to: new Date().toISOString(),
});

export function useUserUIState() {
  const { user } = useAuth();
  const [state, setState] = useState<UserUIState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canQuery = !!user?.id;

  const fetchState = useCallback(async () => {
    if (!canQuery) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("user_ui_state")
        .select("user_id, orders_filters, stock_prefs, finance_prefs, sheets_config, updated_at")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        const payload: UserUIState = {
          user_id: user!.id,
          orders_filters: defaultOrdersFilters(),
          stock_prefs: null,
          finance_prefs: null,
          sheets_config: null,
        };
        const { data: inserted, error: insertError } = await supabase
          .from("user_ui_state")
          .upsert(payload, { onConflict: "user_id" })
          .select("user_id, orders_filters, stock_prefs, finance_prefs, sheets_config, updated_at")
          .single();
        if (insertError) throw insertError;
        const ui = inserted as UserUIState;
        setState(ui);
        // cache local
        try { localStorage.setItem(`sheets_config:${user!.id}`, JSON.stringify(ui.sheets_config ?? null)); } catch {}
      } else {
        const ui = data as UserUIState;
        setState(ui);
        // cache local
        try { localStorage.setItem(`sheets_config:${user!.id}`, JSON.stringify(ui.sheets_config ?? null)); } catch {}
      }
    } catch (e: any) {
      setError(e?.message ?? "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [canQuery, user?.id]);

  const saveOrdersFilters = useCallback(async (filters: OrdersFilters) => {
    if (!canQuery) return;
    const payload: UserUIState = {
      user_id: user!.id,
      orders_filters: filters,
      stock_prefs: state?.stock_prefs ?? null,
      finance_prefs: state?.finance_prefs ?? null,
    };
    const { data, error } = await supabase
      .from("user_ui_state")
      .upsert(payload, { onConflict: "user_id" })
      .select("user_id, orders_filters, stock_prefs, finance_prefs, sheets_config, updated_at")
      .single();
    if (error) throw error;
    setState(data as UserUIState);
  }, [canQuery, state?.stock_prefs, state?.finance_prefs, user?.id]);

  const saveStockPrefs = useCallback(async (prefs: StockPrefs) => {
    if (!canQuery) return;
    const payload: UserUIState = {
      user_id: user!.id,
      orders_filters: state?.orders_filters ?? null,
      stock_prefs: prefs,
      finance_prefs: state?.finance_prefs ?? null,
    };
    const { data, error } = await supabase
      .from("user_ui_state")
      .upsert(payload, { onConflict: "user_id" })
      .select("user_id, orders_filters, stock_prefs, finance_prefs, sheets_config, updated_at")
      .single();
    if (error) throw error;
    setState(data as UserUIState);
  }, [canQuery, state?.orders_filters, state?.finance_prefs, user?.id]);

  const saveFinancePrefs = useCallback(async (prefs: FinancePrefs) => {
    if (!canQuery) return;
    const payload: UserUIState = {
      user_id: user!.id,
      orders_filters: state?.orders_filters ?? null,
      stock_prefs: state?.stock_prefs ?? null,
      finance_prefs: prefs,
    };
    const { data, error } = await supabase
      .from("user_ui_state")
      .upsert(payload, { onConflict: "user_id" })
      .select("user_id, orders_filters, stock_prefs, finance_prefs, sheets_config, updated_at")
      .single();
    if (error) throw error;
    setState(data as UserUIState);
  }, [canQuery, state?.orders_filters, state?.stock_prefs, user?.id]);

  useEffect(() => { fetchState(); }, [fetchState]);

  // Save per-user Google Sheets config
  const saveSheetsConfig = useCallback(async (sheets: NonNullable<SheetsConfig>) => {
    if (!canQuery) return;
    const payload: UserUIState = {
      user_id: user!.id,
      orders_filters: state?.orders_filters ?? null,
      stock_prefs: state?.stock_prefs ?? null,
      finance_prefs: state?.finance_prefs ?? null,
      sheets_config: sheets,
    };
    const { data, error } = await supabase
      .from("user_ui_state")
      .upsert(payload, { onConflict: "user_id" })
      .select("user_id, orders_filters, stock_prefs, finance_prefs, sheets_config, updated_at")
      .single();
    if (error) throw error;
    const ui = data as UserUIState;
    setState(ui);
    try { localStorage.setItem(`sheets_config:${user!.id}`, JSON.stringify(ui.sheets_config ?? null)); } catch {}
  }, [canQuery, state?.orders_filters, state?.stock_prefs, state?.finance_prefs, user?.id]);

  // Hydratation locale au premier rendu (si DB pas encore prête)
  useEffect(() => {
    if (!user?.id) return;
    try {
      const raw = localStorage.getItem(`sheets_config:${user.id}`);
      if (raw && state?.sheets_config == null) {
        const parsed = JSON.parse(raw);
        if (parsed) setState((prev) => ({ ...(prev ?? { user_id: user.id, orders_filters: null, stock_prefs: null, finance_prefs: null }), sheets_config: parsed }));
      }
    } catch {}
  }, [user?.id]);

  // Sync multi-onglets
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (!user?.id) return;
      if (e.key === `sheets_config:${user.id}` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setState((prev) => ({ ...(prev ?? { user_id: user.id, orders_filters: null, stock_prefs: null, finance_prefs: null }), sheets_config: parsed }));
        } catch {}
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [user?.id]);

  const getSheetsConfig = () => state?.sheets_config ?? null;

  return { state, loading, error, fetchState, saveOrdersFilters, saveStockPrefs, saveFinancePrefs, saveSheetsConfig, getSheetsConfig };
}
