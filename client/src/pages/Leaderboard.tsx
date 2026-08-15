import { Link } from "wouter";
import { ChevronLeft, Crown, Medal, Trophy } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";

export default function Leaderboard() {
  const { copy, locale } = useLocale();
  const l = copy.leaderboard;
  const leaderboard = trpc.leaderboard.list.useQuery({ limit: 25 });
  return <main className="leaderboard-page"><header className="profile-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><nav><Link href="/play">{copy.nav.play}</Link><Link href="/profile">{copy.nav.profile}</Link></nav></header><section className="leaderboard-intro"><p className="eyebrow"><span />{l.eyebrow}</p><h1>{l.titleA}<br /><em>{l.titleB}</em></h1><p>{l.copy}</p></section><section className="leaderboard-list"><div className="leaderboard-head"><span>{l.rank}</span><span>{l.player}</span><span>{l.level}</span><span>{l.wins}</span><span>{l.points}</span></div>{leaderboard.isLoading ? <p className="leaderboard-empty">{l.loading}</p> : leaderboard.data?.length ? leaderboard.data.map((player, index) => <div className="leaderboard-row" key={player.userId}><span className="rank-medal">{index === 0 ? <Crown size={17} /> : index === 1 || index === 2 ? <Medal size={16} /> : String(index + 1).padStart(2, "0")}</span><span className="leader-player"><i>{player.nickname.slice(0, 1).toUpperCase()}</i>{player.nickname}</span><span>{player.level}</span><span>{player.wins}</span><b>{player.totalPoints.toLocaleString(locale)}</b></div>) : <div className="leaderboard-empty"><Trophy size={28} /><h2>{l.emptyTitle}</h2><p>{l.emptyCopy}</p><Link href="/play">{l.practice}</Link></div>}</section></main>;
}
