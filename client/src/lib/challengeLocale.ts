import type { Locale } from "@/contexts/LocaleContext";

export const challengeCopy: Record<Locale, { proposed: string; accepted: string; declined: string; proposedNotice: string; respondedNotice: string; actionFailed: string }> = {
  it: { proposed: "Proposta", accepted: "Accettata", declined: "Rifiutata", proposedNotice: "Sfida proposta.", respondedNotice: "Risposta alla sfida registrata.", actionFailed: "L’azione non è stata completata." },
  en: { proposed: "Proposed", accepted: "Accepted", declined: "Declined", proposedNotice: "Challenge proposed.", respondedNotice: "Challenge response recorded.", actionFailed: "The action could not be completed." },
  es: { proposed: "Propuesta", accepted: "Aceptada", declined: "Rechazada", proposedNotice: "Desafío propuesto.", respondedNotice: "Respuesta al desafío registrada.", actionFailed: "No se pudo completar la acción." },
  pt: { proposed: "Proposto", accepted: "Aceito", declined: "Recusado", proposedNotice: "Desafio proposto.", respondedNotice: "Resposta ao desafio registada.", actionFailed: "Não foi possível concluir a ação." },
};
