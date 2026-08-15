import { FormEvent, useEffect, useState } from "react";
import { MessageCircleMore, Send } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

export function ClubChat() {
  const { isAuthenticated } = useAuth();
  const memberships = trpc.clubs.mine.useQuery(undefined, { enabled: isAuthenticated });
  const [clubId, setClubId] = useState("");
  const [body, setBody] = useState("");
  useEffect(() => { if (!clubId && memberships.data?.[0]) setClubId(memberships.data[0].clubId); }, [clubId, memberships.data]);
  const messages = trpc.chat.list.useQuery({ channel: "club", channelId: clubId || "unavailable-club" }, { enabled: Boolean(clubId), refetchInterval: 5000 });
  const sendMessage = trpc.chat.send.useMutation({ onSuccess: () => { messages.refetch(); setBody(""); } });
  const send = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (clubId && body.trim()) sendMessage.mutate({ channel: "club", channelId: clubId, body }); };
  if (!isAuthenticated) return <aside className="club-challenges club-challenges-gate"><MessageCircleMore size={20} /><div><b>Club chat</b><p>Sign in and join a Club to use its private conversation.</p></div><button onClick={startLogin}>Sign in</button></aside>;
  if (memberships.isLoading) return <aside className="club-challenges"><p>Loading Club chat…</p></aside>;
  if (!memberships.data?.length) return <aside className="club-challenges club-challenges-gate"><MessageCircleMore size={20} /><div><b>Club chat</b><p>Join a Club to unlock its private table talk.</p></div></aside>;
  return <aside className="club-challenges club-chat"><div className="challenge-title"><div><p className="eyebrow"><span />CLUB CHAT</p><h3>Keep your Club close.</h3></div><MessageCircleMore size={20} /></div><label className="club-chat-select">Club<select value={clubId} onChange={event => setClubId(event.target.value)}>{memberships.data.map(club => <option key={club.clubId} value={club.clubId}>{club.clubName}</option>)}</select></label><div className="chat-thread">{messages.data?.length ? [...messages.data].reverse().map(message => <div className="chat-message" key={message.id}><span>Player #{message.authorUserId}</span><p>{message.body}</p></div>) : <p className="challenge-empty">Start the conversation with your Club.</p>}</div><form className="chat-compose" onSubmit={send}><input value={body} onChange={event => setBody(event.target.value)} maxLength={800} placeholder="Write to your Club" /><button aria-label="Send Club message" disabled={sendMessage.isPending}><Send size={17} /></button></form></aside>;
}
