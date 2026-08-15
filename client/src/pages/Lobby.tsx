import { Link, useLocation } from "wouter";
import { useEffect, useState } from "react";
import { ChevronLeft, Copy, Link2, LockKeyhole, Plus, Radio, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { roomCopy } from "@/lib/roomLocale";

export default function Lobby() {
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = roomCopy[locale];
  const [, setLocation] = useLocation();
  const publicTables = trpc.tables.listPublic.useQuery(undefined, { refetchInterval: 5000 });
  const createTable = trpc.tables.create.useMutation({ onSuccess: () => publicTables.refetch(), onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const joinTable = trpc.tables.join.useMutation({ onSuccess: result => { publicTables.refetch(); setLocation(`/table/${result.tableId}`); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [queueFeedback, setQueueFeedback] = useState("");
  const quickMatch = trpc.tables.quickMatch.useMutation({ onSuccess: result => { setQueueFeedback(""); publicTables.refetch(); if (result.tableId) { setQueuePosition(null); setLocation(`/table/${result.tableId}`); } else if (result.queued && result.position !== undefined) setQueuePosition(result.position); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const leaveQueue = trpc.tables.leaveQueue.useMutation({ onSuccess: () => { setQueuePosition(null); setQueueFeedback(""); }, onError: () => setQueueFeedback(copy.actionFailed ?? "") });
  const [invite, setInvite] = useState<string | null>(null);
  const create = (mode: "public_2v2" | "private_2v2") => { if (!isAuthenticated) return startLogin(); createTable.mutate({ mode }, { onSuccess: table => { if (table.invitationToken) setInvite(`${window.location.origin}/invite/${table.invitationToken}`); } }); };
  const join = (tableId: string) => { if (!isAuthenticated) return startLogin(); joinTable.mutate({ tableId }); };
  const match = () => { if (!isAuthenticated) return startLogin(); quickMatch.mutate(); };
  useEffect(() => { if (!queuePosition) return; const timer = window.setInterval(() => quickMatch.mutate(), 5000); return () => window.clearInterval(timer); }, [queuePosition, quickMatch]);
  const copyInvite = async () => { if (invite) await navigator.clipboard.writeText(invite); };
  return <main className="lobby-page"><header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><nav><Link href="/play">{copy.practice}</Link><Link href="/profile">{copy.profile}</Link></nav></header><section className="lobby-hero"><div><p className="eyebrow"><span />{copy.lobbyEyebrow}</p><h1>{copy.lobbyTitleA}<br /><em>{copy.lobbyTitleB}</em></h1><p>{copy.lobbyIntro}</p></div><div className="create-table-panel"><button onClick={match} disabled={quickMatch.isPending || Boolean(queuePosition)}><Radio size={19} /><span><b>{copy.quickMatch}</b><small>{copy.quickMatchCopy}</small></span><Plus size={16} /></button><button onClick={() => create("private_2v2")} disabled={createTable.isPending}><LockKeyhole size={19} /><span><b>{copy.privateTable}</b><small>{copy.privateTableCopy}</small></span><Plus size={16} /></button>{queuePosition ? <p className="matchmaking-notice" role="status">{copy.waiting} · {queuePosition} / 4 <button onClick={() => leaveQueue.mutate()} disabled={leaveQueue.isPending} aria-label={copy.cancelQueue}>×</button></p> : null}{queueFeedback ? <p className="matchmaking-notice" role="alert">{queueFeedback}</p> : null}{invite && <div className="invite-created"><Link2 size={16} /><p>{copy.inviteReady}<br /><small>{invite}</small></p><button onClick={copyInvite} aria-label={copy.copyInvite}><Copy size={15} /></button></div>}</div></section><section className="open-tables"><div className="open-tables-head"><div><p className="eyebrow"><span />{copy.available}</p><h2>{copy.openTables}</h2></div><span><i />{copy.refreshing}</span></div>{publicTables.isLoading ? <p className="tables-empty">{copy.looking}</p> : publicTables.data?.length ? <div className="table-rows">{publicTables.data.map((table, index) => <div className="table-row" key={table.id}><span className="table-seat-count"><UsersRound size={17} />{table.seatCount} / 4</span><span><b>{copy.classicPairs}</b><small>{copy.publicTable} · #{String(index + 1).padStart(2, "0")}</small></span><span className="table-availability">{copy.waiting}</span><button onClick={() => join(table.id)} disabled={joinTable.isPending}>{joinTable.isSuccess ? copy.requested : copy.join}</button></div>)}</div> : <div className="tables-empty"><UsersRound size={28} /><h2>{copy.quiet}</h2><p>{copy.quietCopy}</p><button onClick={match}>{copy.find}</button></div>}</section></main>;
}
