import { Globe2 } from "lucide-react";
import { Locale, supportedLocales, useLocale } from "@/contexts/LocaleContext";

const labels: Record<Locale, string> = { it: "IT", en: "EN", es: "ES", pt: "PT" };

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
  return (
    <label className="language-switcher">
      <Globe2 aria-hidden="true" size={14} strokeWidth={1.7} />
      <span className="sr-only">Select language</span>
      <select aria-label="Language" value={locale} onChange={event => setLocale(event.target.value as Locale)}>
        {supportedLocales.map(option => <option key={option} value={option}>{labels[option]}</option>)}
      </select>
    </label>
  );
}

