import { Eye, ChevronLeft } from "lucide-react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { cardDisplay } from "@shared/game/classicPairsEngine";
import "./Spectate.css";

const copy = {
  it: { eyebrow: "Tavolo pubblico in diretta", title: "Osserva la mano", loading: "Caricamento del tavolo pubblico…", unavailable: "Questo tavolo non è disponibile per gli spettatori.", turn: "Turno", deck: "Tallone", discard: "Scarti", melds: "Combinazioni", hands: "Carte in mano", back: "Torna alla lobby", teamA: "Squadra A", teamB: "Squadra B" },
  en: { eyebrow: "Live public table", title: "Watch the hand", loading: "Loading public table…", unavailable: "This table is not available to spectators.", turn: "Turn", deck: "Deck", discard: "Discards", melds: "Melds", hands: "Cards in hand", back: "Back to lobby", teamA: "Team A", teamB: "Team B" },
  es: { eyebrow: "Mesa pública en directo", title: "Observa la mano", loading: "Cargando mesa pública…", unavailable: "Esta mesa no está disponible para espectadores.", turn: "Turno", deck: "Mazo", discard: "Descartes", melds: "Combinaciones", hands: "Cartas en mano", back: "Volver a la sala", teamA: "Equipo A", teamB: "Equipo B" },
  pt: { eyebrow: "Mesa pública ao vivo", title: "Observe a mão", loading: "Carregando mesa pública…", unavailable: "Esta mesa não está disponível para espectadores.", turn: "Vez", deck: "Monte", discard: "Descartes", melds: "Combinações", hands: "Cartas na mão", back: "Voltar ao lobby", teamA: "Equipe A", teamB: "Equipe B" },
} as const;

export default function Spectate() {
  const [, params] = useRoute("/watch/:tableId");
  const tableId = params?.tableId ?? "";
  const { locale } = useLocale();
  const text = copy[locale];
  const spectator = trpc.tables.spectate.useQuery({ tableId }, { enabled: Boolean(tableId), refetchInterval: 4000 });
  if (spectator.isLoading) return <main className="spectate-page spectate-empty">{text.loading}</main>;
  if (!spectator.data) return <main className="spectate-page spectate-empty">{text.unavailable}</main>;
  const { multiplayer, seats } = spectator.data;
  return <main className="spectate-page"><header><Link href="/lobby"><ChevronLeft size={17} />{text.back}</Link><span><Eye size={15} />{text.eyebrow}</span></header><section className="spectate-hero"><p>{text.eyebrow}</p><h1>{text.title}</h1><small>{text.turn}: {multiplayer.activePosition.toUpperCase()} · v{multiplayer.stateVersion}</small></section><section className="spectate-layout"><div className="spectate-board"><div className="spectate-seats">{seats.map(seat => <article key={seat.position}><span>{seat.position.toUpperCase()}</span><b>{seat.displayName}</b><small>{seat.team === "a" ? text.teamA : text.teamB} · {multiplayer.handCounts[seat.position]}</small></article>)}</div><div className="spectate-piles"><div><small>{text.deck}</small><b>{multiplayer.drawPileCount}</b></div><div><small>{text.discard}</small><span>{multiplayer.discardPile.slice(-1).map(card => { const display = cardDisplay(card); return <b key={card.id} className={display.red ? "red" : ""}>{display.label}{display.suit}</b>; })}</span></div></div></div><aside><p>{text.melds}</p>{(["a", "b"] as const).map(team => <section key={team}><h2>{team === "a" ? text.teamA : text.teamB}</h2>{multiplayer.melds[team].length ? multiplayer.melds[team].map(meld => <div className="spectate-meld" key={meld.id}>{meld.cards.map(card => { const display = cardDisplay(card); return <span className={display.red ? "red" : ""} key={card.id}>{display.label}{display.suit}</span>; })}<small>{meld.purity}</small></div>) : <small>—</small>}</section>)}</aside></section></main>;
}
