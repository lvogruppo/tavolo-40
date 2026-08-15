import type { Locale } from "@/contexts/LocaleContext";

export const previewCopy: Record<Locale, { north: string; east: string }> = {
  it: { north: "Nord", east: "Est" },
  en: { north: "North", east: "East" },
  es: { north: "Norte", east: "Este" },
  pt: { north: "Norte", east: "Leste" },
};
