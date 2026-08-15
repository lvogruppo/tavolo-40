import { UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useLocale } from "@/contexts/LocaleContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function UtilityDock() {
  const [location] = useLocation();
  const { copy } = useLocale();
  if (location === "/play") return null;
  return <aside className="utility-dock" aria-label={copy.nav.profile}><Link href="/profile" className="utility-profile"><UserRound size={15} /><span>{copy.nav.profile}</span></Link><LanguageSwitcher /></aside>;
}
