import { Globe2 } from "lucide-react";
import { Locale, supportedLocales, useLocale } from "@/contexts/LocaleContext";

export const languageOptionLabels: Record<Locale, string> = { it: "IT", en: "EN", es: "ES", pt: "PT" };

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
  const accessibleLabel = { it: "Lingua", en: "Language", es: "Idioma", pt: "Idioma" }[locale];
  return (
    <label className="language-switcher">
      <Globe2 aria-hidden="true" size={14} strokeWidth={1.7} />
      <span className="sr-only">{accessibleLabel}</span>
      <select aria-label={accessibleLabel} value={locale} onChange={event => setLocale(event.target.value as Locale)}>
        {supportedLocales.map(option => <option key={option} value={option}>{languageOptionLabels[option]}</option>)}
      </select>
    </label>
  );
}
