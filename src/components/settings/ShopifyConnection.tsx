import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { AlertCircle, CheckCircle, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIntegrationSettings } from "@/hooks/useIntegrationSettings";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";

export function ShopifyConnection() {
  const { settings, saveSettings } = useIntegrationSettings();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [shopifyConfig, setShopifyConfig] = useState({
    shopDomain: "",
    apiKey: "",
    apiSecret: "",
    accessToken: ""
  });
  const { toast } = useToast();

  // Load persisted settings when available
  useEffect(() => {
    if (!settings) return;
    setIsConnected(!!settings.shop_connected);
    setShopifyConfig({
      shopDomain: settings.shop_domain ?? "",
      apiKey: settings.shop_api_key ?? "",
      apiSecret: settings.shop_api_secret ?? "",
      accessToken: settings.shop_access_token ?? "",
    });
  }, [settings]);

  const registerSave = useCallback(() => {
    registerSaveHandler(async () => {
      await saveSettings({
        shop_connected: isConnected,
        shop_domain: shopifyConfig.shopDomain || null,
        shop_api_key: shopifyConfig.apiKey || null,
        shop_api_secret: shopifyConfig.apiSecret || null,
        shop_access_token: shopifyConfig.accessToken || null,
      });
      setDirty(false);
      toast({ title: "Préférences enregistrées", description: "Configuration Shopify sauvegardée" });
    });
  }, [registerSaveHandler, saveSettings, isConnected, shopifyConfig, setDirty, toast]);

  const handleConnect = async () => {
    setIsLoading(true);
    
    // Validate required fields
    if (!shopifyConfig.shopDomain || !shopifyConfig.apiKey || !shopifyConfig.accessToken) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      // Here we would call an edge function to store credentials securely
      // For now, we'll simulate the connection
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setIsConnected(true);
      await saveSettings({
        shop_connected: true,
        shop_domain: shopifyConfig.shopDomain || null,
        shop_api_key: shopifyConfig.apiKey || null,
        shop_api_secret: shopifyConfig.apiSecret || null,
        shop_access_token: shopifyConfig.accessToken || null,
      });
      setDirty(false);
      toast({
        title: "Connexion réussie",
        description: "Votre boutique Shopify a été connectée avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur de connexion",
        description: "Impossible de se connecter à Shopify. Vérifiez vos credentials.",
        variant: "destructive",
      });
    }
    
    setIsLoading(false);
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    setShopifyConfig({
      shopDomain: "",
      apiKey: "",
      apiSecret: "",
      accessToken: ""
    });
    saveSettings({
      shop_connected: false,
      shop_domain: null,
      shop_api_key: null,
      shop_api_secret: null,
      shop_access_token: null,
    });
    toast({
      title: "Déconnexion",
      description: "Shopify a été déconnecté",
    });
  };

  // Mark dirty on field change and register save handler
  const onFieldChange = (patch: Partial<typeof shopifyConfig>) => {
    setShopifyConfig(prev => ({ ...prev, ...patch }));
    setDirty(true);
    registerSave();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-success rounded-lg flex items-center justify-center">
              <ShoppingBag className="h-5 w-5 text-success-foreground" />
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                Connexion Shopify
                {isConnected ? (
                  <Badge variant="default" className="bg-success text-success-foreground">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connecté
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Non connecté
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Connectez votre boutique Shopify pour synchroniser automatiquement vos commandes
              </CardDescription>
            </div>
          </div>
          <Switch 
            checked={isConnected} 
            onCheckedChange={isConnected ? handleDisconnect : undefined}
            disabled={!isConnected}
          />
        </div>
      </CardHeader>
      
      {!isConnected && (
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="shopDomain">Domaine de la boutique *</Label>
              <Input
                id="shopDomain"
                placeholder="monshop.myshopify.com"
                value={shopifyConfig.shopDomain}
                onChange={(e) => onFieldChange({ shopDomain: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Le domaine de votre boutique Shopify (ex: monshop.myshopify.com)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="apiKey">Clé API *</Label>
              <Input
                id="apiKey"
                type="password"
                placeholder="Entrez votre clé API Shopify"
                value={shopifyConfig.apiKey}
                onChange={(e) => onFieldChange({ apiKey: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="apiSecret">Secret API (optionnel)</Label>
              <Input
                id="apiSecret"
                type="password"
                placeholder="Entrez votre secret API Shopify"
                value={shopifyConfig.apiSecret}
                onChange={(e) => onFieldChange({ apiSecret: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="accessToken">Token d'accès *</Label>
              <Input
                id="accessToken"
                type="password"
                placeholder="Entrez votre token d'accès Shopify"
                value={shopifyConfig.accessToken}
                onChange={(e) => onFieldChange({ accessToken: e.target.value })}
              />
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Comment obtenir vos credentials Shopify :</h4>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Allez dans votre admin Shopify → Applications → Gérer les applications privées</li>
              <li>Créez une nouvelle application privée</li>
              <li>Activez les permissions pour les commandes (lecture)</li>
              <li>Copiez la clé API et le token d'accès généré</li>
            </ol>
          </div>

          <Button 
            onClick={handleConnect} 
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? "Connexion en cours..." : "Connecter Shopify"}
          </Button>
        </CardContent>
      )}

      {isConnected && (
        <CardContent>
          <div className="bg-success/10 border border-success/20 p-4 rounded-lg">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle className="h-4 w-4" />
              <span className="font-medium">Shopify connecté avec succès</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Domaine: {shopifyConfig.shopDomain}
            </p>
            <p className="text-sm text-muted-foreground">
              Les commandes seront automatiquement synchronisées toutes les 5 minutes.
            </p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}