import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { Orders } from "@/components/orders/Orders";
import { Stock } from "@/components/stock/Stock";
import { BarChart3, Package, ShoppingCart, TrendingUp } from "lucide-react";
import { useUserPrefs } from "@/hooks/useUserPrefs";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { ScrollArea } from "@/components/ui/scroll-area";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const { getActiveTab, setActiveTab: setActiveTabServer, prefs, loading, error, fetchPrefs } = useUserPrefs();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();

  useEffect(() => {
    const initial = getActiveTab();
    if (initial && initial !== activeTab) {
      setActiveTab(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs, loading]);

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
          <ScrollArea className="w-full">
            <div className="w-full overflow-x-auto">
              <TabsList className="inline-flex min-w-max bg-muted p-1">
                <TabsTrigger value="dashboard" className="h-11 px-4 md:h-10 md:px-3 flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <BarChart3 className="h-4 w-4" />
                  <span className="truncate max-w-[60vw] md:max-w-none">Dashboard</span>
                </TabsTrigger>
                <TabsTrigger value="orders" className="h-11 px-4 md:h-10 md:px-3 flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <ShoppingCart className="h-4 w-4" />
                  <span className="truncate max-w-[60vw] md:max-w-none">Commandes</span>
                </TabsTrigger>
                <TabsTrigger value="stock" className="h-11 px-4 md:h-10 md:px-3 flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <Package className="h-4 w-4" />
                  <span className="truncate max-w-[60vw] md:max-w-none">Stock</span>
                </TabsTrigger>
              </TabsList>
            </div>
          </ScrollArea>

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