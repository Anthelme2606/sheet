import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export type IntegrationSettings = {
  user_id: string;
  gs_connected: boolean;
  gs_spreadsheet_id: string | null;
  gs_sheet_name: string | null;
  gs_api_key: string | null;
  gs_sheet_url: string | null;
  gs_last_sync: string | null; // ISO string
};

const defaultSettings = (userId: string): IntegrationSettings => ({
  user_id: userId,
  gs_connected: false,
  gs_spreadsheet_id: null,
  gs_sheet_name: "Commandes",
  gs_api_key: null,
  gs_sheet_url: null,
  gs_last_sync: null,
});

export function useIntegrationSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<IntegrationSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canQuery = !!user?.id;

  const fetchSettings = useCallback(async () => {
    if (!canQuery) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("integration_settings")
        .select(
          "user_id, gs_connected, gs_spreadsheet_id, gs_sheet_name, gs_api_key, gs_sheet_url, gs_last_sync"
        )
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        const base = defaultSettings(user!.id);
        const { data: inserted, error: insertError } = await supabase
          .from("integration_settings")
          .upsert(base, { onConflict: "user_id" })
          .select(
            "user_id, gs_connected, gs_spreadsheet_id, gs_sheet_name, gs_api_key, gs_sheet_url, gs_last_sync"
          )
          .single();
        if (insertError) throw insertError;
        setSettings(inserted as IntegrationSettings);
      } else {
        setSettings(data as IntegrationSettings);
      }
    } catch (e: any) {
      console.error("useIntegrationSettings fetchSettings error", e);
      setError(e?.message ?? "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [canQuery, user?.id]);

  const saveSettings = useCallback(
    async (patch: Partial<IntegrationSettings>) => {
      if (!canQuery) return;
      const payload = { ...settings, ...patch, user_id: user!.id } as IntegrationSettings;
      const { data, error } = await supabase
        .from("integration_settings")
        .upsert(payload, { onConflict: "user_id" })
        .select(
          "user_id, gs_connected, gs_spreadsheet_id, gs_sheet_name, gs_api_key, gs_sheet_url, gs_last_sync"
        )
        .single();
      if (error) throw error;
      setSettings(data as IntegrationSettings);
    },
    [canQuery, settings, user?.id]
  );

  const markLastSyncNow = useCallback(async () => {
    const nowIso = new Date().toISOString();
    await saveSettings({ gs_last_sync: nowIso });
  }, [saveSettings]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return { settings, loading, error, fetchSettings, saveSettings, markLastSyncNow };
}
