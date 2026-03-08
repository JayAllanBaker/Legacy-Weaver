import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LandingPage from "@/pages/landing";
import AuthPage from "@/pages/auth";
import ProfileSetup from "@/pages/profile-setup";
import Dashboard from "@/pages/dashboard";
import Session from "@/pages/session";
import LegacyView from "@/pages/legacy";
import EntriesPage from "@/pages/entries";
import ExportPage from "@/pages/export";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
      <Route path="/setup" component={ProfileSetup} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/session/:id" component={Session} />
      <Route path="/entries" component={EntriesPage} />
      <Route path="/export" component={ExportPage} />
      <Route path="/legacy" component={LegacyView} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
