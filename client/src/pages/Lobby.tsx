import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArchiveX, ChevronLeft, Copy, Link2, LockKeyhole, Plus, Radio, Settings2, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { roomCopy } from "@/lib/roomLocale";
import { formatPrivateInviteExpiry, privateRuleSummary, privateRulesCopy } from "@/lib/privateRulesLocale";
import { DEFAULT_PRIVATE_TABLE_RULES, PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS, PRIVATE_TURN_DURATION_OPTIONS, type PrivateTableRules } from "@shared/privateTableRules";

export default function Lobby() {
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = roomCopy[locale];
  const rulesCopy = privateRulesCopy[locale];
  const [, setLocation] = useLocation();
  const publicTables = trpc.tables.listPublic.useQuery(undefined, { refetchInterval: 5000 });
  const myPrivateTables = trpc.tables.myPrivate.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 5000 });
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [queueFeedback, setQueueFeedback] = useState("");
  const [invite, setInvite] = useState<string | null>(null);
  const [createdPrivateRules, setCreatedPrivateRules] = useState<PrivateTableRules | null>(null);
  const [privateRulesOpen, setPrivateRulesOpen] = useState(false);
  const [privateRules, setPrivateRules] = useState<PrivateTableRules>(DEFAULT_PRIVATE_TABLE_RULES);
  const [archiveConfirmingTableId, setArchiveConfirmingTableId] = useState<string | null>(null);

  const createTable = trpc.tables.create.useMutation({
    onSuccess: table => {
      publicTables.refetch();
      myPrivateTables.refetch();
      if (table.invitationToken) {
        setInvite(`${window.location.origin}/invite/${table.invitationToken}`);
        setCreatedPrivateRules(table.privateRules ?? privateRules);
      }
    },
    onError: () => setQueueFeedback(copy.actionFailed ?? ""),
  });
  const joinTable = trpc.tables.join.useMutation({ onSuccess: result => { publicTables.refetch(); setLocation(`/table/${result.tableId}`); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const quickMatch = trpc.tables.quickMatch.useMutation({ onSuccess: result => { setQueueFeedback(""); publicTables.refetch(); if (result.tableId) { setQueuePosition(null); setLocation(`/table/${result.tableId}`); } else if (result.queued && result.position !== undefined) setQueuePosition(result.position); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const leaveQueue = trpc.tables.leaveQueue.useMutation({ onSuccess: () => { setQueuePosition(null); setQueueFeedback(""); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const archivePrivate = trpc.tables.archivePrivate.useMutation({ onSuccess: () => { setArchiveConfirmingTableId(null); setInvite(null); setCreatedPrivateRules(null); myPrivateTables.refetch(); setQueueFeedback(rulesCopy.archived); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });

  const create = (mode: "public_2v2" | "private_2v2") => {
    if (!isAuthenticated) return startLogin();
    createTable.mutate({ mode, privateRules: mode === "private_2v2" ? privateRules : undefined });
  };
  const join = (tableId: string) => { if (!isAuthenticated) return startLogin(); joinTable.mutate({ tableId }); };
  const match = () => { if (!isAuthenticated) return startLogin(); quickMatch.mutate(); };
  useEffect(() => {
    if (!queuePosition) return;
    const timer = window.setInterval(() => quickMatch.mutate(), 5000);
    return () => window.clearInterval(timer);
  }, [queuePosition, quickMatch]);
  const copyInvite = async () => { if (invite) await navigator.clipboard.writeText(invite); };
  const copyPrivateInvite = async (token: string | null) => { if (token) await navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`); };

  return <main className="lobby-page">
    <header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><nav><Link href="/play">{copy.practice}</Link><Link href="/profile">{copy.profile}</Link></nav></header>
    <section className="lobby-hero"><div><p className="eyebrow"><span />{copy.lobbyEyebrow}</p><h1>{copy.lobbyTitleA}<br /><em>{copy.lobbyTitleB}</em></h1><p>{copy.lobbyIntro}</p></div>
      <div className="create-table-panel">
        <button onClick={match} disabled={quickMatch.isPending || Boolean(queuePosition)}><Radio size={19} /><span><b>{copy.quickMatch}</b><small>{copy.quickMatchCopy}</small></span><Plus size={16} /></button>
        <button onClick={() => setPrivateRulesOpen(current => !current)} disabled={createTable.isPending} aria-expanded={privateRulesOpen} aria-controls="private-table-rules"><LockKeyhole size={19} /><span><b>{copy.privateTable}</b><small>{copy.privateTableCopy}</small></span><Settings2 size={16} /></button>
        {privateRulesOpen ? <fieldset id="private-table-rules" className="private-table-rules"><legend>{rulesCopy.title}</legend><p>{rulesCopy.creatorOnly}</p>
          <label>{rulesCopy.tableName}<input value={privateRules.tableName} minLength={3} maxLength={48} onChange={event => setPrivateRules(current => ({ ...current, tableName: event.target.value }))} /></label>
          <label>{rulesCopy.tableDescription}<textarea value={privateRules.tableDescription} maxLength={240} rows={3} onChange={event => setPrivateRules(current => ({ ...current, tableDescription: event.target.value }))} /></label>
          <label>{rulesCopy.turnDuration}<select value={privateRules.turnDurationSeconds} onChange={event => setPrivateRules(current => ({ ...current, turnDurationSeconds: Number(event.target.value) as PrivateTableRules["turnDurationSeconds"] }))}>{PRIVATE_TURN_DURATION_OPTIONS.map(seconds => <option key={seconds} value={seconds}>{seconds}s</option>)}</select></label>
          <label>{rulesCopy.inviteExpiry}<select value={privateRules.inviteExpiryHours} onChange={event => setPrivateRules(current => ({ ...current, inviteExpiryHours: Number(event.target.value) as PrivateTableRules["inviteExpiryHours"] }))}>{PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS.map(hours => <option key={hours} value={hours}>{formatPrivateInviteExpiry(hours, locale)}</option>)}</select></label>
          <label className="private-rule-switch"><input type="checkbox" checked={privateRules.chatEnabled} onChange={event => setPrivateRules(current => ({ ...current, chatEnabled: event.target.checked }))} />{rulesCopy.chat}<span>{privateRules.chatEnabled ? rulesCopy.chatOn : rulesCopy.chatOff}</span></label>
          <button type="button" onClick={() => create("private_2v2")} disabled={createTable.isPending || privateRules.tableName.trim().length < 3}>{copy.privateTable}</button>
        </fieldset> : null}
        {queuePosition ? <p className="matchmaking-notice" role="status">{copy.waiting} · {queuePosition} / 4 <button onClick={() => leaveQueue.mutate()} disabled={leaveQueue.isPending} aria-label={copy.cancelQueue}>×</button></p> : null}
        {queueFeedback ? <p className="matchmaking-notice" role="alert">{queueFeedback}</p> : null}
        {invite && <div className="invite-created"><Link2 size={16} /><p>{copy.inviteReady}<br /><small>{invite}</small></p><button onClick={copyInvite} aria-label={copy.copyInvite}><Copy size={15} /></button></div>}
        {createdPrivateRules ? <div className="lobby-rules-summary"><b>{createdPrivateRules.tableName}</b>{createdPrivateRules.tableDescription ? <p>{createdPrivateRules.tableDescription}</p> : null}<ul>{privateRuleSummary(createdPrivateRules, locale).map(rule => <li key={rule}>{rule}</li>)}</ul></div> : null}
        {myPrivateTables.data?.length ? <div className="lobby-rules-summary private-table-list"><b>{rulesCopy.title}</b>{myPrivateTables.data.map(table => <article key={table.id}><div><strong>{table.privateRules?.tableName ?? rulesCopy.title}</strong>{table.privateRules?.tableDescription ? <small>{table.privateRules.tableDescription}</small> : null}{table.invitationToken ? <small className="private-invite-url">{window.location.origin}/invite/{table.invitationToken}</small> : null}</div><div><Link href={`/table/${table.id}`}>{copy.privateTable}</Link>{table.invitationToken ? <button type="button" onClick={() => copyPrivateInvite(table.invitationToken)} aria-label={copy.copyInvite}><Copy size={14} /></button> : null}</div>{archiveConfirmingTableId === table.id ? <div className="private-archive-confirm" role="alertdialog" aria-label={rulesCopy.archiveTable}><p>{rulesCopy.archiveWarning}</p><button type="button" onClick={() => setArchiveConfirmingTableId(null)}>{rulesCopy.archiveCancel}</button><button type="button" onClick={() => archivePrivate.mutate({ tableId: table.id })} disabled={archivePrivate.isPending}><ArchiveX size={14} />{rulesCopy.archiveConfirm}</button></div> : <button type="button" className="private-archive-trigger" onClick={() => setArchiveConfirmingTableId(table.id)}><ArchiveX size={14} />{rulesCopy.archiveTable}</button>}</article>)}</div> : null}
      </div>
    </section>
    <section className="open-tables"><div className="open-tables-head"><div><p className="eyebrow"><span />{copy.available}</p><h2>{copy.openTables}</h2></div><span><i />{copy.refreshing}</span></div>
      {publicTables.isLoading ? <p className="tables-empty">{copy.looking}</p> : publicTables.data?.length ? <div className="table-rows">{publicTables.data.map((table, index) => <div className="table-row" key={table.id}><span className="table-seat-count"><UsersRound size={17} />{table.seatCount} / 4</span><span><b>{copy.classicPairs}</b><small>{copy.publicTable} · #{String(index + 1).padStart(2, "0")}</small></span><span className="table-availability">{copy.waiting}</span><button onClick={() => join(table.id)} disabled={joinTable.isPending}>{joinTable.isSuccess ? copy.requested : copy.join}</button></div>)}</div> : <div className="tables-empty"><UsersRound size={28} /><h2>{copy.quiet}</h2><p>{copy.quietCopy}</p><button onClick={match}>{copy.find}</button></div>}
    </section>
  </main>;
}
