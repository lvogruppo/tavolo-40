import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { CalendarDays, ChevronLeft, MessageCircleMore, Plus, Send, Shield, Trophy, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { ClubChallenges } from "@/components/ClubChallenges";
import { ClubChat } from "@/components/ClubChat";
import { MyClubs } from "@/components/MyClubs";
import { ClubRoster } from "@/components/ClubRoster";
import { TournamentActions } from "@/components/TournamentActions";
import { useLocale } from "@/contexts/LocaleContext";
import { communityCopy } from "@/lib/communityLocale";

type Tab = "clubs" | "tournaments" | "chat";
const dynamicCopy = {
  it: { points: "punti", format: "CLASSIC PAIRS · ELIMINAZIONE DIRETTA", teams: "squadre", player: "Giocatore", registration: "iscrizioni aperte", active: "in corso", completed: "concluso" },
  en: { points: "pts", format: "CLASSIC PAIRS · SINGLE ELIMINATION", teams: "teams", player: "Player", registration: "registration open", active: "in progress", completed: "completed" },
  es: { points: "puntos", format: "CLASSIC PAIRS · ELIMINACIÓN DIRECTA", teams: "equipos", player: "Jugador", registration: "inscripciones abiertas", active: "en curso", completed: "finalizado" },
  pt: { points: "pontos", format: "CLASSIC PAIRS · ELIMINAÇÃO DIRETA", teams: "equipes", player: "Jogador", registration: "inscrições abertas", active: "em andamento", completed: "concluído" },
} as const;

function CommunityGateButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  const { isAuthenticated } = useAuth();
  return <button onClick={isAuthenticated ? onClick : startLogin}>{children}</button>;
}

export default function Community() {
  const [tab, setTab] = useState<Tab>("clubs");
  const [showClubForm, setShowClubForm] = useState(false);
  const [showTournamentForm, setShowTournamentForm] = useState(false);
  const [clubName, setClubName] = useState("");
  const [clubDescription, setClubDescription] = useState("");
  const [tournamentName, setTournamentName] = useState("");
  const [teamSize, setTeamSize] = useState(8);
  const [chatBody, setChatBody] = useState("");
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = communityCopy[locale];
  const words = dynamicCopy[locale];
  const unavailableStatus = { it: "Stato non disponibile", en: "Status unavailable", es: "Estado no disponible", pt: "Estado indisponível" }[locale];
  const clubs = trpc.clubs.list.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();
  const lobbyChat = trpc.chat.list.useQuery({ channel: "lobby", channelId: "global" }, { enabled: isAuthenticated, refetchInterval: 5000 });
  const createClub = trpc.clubs.create.useMutation({ onSuccess: () => { clubs.refetch(); setClubName(""); setClubDescription(""); setShowClubForm(false); } });
  const joinClub = trpc.clubs.join.useMutation({ onSuccess: () => clubs.refetch() });
  const createTournament = trpc.tournaments.create.useMutation({ onSuccess: () => { tournaments.refetch(); setTournamentName(""); setShowTournamentForm(false); } });
  const sendMessage = trpc.chat.send.useMutation({ onSuccess: () => { lobbyChat.refetch(); setChatBody(""); } });
  const makeClub = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); createClub.mutate({ name: clubName, description: clubDescription || null }); };
  const makeTournament = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); const now = Date.now(); createTournament.mutate({ name: tournamentName, description: null, maxTeams: teamSize, registrationClosesAt: now + 86_400_000, startsAt: now + 172_800_000 }); };
  const send = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (chatBody.trim()) sendMessage.mutate({ channel: "lobby", channelId: "global", body: chatBody }); };
  const status = (value: string) => value === "registration" ? words.registration : value === "active" ? words.active : value === "completed" ? words.completed : unavailableStatus;

  return <main className="community-page">
    <header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />{copy.back}</Link><nav><Link href="/lobby">{copy.lobby}</Link><Link href="/profile">{copy.profile}</Link></nav></header>
    <section className="community-hero"><p className="eyebrow"><span />{copy.eyebrow}</p><h1>{copy.title.split("\n")[0]}<br /><em>{copy.title.split("\n")[1]}</em></h1><p>{copy.intro}</p></section>
    <nav className="community-tabs" aria-label={copy.eyebrow}><button className={tab === "clubs" ? "active" : ""} onClick={() => setTab("clubs")}><UsersRound size={16} />{copy.clubs}</button><button className={tab === "tournaments" ? "active" : ""} onClick={() => setTab("tournaments")}><Trophy size={16} />{copy.tournaments}</button><button className={tab === "chat" ? "active" : ""} onClick={() => setTab("chat")}><MessageCircleMore size={16} />{copy.chat}</button></nav>
    <section className="community-content">
      {tab === "clubs" && <div className="community-panel"><div className="community-panel-head"><div><p className="eyebrow"><span />{copy.directory}</p><h2>{copy.findPartnership}</h2></div><CommunityGateButton onClick={() => setShowClubForm(value => !value)}><Plus size={16} />{copy.createClub}</CommunityGateButton></div>{showClubForm && <form className="community-form" onSubmit={makeClub}><input required minLength={3} maxLength={48} value={clubName} onChange={event => setClubName(event.target.value)} placeholder={copy.clubName} /><textarea maxLength={500} value={clubDescription} onChange={event => setClubDescription(event.target.value)} placeholder={copy.clubDescription} /><button disabled={createClub.isPending}>{copy.saveClub}</button></form>}{clubs.data?.length ? <div className="club-grid">{clubs.data.map(club => <article key={club.id}><div className="club-crest">{club.name.slice(0, 1).toUpperCase()}</div><div><span>{copy.clubs}</span><h3>{club.name}</h3><p>{club.description || copy.noClubDescription}</p></div><div className="club-footer"><b>{club.totalPoints.toLocaleString(locale)} {words.points}</b><CommunityGateButton onClick={() => joinClub.mutate({ clubId: club.id })}>{copy.join}</CommunityGateButton></div></article>)}</div> : <div className="community-empty"><Shield size={28} /><h2>{copy.startClub}</h2><p>{copy.startClubCopy}</p></div>}<MyClubs /><ClubRoster /><ClubChallenges /><ClubChat /></div>}
      {tab === "tournaments" && <div className="community-panel"><div className="community-panel-head"><div><p className="eyebrow"><span />{copy.eventCalendar}</p><h2>{copy.nextRound}</h2></div><CommunityGateButton onClick={() => setShowTournamentForm(value => !value)}><Plus size={16} />{copy.createTournament}</CommunityGateButton></div>{showTournamentForm && <form className="community-form compact-form" onSubmit={makeTournament}><input required minLength={3} maxLength={80} value={tournamentName} onChange={event => setTournamentName(event.target.value)} placeholder={copy.tournamentName} /><label>{copy.maximumTeams} <select value={teamSize} onChange={event => setTeamSize(Number(event.target.value))}>{[4, 8, 16, 32].map(size => <option key={size} value={size}>{size}</option>)}</select></label><button disabled={createTournament.isPending}>{copy.openRegistration}</button></form>}{tournaments.data?.length ? <div className="tournament-list">{tournaments.data.map(tournament => <article key={tournament.id}><span className="tournament-date"><CalendarDays size={18} />{new Date(tournament.startsAt).toLocaleDateString(locale)}</span><div><span>{words.format}</span><h3>{tournament.name}</h3><p>{tournament.description || copy.registrationOpen}</p><TournamentActions tournament={tournament} /></div><div><b>{tournament.maxTeams} {words.teams}</b><small>{status(tournament.status)}</small></div></article>)}</div> : <div className="community-empty"><Trophy size={28} /><h2>{copy.bracketWaiting}</h2><p>{copy.bracketWaitingCopy}</p></div>}</div>}
      {tab === "chat" && <div className="community-panel chat-panel"><div className="community-panel-head"><div><p className="eyebrow"><span />{copy.lobbyEyebrow}</p><h2>{copy.tableTalk}</h2></div><span className="refresh-label"><i />{copy.updates}</span></div><div className="chat-thread">{lobbyChat.data?.length ? [...lobbyChat.data].reverse().map(message => <div className="chat-message" key={message.id}><span>{words.player} #{message.authorUserId}</span><p>{message.body}</p></div>) : <div className="community-empty chat-empty"><MessageCircleMore size={28} /><h2>{copy.noMessages}</h2><p>{copy.noMessagesCopy}</p></div>}</div><form className="chat-compose" onSubmit={send}><input value={chatBody} onChange={event => setChatBody(event.target.value)} maxLength={800} placeholder={isAuthenticated ? copy.messagePlaceholder : copy.signInMessage} /><button aria-label={copy.chat} disabled={sendMessage.isPending}><Send size={17} /></button></form></div>}
    </section>
  </main>;
}
