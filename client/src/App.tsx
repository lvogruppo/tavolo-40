import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LocaleProvider } from "@/contexts/LocaleContext";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { usePageMeta } from "./hooks/usePageMeta";
import Home from "./pages/Home";
import Play from "./pages/Play";
import Profile from "./pages/Profile";
import Leaderboard from "./pages/Leaderboard";
import Lobby from "./pages/Lobby";
import Community from "./pages/Community";
import Invite from "./pages/Invite";
import Rules from "./pages/Rules";

function Router() {
  return <Switch><Route path="/" component={Home} /><Route path="/play" component={Play} /><Route path="/lobby" component={Lobby} /><Route path="/invite/:token" component={Invite} /><Route path="/community" component={Community} /><Route path="/rules" component={Rules} /><Route path="/profile" component={Profile} /><Route path="/leaderboard" component={Leaderboard} /><Route path="/404" component={NotFound} /><Route component={NotFound} /></Switch>;
}

function App() {
  const [location] = useLocation();
  usePageMeta(location);
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><LocaleProvider><TooltipProvider><Toaster /><Router /></TooltipProvider></LocaleProvider></ThemeProvider></ErrorBoundary>;
}

export default App;
