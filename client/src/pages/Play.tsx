import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Bot, ChevronLeft, CircleHelp, Layers3, RotateCcw, SendHorizonal, Sparkles } from "lucide-react";
import type { Card, ClassicPairsState } from "@shared/game/contracts";
import { attachToMeld, cardDisplay, cardPoints, closeHand, createDemoState, discardCard, drawCard, openMeld, scoreTeam, takeDiscardPile, takePozzetto } from "@/game/classicPairs";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const positionNames = { north: "You", east: "Elena", south: "Rui", west: "Sofia" } as const;

function FaceCard({ card, selected, onClick, small = false }: { card: Card; selected?: boolean; onClick?: () => void; small?: boolean }) {
  const shown = cardDisplay(card);
  return <button type="button" onClick={onClick} className={`game-card ${shown.red ? "game-card-red" : ""} ${selected ? "game-card-selected" : ""} ${small ? "game-card-small" : ""}`} disabled={!onClick} aria-pressed={selected}><b>{shown.label}</b><span>{shown.suit}</span></button>;
}

function MeldStrip({ cards, title }: { cards: Card[]; title: string }) {
  return <div className="meld-strip"><span>{title}</span><div>{cards.map(card => <FaceCard key={card.id} card={card} small />)}</div></div>;
}

function botTurn(state: ClassicPairsState) {
  const afterDraw = drawCard(state);
  const hand = [...afterDraw.hands[afterDraw.activePosition]].sort((a, b) => cardPoints(a) - cardPoints(b));
  return discardCard(afterDraw, hand[0].id);
}

export default function Play() {
  const { copy } = useLocale();
  const { isAuthenticated } = useAuth();
  const recordResult = trpc.practice.record.useMutation();
  const [state, setState] = useState<ClassicPairsState>(() => createDemoState());
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("Welcome to the practice table. Draw a card to begin.");
  const [turnHistory, setTurnHistory] = useState<string[]>(["Practice table opened · your turn"]);
  const activeIsPlayer = state.activePosition === "north";
  const playerHand = state.hands.north;
  const discard = state.discardPile[state.discardPile.length - 1];
  const discardView = cardDisplay(discard);

  useEffect(() => {
    if (activeIsPlayer || state.phase !== "draw") return;
    const timer = window.setTimeout(() => {
      try {
        setState(current => (current.activePosition === "north" || current.phase !== "draw" ? current : botTurn(current)));
        const name = positionNames[state.activePosition];
        setNotice(`${name} completed a turn.`);
        setTurnHistory(current => [`${name} drew and discarded`, ...current].slice(0, 5));
      } catch {
        setNotice("The practice round reached the end of its draw pile.");
      }
    }, 850);
    return () => window.clearTimeout(timer);
  }, [activeIsPlayer, state.activePosition, state.phase, state.turnNumber]);

  const teamMeldCards = useMemo(() => state.melds.a.flatMap(meld => meld.cards), [state.melds.a]);

  const toggleCard = (cardId: string) => {
    if (!activeIsPlayer || state.phase !== "play") return;
    setSelected(current => current.includes(cardId) ? current.filter(id => id !== cardId) : [...current, cardId]);
  };
  const draw = () => { try { setState(current => drawCard(current)); setNotice("Card drawn. Open a meld or choose one card to discard."); setTurnHistory(current => ["You drew from the stock", ...current].slice(0, 5)); } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to draw."); } };
  const takeDiscard = () => { try { setState(current => takeDiscardPile(current)); setNotice("You took the whole discard pile."); setTurnHistory(current => ["You took the discard pile", ...current].slice(0, 5)); } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to take the pile."); } };
  const openSelectedMeld = () => { try { setState(current => openMeld(current, selected)); setTurnHistory(current => [`You opened a ${selected.length}-card meld`, ...current].slice(0, 5)); setSelected([]); setNotice("Valid meld opened for your partnership."); } catch (error) { setNotice(error instanceof Error ? error.message : "That meld is not valid."); } };
  const attachSelected = () => { const target = state.melds.a[0]; if (!target) { setNotice("Open a first meld before attaching cards."); return; } try { setState(current => attachToMeld(current, target.id, selected)); setTurnHistory(current => [`You attached ${selected.length} card${selected.length === 1 ? "" : "s"} to a meld`, ...current].slice(0, 5)); setSelected([]); setNotice("Cards attached to your partnership’s meld."); } catch (error) { setNotice(error instanceof Error ? error.message : "Those cards cannot be attached."); } };
  const takeReserve = () => { try { setState(current => takePozzetto(current)); setTurnHistory(current => ["Your partnership took the reserve", ...current].slice(0, 5)); setNotice("Reserve taken. Continue your play with the new hand."); } catch (error) { setNotice(error instanceof Error ? error.message : "The reserve cannot be taken yet."); } };
  const closeSelected = () => { if (selected.length !== 1) { setNotice("Select your final non-wild discard to close."); return; } try { const playerScore = scoreTeam({ melds: state.melds.a, remainingCards: [], hasTakenPozzetto: state.takenPozzetto.a, closed: true }).total; const opponentScore = scoreTeam({ melds: state.melds.b, remainingCards: [...state.hands.east, ...state.hands.west], hasTakenPozzetto: state.takenPozzetto.b, closed: false }).total; setState(current => closeHand(current, selected[0])); setSelected([]); setTurnHistory(current => ["You closed the hand", ...current].slice(0, 5)); setNotice(`Hand closed · ${playerScore} to ${opponentScore}.`); if (isAuthenticated) recordResult.mutate({ playerScore, opponentScore }); } catch (error) { setNotice(error instanceof Error ? error.message : "Closing is not available."); } };
  const discardSelected = () => { if (selected.length !== 1) { setNotice("Select exactly one card to discard."); return; } try { const discarded = playerHand.find(card => card.id === selected[0]); setState(current => discardCard(current, selected[0])); setTurnHistory(current => [`You discarded ${discarded ? cardDisplay(discarded).label + cardDisplay(discarded).suit : "a card"}`, ...current].slice(0, 5)); setSelected([]); setNotice("Card discarded. Your partners are thinking."); } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to discard."); } };
  const reset = () => { setState(createDemoState()); setSelected([]); setTurnHistory(["Practice table restarted · your turn"]); setNotice("A fresh Classic Pairs practice table is ready."); };

  return <main className="game-shell">
    <header className="game-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><div className="game-mode"><Sparkles size={15} />Classic Pairs · Practice with AI</div><div className="game-actions"><Link href="/rules"><CircleHelp size={17} /> Rules</Link><button type="button" onClick={reset}><RotateCcw size={17} /> Reset</button></div></header>
    <section className="game-layout">
      <aside className="game-side-panel"><div className="practice-label"><Bot size={18} />PRACTICE TABLE</div><h1>Play the hand<br /><em>in front of you.</em></h1><p>The local game engine checks every meld before it reaches the table. This practice table is available whenever you want to refine your game.</p><div className="game-info-card"><span>VARIANT</span><b>Classic Pairs</b><span>ROUND</span><b>01 · Free practice</b><span>TURN</span><b>{state.turnNumber} · {positionNames[state.activePosition]}</b></div><div className="rule-tip"><Layers3 size={17} /><p><b>Tip</b><br />A clean burraco contains seven cards without a wild card.</p></div></aside>
      <div className="table-stage">
        <div className="table-rim"><div className="table-felt">
          <div className="table-topline"><span>TEAM A · YOUR PARTNERSHIP</span><span className="state-badge"><i />{state.phase.toUpperCase()}</span></div>
          <div className="seat seat-east"><span className="seat-avatar coral">E</span><b>Elena</b><small>● ● ● ● ● ● ●</small></div>
          <div className="seat seat-west"><span className="seat-avatar">S</span><b>Sofia</b><small>● ● ● ● ● ● ●</small></div>
          <div className="seat seat-south"><span className="seat-avatar gold">R</span><b>Rui</b><small>● ● ● ● ● ● ●</small></div>
          <div className="team-melds"><MeldStrip title="Your team melds" cards={teamMeldCards} /><MeldStrip title="Opponents" cards={state.melds.b.flatMap(meld => meld.cards)} /></div>
          <div className="table-piles"><div className="pile-wrap"><button type="button" className="deck-card" onClick={activeIsPlayer && state.phase === "draw" ? draw : undefined} aria-label="Draw from deck"><i /><i /><i /></button><span>Draw · {state.drawPile.length}</span></div><div className="pile-wrap"><button type="button" className="discard-card" onClick={activeIsPlayer && state.phase === "draw" ? takeDiscard : undefined} aria-label="Take discard pile"><span className={`game-card ${discardView.red ? "game-card-red" : ""}`}><b>{discardView.label}</b><span>{discardView.suit}</span></span></button><span>Discard · {state.discardPile.length}</span></div><div className="pile-wrap reserve-pile"><div className="deck-card reserve"><i /><i /></div><span>Reserve</span></div></div>
          <div className="table-notice" role="status"><span>{activeIsPlayer ? "YOUR MOVE" : `${positionNames[state.activePosition].toUpperCase()} IS PLAYING`}</span><p>{notice}</p></div><div className="turn-history" aria-live="polite"><b>Latest moves</b>{turnHistory.slice(0, 3).map((entry, index) => <span key={`${entry}-${index}`}>{entry}</span>)}</div>
          <div className="hand-dock"><div className="hand-controls"><button type="button" onClick={openSelectedMeld} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 3}>Open meld</button><button type="button" onClick={attachSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 1}>Attach</button><button type="button" onClick={takeReserve} disabled={!activeIsPlayer || state.phase !== "play" || playerHand.length > 0}>Reserve</button><button type="button" onClick={closeSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>Close</button><button type="button" onClick={discardSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>Discard</button></div><div className="practice-hand">{playerHand.map(card => <FaceCard key={card.id} card={card} selected={selected.includes(card.id)} onClick={() => toggleCard(card.id)} />)}</div></div>
        </div></div>
      </div>
    </section>
    <div className="game-mobile-actions"><button type="button" onClick={draw} disabled={!activeIsPlayer || state.phase !== "draw"}>Draw card</button><button type="button" onClick={takeDiscard} disabled={!activeIsPlayer || state.phase !== "draw"}>Take discard</button><button type="button" onClick={openSelectedMeld} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 3}>Open meld</button><button type="button" onClick={attachSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 1}>Attach cards</button><button type="button" onClick={takeReserve} disabled={!activeIsPlayer || state.phase !== "play" || playerHand.length > 0}>Take reserve</button><button type="button" onClick={closeSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>Close hand</button><button type="button" onClick={discardSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>Discard <SendHorizonal size={15} /></button></div>
  </main>;
}
