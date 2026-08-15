import { useEffect, useMemo, useState } from "react";
import { Flag, Handshake, ShieldCheck } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

export function ClubChallenges() {
  const { isAuthenticated } = useAuth();
  const memberships = trpc.clubs.mine.useQuery(undefined, { enabled: isAuthenticated });
  const directory = trpc.clubs.list.useQuery();
  const managerClubs = useMemo(() => (memberships.data ?? []).filter(club => club.role === "owner" || club.role === "officer"), [memberships.data]);
  const [activeClubId, setActiveClubId] = useState("");
  const [targetClubId, setTargetClubId] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!activeClubId && managerClubs[0]) setActiveClubId(managerClubs[0].clubId);
  }, [activeClubId, managerClubs]);

  const challenges = trpc.clubs.challenges.useQuery({ clubId: activeClubId || "unavailable-club" }, { enabled: Boolean(activeClubId), refetchInterval: 5000 });
  const challenge = trpc.clubs.challenge.useMutation({
    onSuccess: () => { setNotice("Challenge proposed."); setTargetClubId(""); challenges.refetch(); },
    onError: error => setNotice(error.message),
  });
  const respond = trpc.clubs.respondChallenge.useMutation({
    onSuccess: () => { setNotice("Challenge updated."); challenges.refetch(); },
    onError: error => setNotice(error.message),
  });

  if (!isAuthenticated) return <aside className="club-challenges club-challenges-gate"><ShieldCheck size={20} /><div><b>Club challenges</b><p>Sign in to create a Club, join one, or manage its challenges.</p></div><button onClick={startLogin}>Sign in</button></aside>;
  if (memberships.isLoading) return <aside className="club-challenges"><p>Loading Club roles…</p></aside>;
  if (!managerClubs.length) return <aside className="club-challenges club-challenges-gate"><ShieldCheck size={20} /><div><b>Challenges for Club managers</b><p>Create a Club or receive an officer role to propose and respond to challenges.</p></div></aside>;

  const targets = (directory.data ?? []).filter(club => club.id !== activeClubId);
  const names = new Map((directory.data ?? []).map(club => [club.id, club.name]));
  return <aside className="club-challenges"><div className="challenge-title"><div><p className="eyebrow"><span />CLUB CHALLENGES</p><h3>Set the next table.</h3></div><Flag size={20} /></div><div className="challenge-controls"><label>Your Club<select value={activeClubId} onChange={event => setActiveClubId(event.target.value)}>{managerClubs.map(club => <option key={club.clubId} value={club.clubId}>{club.clubName}</option>)}</select></label><label>Challenge<select value={targetClubId} onChange={event => setTargetClubId(event.target.value)}><option value="">Choose a Club</option>{targets.map(club => <option key={club.id} value={club.id}>{club.name}</option>)}</select></label><button disabled={!targetClubId || challenge.isPending} onClick={() => challenge.mutate({ challengerClubId: activeClubId, challengedClubId: targetClubId, scheduledAt: null })}><Handshake size={15} />Propose</button></div>{notice ? <p className="challenge-notice" role="status">{notice}</p> : null}<div className="challenge-list">{challenges.data?.length ? challenges.data.map(item => { const incoming = item.challengedClubId === activeClubId; const opponent = names.get(incoming ? item.challengerClubId : item.challengedClubId) ?? "Club"; return <div key={item.id} className="challenge-row"><span>{incoming ? "Incoming" : "Sent"}</span><div className="challenge-context"><b>{opponent}</b><small>{item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : "Schedule to be agreed"}</small></div><b>{item.status}</b>{incoming && item.status === "proposed" ? <div><button disabled={respond.isPending} onClick={() => respond.mutate({ challengeId: item.id, decision: "accepted" })}>Accept</button><button className="quiet-button" disabled={respond.isPending} onClick={() => respond.mutate({ challengeId: item.id, decision: "declined" })}>Decline</button></div> : null}</div>; }) : <p className="challenge-empty">No challenges have been proposed for this Club yet.</p>}</div></aside>;
}
