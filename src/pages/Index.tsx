import { useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { Orders } from "@/components/orders/Orders";  
import { Stock } from "@/components/stock/Stock";
import { BarChart3, Package, ShoppingCart, TrendingUp } from "lucide-react";
import { useUserPrefs } from "@/hooks/useUserPrefs";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const { getActiveTab, setActiveTab: setActiveTabServer, prefs, loading, error, fetchPrefs } = useUserPrefs();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();

  // Initialize from server preferences when loaded
  useEffect(() => {
    const initial = getActiveTab();
    if (initial && initial !== activeTab) {
      setActiveTab(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs, loading]);

  // Register save handler for pending changes
  useEffect(() => {
    if (pendingTab) {
      registerSaveHandler(async () => {
        await setActiveTabServer(pendingTab as "dashboard" | "orders" | "stock");
        setPendingTab(null);
      });
    } else {
      registerSaveHandler(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingTab]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">COD Manager</h1>
                <p className="text-xs text-muted-foreground">Gestion e-commerce Afrique</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation & Content */}
      <div className="container mx-auto px-6 py-6">
        {loading && (
          <div className="mb-4 text-sm text-muted-foreground">Chargement des préférences utilisateur…</div>
        )}
        {error && (
          <div className="mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            Erreur lors du chargement/sauvegarde des préférences: {error}
            <button
              className="ml-3 inline-flex items-center rounded border px-2 py-1 text-xs hover:bg-red-100"
              onClick={() => fetchPrefs()}
            >
              Réessayer
            </button>
          </div>
        )}
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            setPendingTab(val);
            setDirty(true);
          }}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-3 bg-muted p-1">
            <TabsTrigger 
              value="dashboard"
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <BarChart3 className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger 
              value="orders"
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <ShoppingCart className="h-4 w-4" />
              Commandes
            </TabsTrigger>
            <TabsTrigger 
              value="stock"
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Package className="h-4 w-4" />
              Stock
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <Dashboard />
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <Orders />
          </TabsContent>

          <TabsContent value="stock" className="space-y-6">
            <Stock />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Index;