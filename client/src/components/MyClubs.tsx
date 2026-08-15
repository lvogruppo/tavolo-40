import { LogOut, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { clubCopy } from "@/lib/clubLocale";

export function MyClubs() {
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = clubCopy[locale];
  const memberships = trpc.clubs.mine.useQuery(undefined, { enabled: isAuthenticated });
  const [notice, setNotice] = useState("");
  const leave = trpc.clubs.leave.useMutation({ onSuccess: () => { setNotice(copy.membershipUpdated); memberships.refetch(); }, onError: () => setNotice(copy.actionFailed) });
  if (!isAuthenticated) return <aside className="club-challenges club-challenges-gate"><ShieldCheck size={20} /><div><b>{copy.yourClubs}</b><p>{copy.signInCopy}</p></div><button onClick={startLogin}>{copy.signIn}</button></aside>;
  if (!memberships.data?.length) return null;
  return <aside className="club-challenges my-clubs"><div className="challenge-title"><div><p className="eyebrow"><span />{copy.yourClubs}</p><h3>{copy.seats}</h3></div><ShieldCheck size={20} /></div><div className="challenge-list">{memberships.data.map(club => { const roleLabel = club.role === "owner" ? copy.owner : club.role === "officer" ? copy.officer : copy.member; return <div className="challenge-row" key={club.clubId}><span>{roleLabel}</span><div className="challenge-context"><b>{club.clubName}</b><small>{club.totalPoints.toLocaleString()} {copy.points}</small></div>{club.role === "owner" ? <small>{copy.ownerSeat}</small> : <button className="quiet-button" disabled={leave.isPending} onClick={() => leave.mutate({ clubId: club.clubId })}><LogOut size={13} />{copy.leave}</button>}</div>; })}</div>{notice ? <p className="challenge-notice" role="status">{notice}</p> : null}</aside>;
}
