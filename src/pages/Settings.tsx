import { ShopifyConnection } from "@/components/settings/ShopifyConnection";
import { GoogleSheetsConnection } from "@/components/settings/GoogleSheetsConnection";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
        <p className="text-muted-foreground">Configurez vos intégrations et paramètres système</p>
      </div>
      
      <div className="space-y-6">
        <ShopifyConnection />
        <GoogleSheetsConnection />
      </div>
    </div>
  );
}