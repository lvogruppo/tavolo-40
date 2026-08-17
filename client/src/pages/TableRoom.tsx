import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { ChevronLeft, Save, Send, Settings2, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { roomCopy } from "@/lib/roomLocale";
import { formatPrivateInviteExpiry, privateRulesCopy, privateRuleSummary } from "@/lib/privateRulesLocale";
import { PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS, PRIVATE_TURN_DURATION_OPTIONS, type PrivateTableRules } from "@shared/privateTableRules";

const order = ["north", "east", "south", "west"] as const;

export default function TableRoom() {
  const [, params] = useRoute("/table/:tableId");
  const tableId = params?.tableId ?? "";
  const { isAuthenticated, user } = useAuth();
  const { locale } = useLocale();
  const copy = roomCopy[locale];
  const rulesCopy = privateRulesCopy[locale];
  const fallback = locale === "it" ? { finalizeTitle: "Registra il risultato", finalizeCopy: "Solo il proprietario può chiudere la partita per tutte le giocatrici e i giocatori.", teamAScore: "Punti squadra A", teamBScore: "Punti squadra B", recordFinal: "Chiudi e registra", finalResult: "Risultato finale", actionFailed: "L’azione non è stata completata." } : locale === "es" ? { finalizeTitle: "Registrar el resultado", finalizeCopy: "Solo el anfitrión puede cerrar la partida para todos los jugadores.", teamAScore: "Puntos equipo A", teamBScore: "Puntos equipo B", recordFinal: "Cerrar y registrar", finalResult: "Resultado final", actionFailed: "No se pudo completar la acción." } : locale === "pt" ? { finalizeTitle: "Registrar resultado", finalizeCopy: "Somente o anfitrião pode encerrar a partida para todos os jogadores.", teamAScore: "Pontos da equipe A", teamBScore: "Pontos da equipe B", recordFinal: "Encerrar e registrar", finalResult: "Resultado final", actionFailed: "Não foi possível concluir a ação." } : { finalizeTitle: "Record the result", finalizeCopy: "Only the host can close the game for every player.", teamAScore: "Team A score", teamBScore: "Team B score", recordFinal: "Close and record", finalResult: "Final result", actionFailed: "The action could not be completed." };
  const finish = { ...fallback, ...copy };
  const room = trpc.tables.room.useQuery({ tableId }, { enabled: isAuthenticated && Boolean(tableId), refetchInterval: 4000 });
  const messages = trpc.chat.list.useQuery({ channel: "table", channelId: tableId }, { enabled: isAuthenticated && Boolean(tableId), refetchInterval: 4000 });
  const sendMessage = trpc.chat.send.useMutation({ onSuccess: () => messages.refetch(), onError: () => setNotice(finish.actionFailed) });
  const finalize = trpc.tables.finalize.useMutation({ onSuccess: () => { setNotice(finish.finalResult); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const updatePrivateRules = trpc.tables.updatePrivateRules.useMutation({ onSuccess: result => { setDraftRules(result.privateRules); setNotice(rulesCopy.saved); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const [body, setBody] = useState("");
  const [teamAScore, setTeamAScore] = useState("0");
  const [teamBScore, setTeamBScore] = useState("0");
  const [notice, setNotice] = useState("");
  const [draftRules, setDraftRules] = useState<PrivateTableRules | null>(null);
  const send = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (body.trim()) sendMessage.mutate({ channel: "table", channelId: tableId, body }); setBody(""); };
  const recordResult = (event: FormEvent) => { event.preventDefault(); finalize.mutate({ tableId, teamAScore: Number(teamAScore), teamBScore: Number(teamBScore) }); };

  if (!isAuthenticated) return <main className="room-page room-gate"><p>{copy.roomGate}</p><button onClick={startLogin}>{copy.signIn}</button></main>;
  if (room.isLoading) return <main className="room-page room-loading">{copy.preparing}</main>;
  if (!room.data) return <main className="room-page room-loading">{copy.unavailable}</main>;
  const seatMap = new Map(room.data.seats.map(seat => [seat.position, seat]));
  const active = room.data.table.status === "in_progress";
  const canFinalize = active && room.data.game?.status === "active" && room.data.table.hostUserId === user?.id;
  const privateRules = room.data.privateRules;
  const displayedRules = draftRules ?? privateRules;
  const savePrivateRules = () => { if (displayedRules) updatePrivateRules.mutate({ tableId, privateRules: displayedRules }); };

  return <main className="room-page">
    <header className="profile-header"><Link href="/lobby" className="game-back"><ChevronLeft size={17} />{copy.backLobby}</Link><nav><Link href="/profile">{copy.profile}</Link></nav></header>
    <section className="room-hero"><p className="eyebrow"><span />{copy.roomEyebrow}</p><h1>{active ? copy.roomActive : copy.roomWaiting}</h1><p>{active ? copy.roomActiveCopy : copy.roomWaitingCopy}</p></section>
    <section className="room-grid">
        <div className="seat-board">
        <div className="room-status"><UsersRound size={18} /><span>{room.data.seats.length} / 4 {copy.seated}</span><b>{active ? copy.roomActive : copy.roomWaiting}</b></div>
          <div className="room-seats">{order.map(position => { const seat = seatMap.get(position); return <article key={position} className={seat ? "room-seat taken" : "room-seat"}><span>{position.toUpperCase()}</span><b>{seat?.displayName ?? copy.openSeat}</b><small>{seat ? `${copy.team} ${seat.team.toUpperCase()} · ${copy.seated}` : copy.waitingPlayer}</small></article>; })}</div>
          {privateRules ? <section className="private-rules-summary"><div><p className="eyebrow"><span />{rulesCopy.title}</p><h2><Settings2 size={18} />{rulesCopy.title}</h2><ul>{privateRuleSummary(privateRules, locale).map(rule => <li key={rule}>{rule}</li>)}</ul></div>{room.data.canManagePrivateRules && displayedRules ? <div className="private-rules-editor"><p>{rulesCopy.creatorOnly}</p><label>{rulesCopy.turnDuration}<select value={displayedRules.turnDurationSeconds} onChange={event => setDraftRules({ ...displayedRules, turnDurationSeconds: Number(event.target.value) as PrivateTableRules["turnDurationSeconds"] })}>{PRIVATE_TURN_DURATION_OPTIONS.map(seconds => <option key={seconds} value={seconds}>{seconds}s</option>)}</select></label><label>{rulesCopy.inviteExpiry}<select value={displayedRules.inviteExpiryHours} onChange={event => setDraftRules({ ...displayedRules, inviteExpiryHours: Number(event.target.value) as PrivateTableRules["inviteExpiryHours"] })}>{PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS.map(hours => <option key={hours} value={hours}>{formatPrivateInviteExpiry(hours, locale)}</option>)}</select></label><label className="private-rule-switch"><input type="checkbox" checked={displayedRules.chatEnabled} onChange={event => setDraftRules({ ...displayedRules, chatEnabled: event.target.checked })} />{rulesCopy.chat}<span>{displayedRules.chatEnabled ? rulesCopy.chatOn : rulesCopy.chatOff}</span></label><button type="button" onClick={savePrivateRules} disabled={updatePrivateRules.isPending}><Save size={16} />{rulesCopy.save}</button></div> : null}</section> : null}
        {canFinalize ? <form className="room-finalize" onSubmit={recordResult}><div><p className="eyebrow"><span />{finish.finalizeTitle}</p><p>{finish.finalizeCopy}</p></div><label>{finish.teamAScore}<input type="number" value={teamAScore} onChange={event => setTeamAScore(event.target.value)} /></label><label>{finish.teamBScore}<input type="number" value={teamBScore} onChange={event => setTeamBScore(event.target.value)} /></label><button disabled={finalize.isPending}>{finish.recordFinal}</button></form> : null}
        {notice ? <p className="challenge-notice" role="status">{notice}</p> : null}
      </div>
      <aside className="room-chat"><div><p className="eyebrow"><span />{copy.tableChat}</p><h2>{copy.atTable}</h2></div><div className="chat-thread">{messages.data?.length ? [...messages.data].reverse().map(message => <div className="chat-message" key={message.id}><span>{copy.player} #{message.authorUserId}</span><p>{message.body}</p></div>) : <p className="room-chat-empty">{copy.messagesEmpty}</p>}</div>{privateRules?.chatEnabled === false ? <p className="room-chat-empty">{rulesCopy.chat}: {rulesCopy.chatOff}</p> : <form className="chat-compose" onSubmit={send}><input value={body} maxLength={800} onChange={event => setBody(event.target.value)} placeholder={copy.writeTable} /><button aria-label={copy.send} disabled={sendMessage.isPending}><Send size={17} /></button></form>}</aside>
    </section>
  </main>;
}
