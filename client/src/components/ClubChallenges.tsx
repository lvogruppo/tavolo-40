import { useEffect, useMemo, useState } from "react";
import { Flag, Handshake, ShieldCheck } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { communityCopy } from "@/lib/communityLocale";
import { challengeCopy } from "@/lib/challengeLocale";

export function ClubChallenges() {
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = communityCopy[locale];
  const statusCopy = challengeCopy[locale];
  const loading = copy.loading ?? { it: "Caricamento…", en: "Loading…", es: "Cargando…", pt: "Carregando…" }[locale];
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
    onSuccess: () => { setNotice(statusCopy.proposedNotice); setTargetClubId(""); challenges.refetch(); },
    onError: () => setNotice(statusCopy.actionFailed),
  });
  const respond = trpc.clubs.respondChallenge.useMutation({
    onSuccess: () => { setNotice(statusCopy.respondedNotice); challenges.refetch(); },
    onError: () => setNotice(statusCopy.actionFailed),
  });

  if (!isAuthenticated) return <aside className="club-challenges club-challenges-gate"><ShieldCheck size={20} /><div><b>{copy.challenges}</b><p>{copy.managerCopy}</p></div><button onClick={startLogin}>{copy.signIn}</button></aside>;
  if (memberships.isLoading) return <aside className="club-challenges"><p>{loading}</p></aside>;
  if (!managerClubs.length) return <aside className="club-challenges club-challenges-gate"><ShieldCheck size={20} /><div><b>{copy.managerTitle}</b><p>{copy.managerCopy}</p></div></aside>;

  const targets = (directory.data ?? []).filter(club => club.id !== activeClubId);
  const names = new Map((directory.data ?? []).map(club => [club.id, club.name]));
  return <aside className="club-challenges"><div className="challenge-title"><div><p className="eyebrow"><span />{copy.challenges}</p><h3>{copy.nextTable}</h3></div><Flag size={20} /></div><div className="challenge-controls"><label>{copy.yourClub}<select value={activeClubId} onChange={event => setActiveClubId(event.target.value)}>{managerClubs.map(club => <option key={club.clubId} value={club.clubId}>{club.clubName}</option>)}</select></label><label>{copy.challenge}<select value={targetClubId} onChange={event => setTargetClubId(event.target.value)}><option value="">{copy.chooseClub}</option>{targets.map(club => <option key={club.id} value={club.id}>{club.name}</option>)}</select></label><button disabled={!targetClubId || challenge.isPending} onClick={() => challenge.mutate({ challengerClubId: activeClubId, challengedClubId: targetClubId, scheduledAt: null })}><Handshake size={15} />{copy.propose}</button></div>{notice ? <p className="challenge-notice" role="status">{notice}</p> : null}<div className="challenge-list">{challenges.data?.length ? challenges.data.map(item => { const incoming = item.challengedClubId === activeClubId; const opponent = names.get(incoming ? item.challengerClubId : item.challengedClubId) ?? copy.challenge; const status = item.status === "accepted" ? statusCopy.accepted : item.status === "declined" ? statusCopy.declined : statusCopy.proposed; return <div key={item.id} className="challenge-row"><span>{incoming ? copy.incoming : copy.sent}</span><div className="challenge-context"><b>{opponent}</b><small>{item.scheduledAt ? new Date(item.scheduledAt).toLocaleString(locale) : copy.schedulePending}</small></div><b>{status}</b>{incoming && item.status === "proposed" ? <div><button disabled={respond.isPending} onClick={() => respond.mutate({ challengeId: item.id, decision: "accepted" })}>{copy.accept}</button><button className="quiet-button" disabled={respond.isPending} onClick={() => respond.mutate({ challengeId: item.id, decision: "declined" })}>{copy.decline}</button></div> : null}</div>; }) : <p className="challenge-empty">{copy.noChallenges}</p>}</div></aside>;
}
