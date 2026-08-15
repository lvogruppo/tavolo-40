import type { Locale } from "@/contexts/LocaleContext";

export const challengeCopy: Record<Locale, { proposed: string; accepted: string; declined: string; proposedNotice: string; respondedNotice: string }> = {
  it: { proposed: "Proposta", accepted: "Accettata", declined: "Rifiutata", proposedNotice: "Sfida proposta.", respondedNotice: "Risposta alla sfida registrata." },
  en: { proposed: "Proposed", accepted: "Accepted", declined: "Declined", proposedNotice: "Challenge proposed.", respondedNotice: "Challenge response recorded." },
  es: { proposed: "Propuesta", accepted: "Aceptada", declined: "Rechazada", proposedNotice: "Desafío propuesto.", respondedNotice: "Respuesta al desafío registrada." },
  pt: { proposed: "Proposto", accepted: "Aceito", declined: "Recusado", proposedNotice: "Desafio proposto.", respondedNotice: "Resposta ao desafio registada." },
};
