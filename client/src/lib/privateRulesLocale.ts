import type { Locale } from "@/contexts/LocaleContext";
import type { PrivateTableRules } from "@shared/privateTableRules";

export const privateRulesCopy: Record<Locale, {
  title: string;
  creatorOnly: string;
  turnDuration: string;
  chat: string;
  chatOn: string;
  chatOff: string;
  inviteExpiry: string;
  hour: string;
  hours: string;
  day: string;
  days: string;
  saved: string;
  save: string;
  unavailable: string;
  tableName: string;
  tableDescription: string;
  regenerateInvite: string;
  inviteRegenerated: string;
  activeTurn: string;
  archiveTable: string;
  archiveConfirm: string;
  archiveWarning: string;
  archiveCancel: string;
  archived: string;
}> = {
  it: { title: "Regole del tavolo privato", creatorOnly: "Configurabili dal creatore prima dell’avvio.", turnDuration: "Durata turno", chat: "Chat tavolo", chatOn: "Abilitata", chatOff: "Disabilitata", inviteExpiry: "Scadenza invito", hour: "ora", hours: "ore", day: "giorno", days: "giorni", saved: "Regole private aggiornate.", save: "Salva regole", unavailable: "Le regole non possono più essere modificate.", tableName: "Nome del tavolo", tableDescription: "Descrizione", regenerateInvite: "Rigenera link invito", inviteRegenerated: "Nuovo link invito generato.", activeTurn: "Turno attivo", archiveTable: "Archivia tavolo", archiveConfirm: "Conferma archiviazione", archiveWarning: "Il tavolo inattivo verrà chiuso e il link invito non sarà più valido.", archiveCancel: "Annulla", archived: "Tavolo privato archiviato." },
  en: { title: "Private table rules", creatorOnly: "The creator can configure these before the game starts.", turnDuration: "Turn duration", chat: "Table chat", chatOn: "Enabled", chatOff: "Disabled", inviteExpiry: "Invite expiry", hour: "hour", hours: "hours", day: "day", days: "days", saved: "Private rules updated.", save: "Save rules", unavailable: "Rules can no longer be changed.", tableName: "Table name", tableDescription: "Description", regenerateInvite: "Regenerate invite link", inviteRegenerated: "New invite link generated.", activeTurn: "Active turn", archiveTable: "Archive table", archiveConfirm: "Confirm archive", archiveWarning: "The inactive table will be closed and its invite link will stop working.", archiveCancel: "Cancel", archived: "Private table archived." },
  es: { title: "Reglas de mesa privada", creatorOnly: "El creador puede configurarlas antes de iniciar la partida.", turnDuration: "Duración del turno", chat: "Chat de mesa", chatOn: "Activado", chatOff: "Desactivado", inviteExpiry: "Caducidad de invitación", hour: "hora", hours: "horas", day: "día", days: "días", saved: "Reglas privadas actualizadas.", save: "Guardar reglas", unavailable: "Las reglas ya no pueden modificarse.", tableName: "Nombre de la mesa", tableDescription: "Descripción", regenerateInvite: "Regenerar enlace de invitación", inviteRegenerated: "Nuevo enlace de invitación generado.", activeTurn: "Turno activo", archiveTable: "Archivar mesa", archiveConfirm: "Confirmar archivo", archiveWarning: "La mesa inactiva se cerrará y su enlace de invitación dejará de funcionar.", archiveCancel: "Cancelar", archived: "Mesa privada archivada." },
  pt: { title: "Regras da mesa privada", creatorOnly: "O criador pode configurá-las antes do início da partida.", turnDuration: "Duração do turno", chat: "Chat da mesa", chatOn: "Ativado", chatOff: "Desativado", inviteExpiry: "Validade do convite", hour: "hora", hours: "horas", day: "dia", days: "dias", saved: "Regras privadas atualizadas.", save: "Salvar regras", unavailable: "As regras não podem mais ser alteradas.", tableName: "Nome da mesa", tableDescription: "Descrição", regenerateInvite: "Gerar novo link de convite", inviteRegenerated: "Novo link de convite gerado.", activeTurn: "Turno ativo", archiveTable: "Arquivar mesa", archiveConfirm: "Confirmar arquivamento", archiveWarning: "A mesa inativa será fechada e o link de convite deixará de funcionar.", archiveCancel: "Cancelar", archived: "Mesa privada arquivada." },
};

export function formatPrivateInviteExpiry(hours: number, locale: Locale) {
  const copy = privateRulesCopy[locale];
  if (hours >= 24 && hours % 24 === 0) { const days = hours / 24; return `${days} ${days === 1 ? copy.day : copy.days}`; }
  return `${hours} ${hours === 1 ? copy.hour : copy.hours}`;
}

export function privateRuleSummary(rules: PrivateTableRules, locale: Locale) {
  const copy = privateRulesCopy[locale];
  return [
    `${copy.turnDuration}: ${rules.turnDurationSeconds}s`,
    `${copy.chat}: ${rules.chatEnabled ? copy.chatOn : copy.chatOff}`,
    `${copy.inviteExpiry}: ${formatPrivateInviteExpiry(rules.inviteExpiryHours, locale)}`,
  ];
}
