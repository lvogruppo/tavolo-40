import { Crown, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { clubCopy } from "@/lib/clubLocale";

export function ClubRoster() {
  const { user, isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = clubCopy[locale];
  const memberships = trpc.clubs.mine.useQuery(undefined, { enabled: isAuthenticated });
  const [clubId, setClubId] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { if (!clubId && memberships.data?.[0]) setClubId(memberships.data[0].clubId); }, [clubId, memberships.data]);
  const active = memberships.data?.find(club => club.clubId === clubId);
  const members = trpc.clubs.members.useQuery({ clubId: clubId || "unavailable-club" }, { enabled: Boolean(clubId), refetchInterval: 5000 });
  const updateRole = trpc.clubs.updateMemberRole.useMutation({ onSuccess: () => { setNotice(copy.roleUpdated); members.refetch(); }, onError: () => setNotice(copy.actionFailed) });
  const transfer = trpc.clubs.transferOwnership.useMutation({ onSuccess: () => { setNotice(copy.ownershipTransferred); memberships.refetch(); members.refetch(); }, onError: () => setNotice(copy.actionFailed) });
  if (!isAuthenticated || !memberships.data?.length) return null;
  return <aside className="club-challenges club-roster"><div className="challenge-title"><div><p className="eyebrow"><span />{copy.leaderboard}</p><h3>{copy.rosterTitle}</h3></div><UsersRound size={20} /></div><label className="club-chat-select">{copy.club}<select value={clubId} onChange={event => setClubId(event.target.value)}>{memberships.data.map(club => <option value={club.clubId} key={club.clubId}>{club.clubName}</option>)}</select></label><div className="challenge-list">{members.data?.map((member, index) => { const roleLabel = member.role === "owner" ? copy.owner : member.role === "officer" ? copy.officer : copy.member; return <div className="challenge-row" key={member.userId}><span>#{index + 1}</span><div className="challenge-context"><b>{member.name || `${copy.player} #${member.userId}`}</b><small>{member.contributionPoints.toLocaleString()} {copy.points} · {roleLabel}</small></div>{active?.role === "owner" && member.userId !== user?.id && member.role !== "owner" ? <div className="roster-actions"><select value={member.role} onChange={event => updateRole.mutate({ clubId, memberUserId: member.userId, role: event.target.value as "officer" | "member" })}><option value="member">{copy.member}</option><option value="officer">{copy.officer}</option></select><button title={copy.transferOwnership} disabled={transfer.isPending} onClick={() => transfer.mutate({ clubId, newOwnerUserId: member.userId })}><Crown size={13} /></button></div> : null}</div>; })}</div>{notice ? <p className="challenge-notice" role="status">{notice}</p> : null}</aside>;
}
