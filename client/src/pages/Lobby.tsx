import { Link, useLocation } from "wouter";
import { useState } from "react";
import { ChevronLeft, Copy, Link2, LockKeyhole, Plus, Radio, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

export default function Lobby() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const publicTables = trpc.tables.listPublic.useQuery(undefined, { refetchInterval: 5000 });
  const createTable = trpc.tables.create.useMutation({ onSuccess: () => publicTables.refetch() });
  const joinTable = trpc.tables.join.useMutation({ onSuccess: result => { publicTables.refetch(); setLocation(`/table/${result.tableId}`); } });
  const quickMatch = trpc.tables.quickMatch.useMutation({ onSuccess: result => { publicTables.refetch(); setLocation(`/table/${result.tableId}`); } });
  const [invite, setInvite] = useState<string | null>(null);
  const create = (mode: "public_2v2" | "private_2v2") => { if (!isAuthenticated) return startLogin(); createTable.mutate({ mode }, { onSuccess: table => { if (table.invitationToken) setInvite(`${window.location.origin}/invite/${table.invitationToken}`); } }); };
  const join = (tableId: string) => { if (!isAuthenticated) return startLogin(); joinTable.mutate({ tableId }); };
  const match = () => { if (!isAuthenticated) return startLogin(); quickMatch.mutate(); };
  const copyInvite = async () => { if (invite) await navigator.clipboard.writeText(invite); };
  return <main className="lobby-page"><header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><nav><Link href="/play">Practice</Link><Link href="/profile">Profile</Link></nav></header><section className="lobby-hero"><div><p className="eyebrow"><span />THE LOBBY</p><h1>Find a seat.<br /><em>Make a table.</em></h1><p>Public tables welcome four players into Classic Pairs. A private table gives you a private invitation link to share with your own group.</p></div><div className="create-table-panel"><button onClick={match} disabled={quickMatch.isPending}><Radio size={19} /><span><b>Quick match</b><small>Find the first available public seat</small></span><Plus size={16} /></button><button onClick={() => create("private_2v2")} disabled={createTable.isPending}><LockKeyhole size={19} /><span><b>Private table</b><small>Create a 7-day invitation link</small></span><Plus size={16} /></button>{invite && <div className="invite-created"><Link2 size={16} /><p>Private invite ready<br /><small>{invite}</small></p><button onClick={copyInvite} aria-label="Copy invite link"><Copy size={15} /></button></div>}</div></section><section className="open-tables"><div className="open-tables-head"><div><p className="eyebrow"><span />AVAILABLE NOW</p><h2>Open tables</h2></div><span><i />Refreshes automatically</span></div>{publicTables.isLoading ? <p className="tables-empty">Looking for open seats…</p> : publicTables.data?.length ? <div className="table-rows">{publicTables.data.map((table, index) => <div className="table-row" key={table.id}><span className="table-seat-count"><UsersRound size={17} />{table.seatCount} / 4</span><span><b>Classic Pairs</b><small>Public table · #{String(index + 1).padStart(2, "0")}</small></span><span className="table-availability">Waiting for players</span><button onClick={() => join(table.id)} disabled={joinTable.isPending}>{joinTable.isSuccess ? "Seat requested" : "Join table"}</button></div>)}</div> : <div className="tables-empty"><UsersRound size={28} /><h2>The lobby is quiet for now.</h2><p>Be the first to open a public table and invite the next players in.</p><button onClick={match}>Find a table</button></div>}</section></main>;
}
