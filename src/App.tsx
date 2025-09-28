import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { UnsavedChangesProvider } from '@/contexts/UnsavedChangesContext';
import { SaveBar } from '@/components/ui/SaveBar';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import FinancePage from "./pages/Finance";
import OrdersPage from "./pages/Orders";
import ReportsPage from "./pages/Reports";
import SettingsPage from "./pages/Settings";
import LoginPage from "./pages/LoginPage";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { UserPreferencesProvider } from '@/contexts/UserPreferencesContext';
import StockPage from "./pages/Stock";
import SignupPage from "./pages/SignupPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

const queryClient = new QueryClient();

const AppLayout = () => {
  const { user, signOut } = useAuth();

  return (
    <div className="flex min-h-screen w-full">
      <AppSidebar />
      <main className="flex-1 overflow-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <h1 className="font-semibold">Dashboard Cod-afrik </h1>
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">{user.email}</span>
              <ThemeToggle />
              <button
                onClick={() => signOut()}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Déconnexion
              </button>
            </div>
          )}
        </div>
        <div className="p-6">
          <Routes>
            <Route path="/" element={
              <ProtectedRoute>
                <Index />
              </ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            } />
            <Route path="/stock" element={
              <ProtectedRoute>
                <StockPage />
              </ProtectedRoute>
            } />
            <Route path="/finance" element={
              <ProtectedRoute>
                <FinancePage />
              </ProtectedRoute>
            } />
            <Route path="/reports" element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            } />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <UserPreferencesProvider>
        <UnsavedChangesProvider>
          <BrowserRouter>
            <AuthProvider>
              <SidebarProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/*" element={<AppLayout />} />
                </Routes>
                <SaveBar />
              </SidebarProvider>
            </AuthProvider>
          </BrowserRouter>
        </UnsavedChangesProvider>
      </UserPreferencesProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
