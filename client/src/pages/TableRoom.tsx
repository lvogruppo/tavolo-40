import { FormEvent, useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { ArchiveX, ChevronLeft, Copy, RotateCcw, Save, Send, Settings2, Timer, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { roomCopy } from "@/lib/roomLocale";
import { formatPrivateInviteExpiry, privateRulesCopy, privateRuleSummary } from "@/lib/privateRulesLocale";
import { PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS, PRIVATE_TURN_DURATION_OPTIONS, type PrivateTableRules } from "@shared/privateTableRules";

const order = ["north", "east", "south", "west"] as const;
const formatCountdown = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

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
  const [body, setBody] = useState("");
  const [teamAScore, setTeamAScore] = useState("0");
  const [teamBScore, setTeamBScore] = useState("0");
  const [notice, setNotice] = useState("");
  const [draftRules, setDraftRules] = useState<PrivateTableRules | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [archiveConfirming, setArchiveConfirming] = useState(false);
  const [restoreConfirming, setRestoreConfirming] = useState(false);
  const [clockNow, setClockNow] = useState(Date.now());
  const sendMessage = trpc.chat.send.useMutation({ onSuccess: () => messages.refetch(), onError: () => setNotice(finish.actionFailed) });
  const finalize = trpc.tables.finalize.useMutation({ onSuccess: () => { setNotice(finish.finalResult); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const updatePrivateRules = trpc.tables.updatePrivateRules.useMutation({ onSuccess: result => { setDraftRules(result.privateRules); setNotice(rulesCopy.saved); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const regenerateInvite = trpc.tables.regenerateInvite.useMutation({ onSuccess: result => { setInviteUrl(`${window.location.origin}/invite/${result.invitationToken}`); setNotice(rulesCopy.inviteRegenerated); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const archivePrivate = trpc.tables.archivePrivate.useMutation({ onSuccess: () => { setArchiveConfirming(false); setNotice(rulesCopy.archived); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const restorePrivate = trpc.tables.restorePrivate.useMutation({ onSuccess: result => { setRestoreConfirming(false); setInviteUrl(`${window.location.origin}/invite/${result.invitationToken}`); setNotice(rulesCopy.restored); room.refetch(); }, onError: () => setNotice(finish.actionFailed) });
  const tableState = room.data?.table.state as Record<string, unknown> | undefined;
  const deadline = typeof tableState?.turnDeadlineAt === "number" ? tableState.turnDeadlineAt : null;
  useEffect(() => {
    if (!deadline) return;
    setClockNow(Date.now());
    const interval = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [deadline]);

  const send = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (body.trim()) sendMessage.mutate({ channel: "table", channelId: tableId, body }); setBody(""); };
  const recordResult = (event: FormEvent) => { event.preventDefault(); finalize.mutate({ tableId, teamAScore: Number(teamAScore), teamBScore: Number(teamBScore) }); };
  if (!isAuthenticated) return <main className="room-page room-gate"><p>{copy.roomGate}</p><button onClick={startLogin}>{copy.signIn}</button></main>;
  if (room.isLoading) return <main className="room-page room-loading">{copy.preparing}</main>;
  if (!room.data) return <main className="room-page room-loading">{copy.unavailable}</main>;
  const seatMap = new Map(room.data.seats.map(seat => [seat.position, seat]));
  const active = room.data.table.status === "in_progress";
  const archived = room.data.table.status === "cancelled";
  const canFinalize = active && room.data.game?.status === "active" && room.data.table.hostUserId === user?.id;
  const privateRules = room.data.privateRules;
  const displayedRules = draftRules ?? privateRules;
  const turnSeconds = deadline ? Math.max(0, Math.ceil((deadline - clockNow) / 1000)) : null;
  const activeSeat = room.data.seats.find(seat => seat.userId === room.data.table.currentPlayerUserId);
  const savePrivateRules = () => { if (displayedRules) updatePrivateRules.mutate({ tableId, privateRules: displayedRules }); };
  const copyInvite = async () => { if (inviteUrl) await navigator.clipboard.writeText(inviteUrl); };

  return <main className="room-page">
    <header className="profile-header"><Link href="/lobby" className="game-back"><ChevronLeft size={17} />{copy.backLobby}</Link><nav><Link href="/profile">{copy.profile}</Link></nav></header>
    <section className="room-hero"><p className="eyebrow"><span />{copy.roomEyebrow}</p><h1>{privateRules?.tableName ?? (active ? copy.roomActive : copy.roomWaiting)}</h1><p>{privateRules?.tableDescription || (active ? copy.roomActiveCopy : copy.roomWaitingCopy)}</p></section>
    <section className="room-grid"><div className="seat-board">
      <div className="room-status"><UsersRound size={18} /><span>{room.data.seats.length} / 4 {copy.seated}</span><b>{archived ? rulesCopy.archived : active ? copy.roomActive : copy.roomWaiting}</b>{active && turnSeconds !== null ? <strong className="room-turn-timer"><Timer size={16} />{rulesCopy.activeTurn}: {activeSeat?.displayName ?? "—"} · {formatCountdown(turnSeconds)}</strong> : null}</div>
      <div className="room-seats">{order.map(position => { const seat = seatMap.get(position); return <article key={position} className={seat ? "room-seat taken" : "room-seat"}><span>{position.toUpperCase()}</span><b>{seat?.displayName ?? copy.openSeat}</b><small>{seat ? `${copy.team} ${seat.team.toUpperCase()} · ${copy.seated}` : copy.waitingPlayer}</small></article>; })}</div>
      {privateRules ? <section className="private-rules-summary"><div><p className="eyebrow"><span />{rulesCopy.title}</p><h2><Settings2 size={18} />{privateRules.tableName}</h2>{privateRules.tableDescription ? <p>{privateRules.tableDescription}</p> : null}<ul>{privateRuleSummary(privateRules, locale).map(rule => <li key={rule}>{rule}</li>)}</ul>{inviteUrl ? <p className="invite-created"><small>{inviteUrl}</small><button type="button" onClick={copyInvite}><Copy size={15} /></button></p> : null}</div>
        {room.data.canManagePrivateRules && displayedRules ? <div className="private-rules-editor"><p>{rulesCopy.creatorOnly}</p><label>{rulesCopy.tableName}<input value={displayedRules.tableName} minLength={3} maxLength={48} onChange={event => setDraftRules({ ...displayedRules, tableName: event.target.value })} /></label><label>{rulesCopy.tableDescription}<textarea value={displayedRules.tableDescription} maxLength={240} rows={3} onChange={event => setDraftRules({ ...displayedRules, tableDescription: event.target.value })} /></label><label>{rulesCopy.turnDuration}<select value={displayedRules.turnDurationSeconds} onChange={event => setDraftRules({ ...displayedRules, turnDurationSeconds: Number(event.target.value) as PrivateTableRules["turnDurationSeconds"] })}>{PRIVATE_TURN_DURATION_OPTIONS.map(seconds => <option key={seconds} value={seconds}>{seconds}s</option>)}</select></label><label>{rulesCopy.inviteExpiry}<select value={displayedRules.inviteExpiryHours} onChange={event => setDraftRules({ ...displayedRules, inviteExpiryHours: Number(event.target.value) as PrivateTableRules["inviteExpiryHours"] })}>{PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS.map(hours => <option key={hours} value={hours}>{formatPrivateInviteExpiry(hours, locale)}</option>)}</select></label><label className="private-rule-switch"><input type="checkbox" checked={displayedRules.chatEnabled} onChange={event => setDraftRules({ ...displayedRules, chatEnabled: event.target.checked })} />{rulesCopy.chat}<span>{displayedRules.chatEnabled ? rulesCopy.chatOn : rulesCopy.chatOff}</span></label><button type="button" onClick={savePrivateRules} disabled={updatePrivateRules.isPending || displayedRules.tableName.trim().length < 3}><Save size={16} />{rulesCopy.save}</button><button type="button" onClick={() => regenerateInvite.mutate({ tableId })} disabled={regenerateInvite.isPending}><RotateCcw size={16} />{rulesCopy.regenerateInvite}</button></div> : null}
        {room.data.canArchivePrivateTable ? <div className="private-archive-control">{archiveConfirming ? <div role="alertdialog" aria-label={rulesCopy.archiveTable}><p>{rulesCopy.archiveWarning}</p><button type="button" onClick={() => setArchiveConfirming(false)}>{rulesCopy.archiveCancel}</button><button type="button" onClick={() => archivePrivate.mutate({ tableId })} disabled={archivePrivate.isPending}><ArchiveX size={16} />{rulesCopy.archiveConfirm}</button></div> : <button type="button" onClick={() => setArchiveConfirming(true)}><ArchiveX size={16} />{rulesCopy.archiveTable}</button>}</div> : null}
        {room.data.canRestorePrivateTable ? <div className="private-archive-control">{restoreConfirming ? <div role="alertdialog" aria-label={rulesCopy.restoreTable}><p>{rulesCopy.restoreWarning}</p><button type="button" onClick={() => setRestoreConfirming(false)}>{rulesCopy.archiveCancel}</button><button type="button" onClick={() => restorePrivate.mutate({ tableId })} disabled={restorePrivate.isPending}><RotateCcw size={16} />{rulesCopy.restoreConfirm}</button></div> : <button type="button" onClick={() => setRestoreConfirming(true)}><RotateCcw size={16} />{rulesCopy.restoreTable}</button>}</div> : null}
      </section> : null}
      {canFinalize ? <form className="room-finalize" onSubmit={recordResult}><div><p className="eyebrow"><span />{finish.finalizeTitle}</p><p>{finish.finalizeCopy}</p></div><label>{finish.teamAScore}<input type="number" value={teamAScore} onChange={event => setTeamAScore(event.target.value)} /></label><label>{finish.teamBScore}<input type="number" value={teamBScore} onChange={event => setTeamBScore(event.target.value)} /></label><button disabled={finalize.isPending}>{finish.recordFinal}</button></form> : null}
      {notice ? <p className="challenge-notice" role="status">{notice}</p> : null}
    </div>
      <aside className="room-chat"><div><p className="eyebrow"><span />{copy.tableChat}</p><h2>{copy.atTable}</h2></div><div className="chat-thread">{messages.data?.length ? [...messages.data].reverse().map(message => <div className="chat-message" key={message.id}><span>{copy.player} #{message.authorUserId}</span><p>{message.body}</p></div>) : <p className="room-chat-empty">{copy.messagesEmpty}</p>}</div>{archived ? <p className="room-chat-empty">{rulesCopy.archived}</p> : privateRules?.chatEnabled === false ? <p className="room-chat-empty">{rulesCopy.chat}: {rulesCopy.chatOff}</p> : <form className="chat-compose" onSubmit={send}><input value={body} maxLength={800} onChange={event => setBody(event.target.value)} placeholder={copy.writeTable} /><button aria-label={copy.send} disabled={sendMessage.isPending}><Send size={17} /></button></form>}</aside>
    </section>
  </main>;
}
