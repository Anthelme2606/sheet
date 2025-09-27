import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export type UserPrefs = {
  user_id: string;
  last_active_tab?: "dashboard" | "orders" | "stock";
  // Extend here with more fields e.g. filters, date ranges, etc.
};

export function useUserPrefs() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserPrefs | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canQuery = !!user?.id;

  const fetchPrefs = useCallback(async () => {
    if (!canQuery) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("user_preferences")
        .select("user_id, last_active_tab")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;

      if (!data) {
        // create default row lazily via upsert (idempotent)
        const { data: inserted, error: insertError } = await supabase
          .from("user_preferences")
          .upsert(
            { user_id: user!.id, last_active_tab: "dashboard" },
            { onConflict: "user_id" }
          )
          .select("user_id, last_active_tab")
          .single();
        if (insertError) throw insertError;
        setPrefs(inserted as UserPrefs);
      } else {
        setPrefs(data as UserPrefs);
      }
    } catch (e: any) {
      console.error("useUserPrefs fetchPrefs error", e);
      setError(e?.message ?? "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [canQuery, user?.id]);

  const updatePrefs = useCallback(async (patch: Partial<UserPrefs>) => {
    if (!canQuery) return;
    try {
      const updating = { ...patch } as any;
      delete updating.user_id;
      const { data, error } = await supabase
        .from("user_preferences")
        .upsert(
          { user_id: user!.id, ...updating },
          { onConflict: "user_id" }
        )
        .select("user_id, last_active_tab")
        .single();
      if (error) throw error;
      setPrefs(data as UserPrefs);
    } catch (e) {
      console.error("useUserPrefs updatePrefs error", e);
    }
  }, [canQuery, user?.id]);

  useEffect(() => {
    fetchPrefs();
  }, [fetchPrefs]);

  const storageKey = useMemo(() => `dashboard:activeTab:${user?.id ?? "guest"}`, [user?.id]);

  // helper to get/set active tab with server preference when available
  const getActiveTab = (): "dashboard" | "orders" | "stock" => {
    return (prefs?.last_active_tab as any) || (localStorage.getItem(storageKey) as any) || "dashboard";
  };

  const setActiveTab = (tab: "dashboard" | "orders" | "stock") => {
    localStorage.setItem(storageKey, tab);
    if (canQuery) {
      updatePrefs({ last_active_tab: tab });
    }
    setPrefs((p) => (p ? { ...p, last_active_tab: tab } : p));
  };

  return { prefs, loading, error, fetchPrefs, updatePrefs, getActiveTab, setActiveTab };
}
