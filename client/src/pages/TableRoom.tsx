import { FormEvent, useState } from "react";
import { Link, useRoute } from "wouter";
import { ChevronLeft, MessageCircleMore, Send, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { roomCopy } from "@/lib/roomLocale";

const order = ["north", "east", "south", "west"] as const;

export default function TableRoom() {
  const [, params] = useRoute("/table/:tableId");
  const tableId = params?.tableId ?? "";
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = roomCopy[locale];
  const room = trpc.tables.room.useQuery({ tableId }, { enabled: isAuthenticated && Boolean(tableId), refetchInterval: 4000 });
  const messages = trpc.chat.list.useQuery({ channel: "table", channelId: tableId }, { enabled: isAuthenticated && Boolean(tableId), refetchInterval: 4000 });
  const sendMessage = trpc.chat.send.useMutation({ onSuccess: () => messages.refetch() });
  const [body, setBody] = useState("");
  const send = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (body.trim()) sendMessage.mutate({ channel: "table", channelId: tableId, body }); setBody(""); };
  if (!isAuthenticated) return <main className="room-page room-gate"><p>{copy.roomGate}</p><button onClick={startLogin}>{copy.signIn}</button></main>;
  if (room.isLoading) return <main className="room-page room-loading">{copy.preparing}</main>;
  if (!room.data) return <main className="room-page room-loading">{copy.unavailable}</main>;
  const seatMap = new Map(room.data.seats.map(seat => [seat.position, seat]));
  const active = room.data.table.status === "in_progress";
  return <main className="room-page"><header className="profile-header"><Link href="/lobby" className="game-back"><ChevronLeft size={17} />{copy.backLobby}</Link><nav><Link href="/profile">{copy.profile}</Link></nav></header><section className="room-hero"><p className="eyebrow"><span />{copy.roomEyebrow}</p><h1>{active ? copy.roomActive : copy.roomWaiting}</h1><p>{active ? copy.roomActiveCopy : copy.roomWaitingCopy}</p></section><section className="room-grid"><div className="seat-board"><div className="room-status"><UsersRound size={18} /><span>{room.data.seats.length} / 4 {copy.seated}</span><b>{active ? copy.roomActive : copy.roomWaiting}</b></div><div className="room-seats">{order.map(position => { const seat = seatMap.get(position); return <article key={position} className={seat ? "room-seat taken" : "room-seat"}><span>{position.toUpperCase()}</span><b>{seat?.displayName ?? copy.openSeat}</b><small>{seat ? `${copy.team} ${seat.team.toUpperCase()} · ${copy.seated}` : copy.waitingPlayer}</small></article>; })}</div></div><aside className="room-chat"><div><p className="eyebrow"><span />{copy.tableChat}</p><h2>{copy.atTable}</h2></div><div className="chat-thread">{messages.data?.length ? [...messages.data].reverse().map(message => <div className="chat-message" key={message.id}><span>{copy.player} #{message.authorUserId}</span><p>{message.body}</p></div>) : <p className="room-chat-empty">{copy.messagesEmpty}</p>}</div><form className="chat-compose" onSubmit={send}><input value={body} maxLength={800} onChange={event => setBody(event.target.value)} placeholder={copy.writeTable} /><button aria-label={copy.send} disabled={sendMessage.isPending}><Send size={17} /></button></form></aside></section></main>;
}
