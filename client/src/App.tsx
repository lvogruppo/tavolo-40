import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LocaleProvider } from "@/contexts/LocaleContext";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { useEffect, type ReactNode } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { UtilityDock } from "./components/UtilityDock";
import { ThemeProvider } from "./contexts/ThemeContext";
import { usePageMeta } from "./hooks/usePageMeta";
import { useAuth } from "./_core/hooks/useAuth";
import { trpc } from "./lib/trpc";
import Home from "./pages/Home";
import Play from "./pages/Play";
import Profile from "./pages/Profile";
import Leaderboard from "./pages/Leaderboard";
import Lobby from "./pages/Lobby";
import Community from "./pages/Community";
import Invite from "./pages/Invite";
import Rules from "./pages/Rules";
import TableRoom from "./pages/TableRoom";
import Spectate from "./pages/Spectate";

function OnboardingGate({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const overview = trpc.profile.me.useQuery(undefined, { enabled: isAuthenticated });
  useEffect(() => { if (isAuthenticated && overview.data && !overview.data.profile.onboardingCompleted && location !== "/profile" && location !== "/404" && !location.startsWith("/invite/")) setLocation("/profile"); }, [isAuthenticated, location, overview.data, setLocation]);
  return <>{children}</>;
}

function Router() {
  return <Switch><Route path="/" component={Home} /><Route path="/play" component={Play} /><Route path="/lobby" component={Lobby} /><Route path="/watch/:tableId" component={Spectate} /><Route path="/table/:tableId" component={TableRoom} /><Route path="/invite/:token" component={Invite} /><Route path="/community" component={Community} /><Route path="/rules" component={Rules} /><Route path="/profile" component={Profile} /><Route path="/leaderboard" component={Leaderboard} /><Route path="/404" component={NotFound} /><Route component={NotFound} /></Switch>;
}

function App() {
  const [location] = useLocation();
  usePageMeta(location);
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><LocaleProvider><TooltipProvider><Toaster /><OnboardingGate><Router /></OnboardingGate><UtilityDock /></TooltipProvider></LocaleProvider></ThemeProvider></ErrorBoundary>;
}

export default App;
