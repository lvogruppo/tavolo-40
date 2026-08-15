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

type Tab = "clubs" | "tournaments" | "chat";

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

  return <main className="community-page"><header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><nav><Link href="/lobby">Lobby</Link><Link href="/profile">Profile</Link></nav></header><section className="community-hero"><p className="eyebrow"><span />THE COMMON TABLE</p><h1>More than<br /><em>a hand of cards.</em></h1><p>Build the circles, events, and conversations that make a good table feel like home.</p></section><nav className="community-tabs" aria-label="Community areas"><button className={tab === "clubs" ? "active" : ""} onClick={() => setTab("clubs")}><UsersRound size={16} />Clubs</button><button className={tab === "tournaments" ? "active" : ""} onClick={() => setTab("tournaments")}><Trophy size={16} />Tournaments</button><button className={tab === "chat" ? "active" : ""} onClick={() => setTab("chat")}><MessageCircleMore size={16} />Lobby chat</button></nav><section className="community-content">{tab === "clubs" && <div className="community-panel"><div className="community-panel-head"><div><p className="eyebrow"><span />CLUB DIRECTORY</p><h2>Find your partnership.</h2></div><CommunityGateButton onClick={() => setShowClubForm(value => !value)}><Plus size={16} />Create a Club</CommunityGateButton></div>{showClubForm && <form className="community-form" onSubmit={makeClub}><input required minLength={3} maxLength={48} value={clubName} onChange={event => setClubName(event.target.value)} placeholder="Club name" /><textarea maxLength={500} value={clubDescription} onChange={event => setClubDescription(event.target.value)} placeholder="What brings your Club together?" /><button disabled={createClub.isPending}>Save Club</button></form>}{clubs.data?.length ? <div className="club-grid">{clubs.data.map(club => <article key={club.id}><div className="club-crest">{club.name.slice(0, 1).toUpperCase()}</div><div><span>CLUB</span><h3>{club.name}</h3><p>{club.description || "No club description has been added yet."}</p></div><div className="club-footer"><b>{club.totalPoints.toLocaleString()} pts</b><CommunityGateButton onClick={() => joinClub.mutate({ clubId: club.id })}>Join</CommunityGateButton></div></article>)}</div> : <div className="community-empty"><Shield size={28} /><h2>Start the first Club.</h2><p>Club names, descriptions, members, and points will appear here once created by real players.</p></div>}<MyClubs /><ClubRoster /><ClubChallenges /><ClubChat /></div>}{tab === "tournaments" && <div className="community-panel"><div className="community-panel-head"><div><p className="eyebrow"><span />EVENT CALENDAR</p><h2>Play for the next round.</h2></div><CommunityGateButton onClick={() => setShowTournamentForm(value => !value)}><Plus size={16} />Create tournament</CommunityGateButton></div>{showTournamentForm && <form className="community-form compact-form" onSubmit={makeTournament}><input required minLength={3} maxLength={80} value={tournamentName} onChange={event => setTournamentName(event.target.value)} placeholder="Tournament name" /><label>Maximum teams <select value={teamSize} onChange={event => setTeamSize(Number(event.target.value))}>{[4, 8, 16, 32].map(size => <option key={size} value={size}>{size}</option>)}</select></label><button disabled={createTournament.isPending}>Open registration</button></form>}{tournaments.data?.length ? <div className="tournament-list">{tournaments.data.map(tournament => <article key={tournament.id}><span className="tournament-date"><CalendarDays size={18} />{new Date(tournament.startsAt).toLocaleDateString()}</span><div><span>CLASSIC PAIRS · SINGLE ELIMINATION</span><h3>{tournament.name}</h3><p>{tournament.description || "Registration is open for this tournament."}</p><TournamentActions tournament={tournament} /></div><div><b>{tournament.maxTeams} teams</b><small>{tournament.status.replace("_", " ")}</small></div></article>)}</div> : <div className="community-empty"><Trophy size={28} /><h2>The bracket is waiting.</h2><p>Create an event to open registration and generate the first real tournament schedule.</p></div>}</div>}{tab === "chat" && <div className="community-panel chat-panel"><div className="community-panel-head"><div><p className="eyebrow"><span />GLOBAL LOBBY</p><h2>Table talk.</h2></div><span className="refresh-label"><i />Updates every few seconds</span></div><div className="chat-thread">{lobbyChat.data?.length ? [...lobbyChat.data].reverse().map(message => <div className="chat-message" key={message.id}><span>Player #{message.authorUserId}</span><p>{message.body}</p></div>) : <div className="community-empty chat-empty"><MessageCircleMore size={28} /><h2>No messages yet.</h2><p>The lobby conversation begins when a player chooses to say hello.</p></div>}</div><form className="chat-compose" onSubmit={send}><input value={chatBody} onChange={event => setChatBody(event.target.value)} maxLength={800} placeholder={isAuthenticated ? "Write a lobby message" : "Sign in to join the conversation"} /><button aria-label="Send message" disabled={sendMessage.isPending}><Send size={17} /></button></form></div>}</section></main>;
}
