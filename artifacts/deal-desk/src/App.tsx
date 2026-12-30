import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ClerkProvider, SignIn, useAuth } from "@clerk/react";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react/custom-fetch";
import { AppLayout } from "@/components/layout/AppLayout";
import { ThemeProvider } from "@/components/theme-provider";

import Dashboard from "@/pages/Dashboard";
import Prospects from "@/pages/Prospects";
import ProspectDetail from "@/pages/ProspectDetail";
import Calls from "@/pages/Calls";
import CallDetail from "@/pages/CallDetail";
import BattleCards from "@/pages/BattleCards";
import BattleCardDetail from "@/pages/BattleCardDetail";
import ProductContexts from "@/pages/ProductContexts";
import Settings from "@/pages/Settings";

const queryClient = new QueryClient();

function ApiConfig() {
  const { getToken } = useAuth();

  useEffect(() => {
    setBaseUrl("/api");
    setAuthTokenGetter(async () => (await getToken()) ?? "");
  }, [getToken]);

  return null;
}

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/prospects" component={Prospects} />
        <Route path="/prospects/:id" component={ProspectDetail} />
        <Route path="/calls" component={Calls} />
        <Route path="/calls/:id" component={CallDetail} />
        <Route path="/battle-cards" component={BattleCards} />
        <Route path="/battle-cards/:id" component={BattleCardDetail} />
        <Route path="/product-contexts" component={ProductContexts} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <SignIn routing="hash" />
      </div>
    );
  }

  return <>{children}</>;
}

function App() {
  return (
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
      <ThemeProvider defaultTheme="light" storageKey="dealdesk-theme">
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <AuthGate>
              <ApiConfig />
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Router />
              </WouterRouter>
            </AuthGate>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}

export default App;
