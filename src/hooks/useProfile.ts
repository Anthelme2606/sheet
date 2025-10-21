import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type ProfileInput = {
  full_name?: string | null;
  avatar_url?: string | null;
  country?: string | null;
  currency?: string | null;
};

export function useSaveProfileMutation(userId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (values: ProfileInput) => {
      const { data: { user }, error: userErr } = await supabase.auth.getUser();
      if (userErr) throw userErr;
      const uid = userId ?? user?.id;
      if (!uid) throw new Error("Utilisateur non connecté");

      // 1) Update strict sur sa propre ligne
      const { error: updErr, data: updated } = await supabase
        .from("profiles")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", uid)
        .select("id");

      if (updErr) throw updErr;

      // 2) Si aucune ligne affectée, on insère (requiert policy INSERT)
      if (!updated || updated.length === 0) {
        const { error: insErr } = await supabase
          .from("profiles")
          .insert([{ id: uid, public_id: uid, ...values, updated_at: new Date().toISOString() }]);
        if (insErr) throw insErr;
      } else {
        // 3) Assurer que public_id est défini si manquant, sans écraser une valeur existante
        const { error: setPubErr } = await supabase
          .from("profiles")
          .update({ public_id: uid })
          .is("public_id", null)
          .eq("id", uid);
        if (setPubErr) throw setPubErr;
      }
    },
    onSuccess: async (_data, _vars, _ctx) => {
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
    },
  });
}
