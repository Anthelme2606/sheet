import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { getCountriesList, getCurrencyForCountry } from "@/lib/currencies";

export default function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // Le pays est géré par react-hook-form (via setValue + watch)

  const passwordSchema = z
    .string()
    .min(8, "Au moins 8 caractères")
    .regex(/\d/, "Au moins un chiffre")
    .regex(/[A-Z]/, "Au moins une majuscule")
    .regex(/[a-z]/, "Au moins une minuscule");

  const schema = z
    .object({
      full_name: z.string().min(2, "Le nom complet doit contenir au moins 2 caractères"),
      email: z.string().email("Email invalide"),
      password: passwordSchema,
      confirm: z.string(),
      phone: z.string().min(10, "Numéro de téléphone invalide").regex(/^[\+]?[0-9\s\-\(\)]{10,}$/, "Format de téléphone invalide"),
      country: z.string().min(1, "Veuillez sélectionner un pays"),
      currency: z.string().min(1, "Devise requise"),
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
    setValue,
  } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const pwdValue = watch("password") ?? "";

  // Mettre à jour automatiquement la devise quand le pays change
  const handleCountryChange = (country: string) => {
    // Écrit la valeur dans le formulaire pour satisfaire la validation Zod
    setValue("country", country, { shouldValidate: true, shouldDirty: true });
    const currencyInfo = getCurrencyForCountry(country as any);
    setValue("currency", currencyInfo.currency, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = async (values: FormValues) => {
    try {
      setIsLoading(true);
      await signUp(values.email, values.password, values.full_name);
      toast.success("Compte créé. Vérifiez votre email pour confirmer votre inscription.");
      reset({ full_name: "", email: values.email, password: "", confirm: "" });
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      console.error(err);
      toast.error("Échec de l'inscription. Vérifiez les informations.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container relative h-screen flex-col items-center justify-center grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="relative hidden h-full flex-col bg-muted p-10 text-white lg:flex dark:border-r">
        <div className="absolute inset-0 bg-zinc-900" />
        <div className="relative z-20 flex items-center text-lg font-medium">Cod-afrik</div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg">Créez votre compte pour démarrer</p>
          </blockquote>
        </div>
      </div>
      <div className="flex h-full items-center p-4 lg:p-8">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">Créer un compte</h1>
            <p className="text-sm text-muted-foreground">Rejoignez la plateforme en quelques secondes</p>
          </div>
          <Alert>
            <AlertTitle>Sécurité du mot de passe</AlertTitle>
            <AlertDescription>
              Utilisez au moins 8 caractères, dont une majuscule, une minuscule et un chiffre.
              Vous recevrez un email pour confirmer votre inscription.
            </AlertDescription>
          </Alert>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="full_name">Nom complet</Label>
              <Input id="full_name" type="text" autoComplete="name" required {...register("full_name")} />
              {errors.full_name && <p className="text-sm font-medium text-destructive">{errors.full_name.message}</p>}
            </div>
            <div className="grid gap-1">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" required {...register("email")} />
              {errors.email && <p className="text-sm font-medium text-destructive">{errors.email.message}</p>}
            </div>
            <div className="grid gap-1">
              <Label htmlFor="password">Mot de passe</Label>
              <Input id="password" type="password" autoComplete="new-password" required {...register("password")} />
              {errors.password && <p className="text-sm font-medium text-destructive">{errors.password.message}</p>}
              <PasswordStrength value={pwdValue} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="confirm">Confirmer le mot de passe</Label>
              <Input id="confirm" type="password" autoComplete="new-password" required {...register("confirm")} />
              {errors.confirm && <p className="text-sm font-medium text-destructive">{errors.confirm.message}</p>}
            </div>
            <div className="grid gap-1">
              <Label htmlFor="phone">Numéro de téléphone</Label>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+221 77 123 45 67"
                required
                {...register("phone")}
              />
              {errors.phone && <p className="text-sm font-medium text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="grid gap-1">
              <Label htmlFor="country">Pays</Label>
              <Select onValueChange={handleCountryChange} value={watch("country") || ""}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez votre pays" />
                </SelectTrigger>
                <SelectContent>
                  {getCountriesList().map((country) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.country && <p className="text-sm font-medium text-destructive">{errors.country.message}</p>}
            </div>
            <div className="grid gap-1">
              <Label htmlFor="currency">Devise</Label>
              <Input
                id="currency"
                type="text"
                readOnly
                placeholder="Sélectionnez d'abord un pays"
                {...register("currency")}
              />
              {errors.currency && <p className="text-sm font-medium text-destructive">{errors.currency.message}</p>}
              <p className="text-xs text-muted-foreground">
                La devise sera automatiquement définie selon votre pays
              </p>
            </div>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Créer le compte
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Déjà membre ? {" "}
              <Link to="/login" className="hover:text-foreground underline underline-offset-4">Se connecter</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
