import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useSaveProfileMutation } from "@/hooks/useProfile";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCountriesList, getCurrencyForCountry } from "@/lib/currencies";

const profileSchema = z
  .object({
    public_id: z.string().optional(),
    full_name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
    avatar_url: z.string().optional(),
    avatar_file: z
      .any()
      .refine(
        (file: FileList | undefined) => !file || file.length === 0 || (file[0] instanceof File && file[0].size <= 5 * 1024 * 1024),
        "Fichier trop volumineux (max 5MB)"
      )
      .optional(),
    email: z.string().email("Email invalide"),
    new_password: z.string().min(8, "Au moins 8 caractères").optional().or(z.literal("")),
    confirm_password: z.string().optional().or(z.literal("")),
    country: z.string().optional(),
    currency: z.string().optional(),
    current_password: z.string().optional().or(z.literal("")),
  })
  .refine((vals) => (vals.new_password ? vals.new_password === vals.confirm_password : true), {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirm_password"],
  })
  .refine((vals) => (vals.new_password ? !!vals.current_password : true), {
    message: "Le mot de passe actuel est requis pour changer le mot de passe",
    path: ["current_password"],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user } = useAuth();
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      public_id: "",
      full_name: "",
      avatar_url: "",
      avatar_file: undefined,
      email: user?.email ?? "",
      new_password: "",
      confirm_password: "",
      current_password: "",
      country: "",
      currency: "",
    },
    mode: "onChange",
  });

  const saveProfile = useSaveProfileMutation(user?.id);
  const [pwEnabled, setPwEnabled] = useState(false);
  const [verifyingPw, setVerifyingPw] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("public_id, full_name, avatar_url, country, currency")
        .eq("id", user!.id)
        .single();
      if (error && error.code !== "PGRST116") throw error;
      return data as { public_id?: string | null; full_name?: string | null; avatar_url?: string | null; country?: string | null; currency?: string | null } | null;
    },
  });

  useEffect(() => {
    if (data) {
      const currentValues = form.getValues();
      form.reset({
        public_id: (data.public_id && data.public_id.length > 0) ? data.public_id : (user?.id ?? ""),
        full_name: data.full_name ?? (currentValues.full_name || ""),
        avatar_url: data.avatar_url ?? "",
        country: data.country ?? "",
        currency: data.currency ?? "",
        email: currentValues.email || (user?.email ?? ""),
        new_password: "",
        confirm_password: "",
        current_password: "",
      });
    } else if (user) {
      // Initialize with user data if no profile data yet
      const currentValues = form.getValues();
      form.reset({
        public_id: user.id,
        full_name: currentValues.full_name || "",
        avatar_url: "",
        country: "",
        currency: "",
        email: user.email || "",
        new_password: "",
        confirm_password: "",
        current_password: "",
      });
    }
  }, [data, form, user?.email, user?.id]);

  const toMsg = (e: any) => e?.message || e?.error_description || e?.error?.message || e?.hint || (e?.code ? `${e.code}` : "") || JSON.stringify(e);

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      if (!user?.id) throw new Error("Utilisateur non connecté");

      // Upload avatar si fourni
      let avatarUrl = values.avatar_url ?? null;
      const fileList = values.avatar_file as FileList | undefined;
      if (fileList && fileList.length > 0) {
        try {
          const file = fileList[0];
          const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
          const path = `${user.id}/avatar_${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, {
            cacheControl: '3600',
            upsert: true,
            contentType: file.type || `image/${ext}`,
          });
          if (upErr) throw upErr;
          const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
          avatarUrl = pub.publicUrl ?? null;
        } catch (e) {
          console.error('Avatar upload failed', e);
          toast.error('Erreur upload avatar: ' + toMsg(e));
          return;
        }
      }

      // Sauvegarde profil
      try {
        await saveProfile.mutateAsync({
          full_name: values.full_name,
          avatar_url: avatarUrl,
          country: values.country ?? null,
          currency: values.currency ?? null,
        });
      } catch (e) {
        console.error('Profile save failed', e);
        toast.error('Erreur mise à jour profil: ' + toMsg(e));
        return;
      }

      // Email
      if (values.email && values.email !== (user.email || "")) {
        try {
          await supabase.auth.updateUser({ email: values.email });
        } catch (e) {
          console.error('Email update failed', e);
          toast.error('Erreur mise à jour email: ' + toMsg(e));
          return;
        }
      }

      // Mot de passe
      if (pwEnabled && values.new_password && values.new_password.length >= 8) {
        try {
          await supabase.auth.updateUser({ password: values.new_password });
        } catch (e) {
          console.error('Password update failed', e);
          toast.error('Erreur mise à jour mot de passe: ' + toMsg(e));
          return;
        }
      }

      toast.success("Profil mis à jour");
      // Update form with saved values to persist them
      const currentFormValues = form.getValues();
      form.reset({
        public_id: values.public_id,
        full_name: values.full_name,
        avatar_url: avatarUrl,
        country: values.country || null,
        currency: values.currency || null,
        email: values.email,
        new_password: "",
        confirm_password: "",
        current_password: "",
        avatar_file: undefined,
      });
    } catch (err) {
      console.error('Profile submit failed', err);
      toast.error("Erreur lors de la mise à jour: " + toMsg(err));
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 p-4">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight">Mon profil</h2>
        <p className="text-muted-foreground">Gérez votre nom, votre avatar, votre pays et devise.</p>
      </div>

      <Form {...((form as unknown) as any)}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="public_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ID unique</FormLabel>
                <FormControl>
                  <Input {...field} readOnly disabled />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom complet</FormLabel>
                <FormControl>
                  <Input placeholder="Votre nom" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Avatar className="h-20 w-20">
              {form.watch("avatar_url") ? (
                <AvatarImage src={form.watch("avatar_url")!} alt="Avatar" />
              ) : (
                <AvatarFallback>
                  {(form.watch("full_name")?.[0] || "U").toUpperCase()}
                </AvatarFallback>
              )}
            </Avatar>
            <FormField
              control={form.control}
              name="avatar_file"
              render={({ field }) => (
                <FormItem className="flex-1 w-full">
                  <FormLabel>Photo de profil</FormLabel>
                  <FormControl>
                    <Input type="file" accept="image/*" onChange={(e) => field.onChange(e.target.files)} className="w-full" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="votre@email.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="current_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mot de passe actuel</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="********" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="new_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nouveau mot de passe</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="********" disabled={!pwEnabled} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirm_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmer le mot de passe</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="********" disabled={!pwEnabled} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-3 pt-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={async () => {
                  try {
                    setVerifyingPw(true);
                    const current = form.getValues("current_password");
                    const emailVal = form.getValues("email") || user?.email || "";
                    if (!current || !emailVal) {
                      toast.error("Entrez votre mot de passe actuel et email");
                      return;
                    }
                    const { error } = await supabase.auth.signInWithPassword({ email: emailVal, password: current });
                    if (error) throw error;
                    setPwEnabled(true);
                    toast.success("Mot de passe vérifié. Vous pouvez le modifier.");
                  } catch (e: any) {
                    toast.error("Vérification échouée: " + (e?.message || ""));
                  } finally {
                    setVerifyingPw(false);
                  }
                }}
                disabled={verifyingPw}
              >
                {verifyingPw ? "Vérification..." : "Vérifier le mot de passe actuel"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="flex-1"
                onClick={async () => {
                  try {
                    const emailVal = form.getValues("email") || user?.email || "";
                    if (!emailVal) { toast.error("Email manquant"); return; }
                    const redirectTo = `${window.location.origin}/reset-password`;
                    const { error } = await supabase.auth.resetPasswordForEmail(emailVal, { redirectTo });
                    if (error) throw error;
                    toast.success("Email de réinitialisation envoyé");
                  } catch (e: any) {
                    toast.error("Échec envoi email: " + (e?.message || ""));
                  }
                }}
              >
                Mot de passe oublié
              </Button>
            </div>
          </div>

          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Pays</FormLabel>
                <FormControl>
                  <Select
                    value={field.value || ""}
                    onValueChange={(val) => {
                      field.onChange(val);
                      const info = getCurrencyForCountry(val as any);
                      if (info?.currency) {
                        form.setValue("currency", info.currency, { shouldValidate: true, shouldDirty: true });
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un pays" />
                    </SelectTrigger>
                    <SelectContent className="bg-background z-50 max-h-72">
                      {getCountriesList().map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Devise</FormLabel>
                <FormControl>
                  <Input readOnly value={field.value || ""} placeholder="Sélectionnez un pays" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="pt-6 border-t">
            <div className="flex justify-center">
              <Button type="submit" disabled={saveProfile.isPending || isLoading} className="px-8">
                {saveProfile.isPending ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
