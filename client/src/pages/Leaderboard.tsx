import { Link } from "wouter";
import { ChevronLeft, Crown, Medal, Trophy } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function Leaderboard() {
  const leaderboard = trpc.leaderboard.list.useQuery({ limit: 25 });
  return <main className="leaderboard-page"><header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><nav><Link href="/play">Play</Link><Link href="/profile">Profile</Link></nav></header><section className="leaderboard-intro"><p className="eyebrow"><span />THE GLOBAL TABLE</p><h1>Play well.<br /><em>Leave a mark.</em></h1><p>The ranking is calculated from verified completed games. There are no placeholder scores: the table begins to speak when players do.</p></section><section className="leaderboard-list"><div className="leaderboard-head"><span>RANK</span><span>PLAYER</span><span>LEVEL</span><span>WINS</span><span>POINTS</span></div>{leaderboard.isLoading ? <p className="leaderboard-empty">Reading the table…</p> : leaderboard.data?.length ? leaderboard.data.map((player, index) => <div className="leaderboard-row" key={player.userId}><span className="rank-medal">{index === 0 ? <Crown size={17} /> : index === 1 || index === 2 ? <Medal size={16} /> : String(index + 1).padStart(2, "0")}</span><span className="leader-player"><i>{player.nickname.slice(0, 1).toUpperCase()}</i>{player.nickname}</span><span>{player.level}</span><span>{player.wins}</span><b>{player.totalPoints.toLocaleString()}</b></div>) : <div className="leaderboard-empty"><Trophy size={28} /><h2>The ranking is waiting for its first completed game.</h2><p>Once registered players finish a verified game, their progress appears here.</p><Link href="/play">Open a practice table</Link></div>}</section></main>;
}

