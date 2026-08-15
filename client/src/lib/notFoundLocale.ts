import type { Locale } from "@/contexts/LocaleContext";

export const notFoundCopy: Record<Locale, { title: string; copy: string; action: string }> = {
  it: { title: "Pagina non trovata", copy: "La pagina che stai cercando non esiste, oppure è stata spostata o rimossa.", action: "Torna alla home" },
  en: { title: "Page not found", copy: "The page you are looking for does not exist, or it may have been moved or removed.", action: "Go home" },
  es: { title: "Página no encontrada", copy: "La página que buscas no existe o puede haberse movido o eliminado.", action: "Ir al inicio" },
  pt: { title: "Página não encontrada", copy: "A página que você procura não existe ou pode ter sido movida ou removida.", action: "Ir para a página inicial" },
};
