import { FormEvent, useEffect, useState } from "react";
import { MessageCircleMore, Send } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { clubCopy } from "@/lib/clubLocale";

export function ClubChat() {
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = clubCopy[locale];
  const memberships = trpc.clubs.mine.useQuery(undefined, { enabled: isAuthenticated });
  const [clubId, setClubId] = useState("");
  const [body, setBody] = useState("");
  useEffect(() => { if (!clubId && memberships.data?.[0]) setClubId(memberships.data[0].clubId); }, [clubId, memberships.data]);
  const messages = trpc.chat.list.useQuery({ channel: "club", channelId: clubId || "unavailable-club" }, { enabled: Boolean(clubId), refetchInterval: 5000 });
  const sendMessage = trpc.chat.send.useMutation({ onSuccess: () => { messages.refetch(); setBody(""); } });
  const send = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (clubId && body.trim()) sendMessage.mutate({ channel: "club", channelId: clubId, body }); };
  if (!isAuthenticated) return <aside className="club-challenges club-challenges-gate"><MessageCircleMore size={20} /><div><b>{copy.chat}</b><p>{copy.signInCopy}</p></div><button onClick={startLogin}>{copy.signIn}</button></aside>;
  if (memberships.isLoading) return <aside className="club-challenges"><p>{copy.loading}</p></aside>;
  if (!memberships.data?.length) return <aside className="club-challenges club-challenges-gate"><MessageCircleMore size={20} /><div><b>{copy.chat}</b><p>{copy.joinCopy}</p></div></aside>;
  return <aside className="club-challenges club-chat"><div className="challenge-title"><div><p className="eyebrow"><span />{copy.chat.toUpperCase()}</p><h3>{copy.chatTitle}</h3></div><MessageCircleMore size={20} /></div><label className="club-chat-select">{copy.club}<select value={clubId} onChange={event => setClubId(event.target.value)}>{memberships.data.map(club => <option key={club.clubId} value={club.clubId}>{club.clubName}</option>)}</select></label><div className="chat-thread">{messages.data?.length ? [...messages.data].reverse().map(message => <div className="chat-message" key={message.id}><span>Player #{message.authorUserId}</span><p>{message.body}</p></div>) : <p className="challenge-empty">{copy.emptyChat}</p>}</div><form className="chat-compose" onSubmit={send}><input value={body} onChange={event => setBody(event.target.value)} maxLength={800} placeholder={copy.write} /><button aria-label="Send Club message" disabled={sendMessage.isPending}><Send size={17} /></button></form></aside>;
}
