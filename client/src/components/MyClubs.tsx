import { LogOut, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

export function MyClubs() {
  const { isAuthenticated } = useAuth();
  const memberships = trpc.clubs.mine.useQuery(undefined, { enabled: isAuthenticated });
  const [notice, setNotice] = useState("");
  const leave = trpc.clubs.leave.useMutation({ onSuccess: () => { setNotice("Membership updated."); memberships.refetch(); }, onError: error => setNotice(error.message) });
  if (!isAuthenticated) return <aside className="club-challenges club-challenges-gate"><ShieldCheck size={20} /><div><b>Your Clubs</b><p>Sign in to see the circles where you play.</p></div><button onClick={startLogin}>Sign in</button></aside>;
  if (!memberships.data?.length) return null;
  return <aside className="club-challenges my-clubs"><div className="challenge-title"><div><p className="eyebrow"><span />YOUR CLUBS</p><h3>Your seats in the room.</h3></div><ShieldCheck size={20} /></div><div className="challenge-list">{memberships.data.map(club => <div className="challenge-row" key={club.clubId}><span>{club.role}</span><div className="challenge-context"><b>{club.clubName}</b><small>{club.totalPoints.toLocaleString()} pts</small></div>{club.role === "owner" ? <small>Owner seat</small> : <button className="quiet-button" disabled={leave.isPending} onClick={() => leave.mutate({ clubId: club.clubId })}><LogOut size={13} />Leave</button>}</div>)}</div>{notice ? <p className="challenge-notice" role="status">{notice}</p> : null}</aside>;
}
