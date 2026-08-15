import { Link, useLocation, useRoute } from "wouter";
import { ChevronLeft, Link2, LogIn, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

export default function Invite() {
  const [, params] = useRoute("/invite/:token");
  const token = params?.token ?? "";
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const invite = trpc.tables.invite.useQuery({ token }, { enabled: Boolean(token) });
  const join = trpc.tables.join.useMutation({ onSuccess: result => setLocation(`/table/${result.tableId}`) });
  return <main className="invite-page"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><div className="invite-card"><Link2 size={28} /><p className="eyebrow"><span />PRIVATE INVITATION</p>{invite.isLoading ? <><h1>Checking<br /><em>your seat.</em></h1><p>Verifying this invitation link…</p></> : invite.data ? <><h1>A place is<br /><em>saved for you.</em></h1><p>Join a private Classic Pairs table. The host will see you ready in the lobby before the table begins.</p>{isAuthenticated ? <button onClick={() => join.mutate({ tableId: invite.data!.id })} disabled={join.isPending}><UsersRound size={17} />{join.isSuccess ? "Seat confirmed" : "Join this table"}</button> : <button onClick={startLogin}><LogIn size={17} />Sign in to join</button>}</> : <><h1>This invitation<br /><em>has expired.</em></h1><p>The private table may already be full or the invitation link may no longer be valid.</p><Link href="/lobby">Browse public tables</Link></>}</div></main>;
}
