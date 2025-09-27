import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PasswordStrength } from "@/components/auth/PasswordStrength";

export default function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [ready, setReady] = useState(false);

  const passwordSchema = z
    .string()
    .min(8, "Au moins 8 caractères")
    .regex(/\d/, "Au moins un chiffre")
    .regex(/[A-Z]/, "Au moins une majuscule")
    .regex(/[a-z]/, "Au moins une minuscule");

  const schema = z
    .object({
      password: passwordSchema,
      confirm: z.string(),
    })
    .refine((data) => data.password === data.confirm, {
      message: "Les mots de passe ne correspondent pas",
      path: ["confirm"],
    });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const pwdValue = watch("password") ?? "";

  // Optionnel: vérifier le type d'événement de la session (password recovery)
  useEffect(() => {
    const check = async () => {
      // Supabase gère la session via le lien de récupération; on peut juste autoriser le formulaire
      const { data: { session } } = await supabase.auth.getSession();
      setReady(true);
    };
    check();
  }, []);

  const onSubmit = async (values: FormValues) => {
    try {
      setIsLoading(true);
      await updatePassword(values.password);
      toast.success("Mot de passe mis à jour avec succès");
      reset({ password: "", confirm: "" });
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      console.error(err);
      toast.error("Impossible de mettre à jour le mot de passe");
    } finally {
      setIsLoading(false);
    }
  };

  if (!ready) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container relative h-screen flex-col items-center justify-center grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="relative hidden h-full flex-col bg-muted p-10 text-white lg:flex dark:border-r">
        <div className="absolute inset-0 bg-zinc-900" />
        <div className="relative z-20 flex items-center text-lg font-medium">Cod-Afrik</div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg">Définissez un nouveau mot de passe</p>
          </blockquote>
        </div>
      </div>
      <div className="flex h-full items-center p-4 lg:p-8">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">Nouveau mot de passe</h1>
            <p className="text-sm text-muted-foreground">Choisissez un mot de passe sécurisé</p>
          </div>
          <Alert>
            <AlertTitle>Conseil de sécurité</AlertTitle>
            <AlertDescription>
              Utilisez au moins 8 caractères, incluant une majuscule, une minuscule et un chiffre.
            </AlertDescription>
          </Alert>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="password">Nouveau mot de passe</Label>
              <Input id="password" type="password" autoComplete="new-password" required {...register("password")} />
              {errors.password && <p className="text-sm font-medium text-destructive">{errors.password.message}</p>}
              <PasswordStrength value={pwdValue} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="confirm">Confirmer le mot de passe</Label>
              <Input id="confirm" type="password" autoComplete="new-password" required {...register("confirm")} />
              {errors.confirm && <p className="text-sm font-medium text-destructive">{errors.confirm.message}</p>}
            </div>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Mettre à jour le mot de passe
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Retour à {" "}
              <Link to="/login" className="hover:text-foreground underline underline-offset-4">la connexion</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
