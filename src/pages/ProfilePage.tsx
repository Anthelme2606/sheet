import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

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
  })
  .refine((vals) => (vals.new_password ? vals.new_password === vals.confirm_password : true), {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirm_password"],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      public_id: "",
      full_name: "",
      avatar_url: "",
      avatar_file: undefined,
      email: "",
      new_password: "",
      confirm_password: "",
      country: "",
      currency: "",
    },
    mode: "onChange",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("public_id, full_name, avatar_url, country, currency")
        .eq("id", user!.id)
        .single();
      if (error && error.code !== "PGRST116") {
        // PGRST116: No rows found; we'll treat as empty profile
        throw error;
      }
      return data as { public_id?: string | null; full_name?: string | null; avatar_url?: string | null; country?: string | null; currency?: string | null } | null;
    },
  });

  useEffect(() => {
    if (data) {
      form.reset({
        public_id: data.public_id ?? "",
        full_name: data.full_name ?? "",
        avatar_url: data.avatar_url ?? "",
        country: data.country ?? "",
        currency: data.currency ?? "",
        email: user?.email ?? "",
        new_password: "",
        confirm_password: "",
      });
    }
  }, [data, form, user?.email]);

  const { mutateAsync, isPending } = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      if (!user?.id) throw new Error("Utilisateur non connecté");
      let avatarUrl = values.avatar_url ?? null;

      // If a new avatar file is provided, upload to storage and get public URL
      const fileList = values.avatar_file as FileList | undefined;
      if (fileList && fileList.length > 0) {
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
      }

      // Update profile (do not overwrite public_id here)
      const payload = {
        id: user.id,
        full_name: values.full_name,
        avatar_url: avatarUrl,
        country: values.country ?? null,
        currency: values.currency ?? null,
        updated_at: new Date().toISOString(),
      } as const;
      const { error } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
      if (error) throw error;

      // Update auth email if changed
      if (values.email && values.email !== (user.email || "")) {
        await supabase.auth.updateUser({ email: values.email });
      }

      // Update password if provided
      if (values.new_password && values.new_password.length >= 8) {
        await supabase.auth.updateUser({ password: values.new_password });
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["profile", user?.id] });
      toast.success("Profil mis à jour");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      toast.error("Erreur lors de la mise à jour: " + message);
    },
  });

  const onSubmit = async (values: ProfileFormValues) => {
    await mutateAsync(values);
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Mon profil</h2>
        <p className="text-sm text-muted-foreground">Gérez votre nom, votre avatar, votre pays et devise.</p>
      </div>

      <Form {...((form as unknown) as any)}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

          {/* Avatar rond + upload */}
          <div className="flex items-center gap-4">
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
                <FormItem className="flex-1">
                  <FormLabel>Photo de profil</FormLabel>
                  <FormControl>
                    <Input type="file" accept="image/*" onChange={(e) => field.onChange(e.target.files)} />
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
              name="new_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nouveau mot de passe</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="********" {...field} />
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
                    <Input type="password" placeholder="********" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Pays */}
          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Pays</FormLabel>
                <FormControl>
                  <Select value={field.value || ""} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un pays" />
                    </SelectTrigger>
                    <SelectContent className="bg-background z-50">
                      <SelectItem value="Sénégal">Sénégal</SelectItem>
                      <SelectItem value="Maroc">Maroc</SelectItem>
                      <SelectItem value="Côte d'Ivoire">Côte d'Ivoire</SelectItem>
                      <SelectItem value="Tunisie">Tunisie</SelectItem>
                      <SelectItem value="Cameroun">Cameroun</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Devise */}
          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Devise</FormLabel>
                <FormControl>
                  <Select value={field.value || ""} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une devise" />
                    </SelectTrigger>
                    <SelectContent className="bg-background z-50">
                      <SelectItem value="XOF">XOF (CFA)</SelectItem>
                      <SelectItem value="MAD">MAD (Dirham)</SelectItem>
                      <SelectItem value="TND">TND (Dinar)</SelectItem>
                      <SelectItem value="XAF">XAF (CFA)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="pt-2">
            <Button type="submit" disabled={isPending || isLoading}>
              {isPending ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
