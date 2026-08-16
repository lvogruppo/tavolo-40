import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Bot, ChevronLeft, CircleHelp, Layers3, RotateCcw, SendHorizonal, Sparkles } from "lucide-react";
import type { Card, ClassicPairsState } from "@shared/game/contracts";
import { attachToMeld, cardDisplay, cardPoints, closeHand, createDemoState, discardCard, drawCard, openMeld, scoreTeam, sortHand, takeDiscardPile, takePozzetto, type HandSortMode } from "@/game/classicPairs";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { practiceCopy } from "@/lib/practiceLocale";

const positionNames = { north: "You", east: "Elena", south: "Rui", west: "Sofia" } as const;
const tableInteractionCopy = {
  it: { bySuit: "Per seme", byRank: "Per valore", chooseMeld: "Prima seleziona la scala della tua squadra a cui vuoi attaccare le carte.", targetSelected: "Scala selezionata: ora scegli le carte da attaccare.", selected: "selezionate", handHint: "Tocca le carte, poi scegli l’azione." },
  en: { bySuit: "By suit", byRank: "By rank", chooseMeld: "First select your partnership’s meld, then add cards to it.", targetSelected: "Meld selected: now choose cards to add.", selected: "selected", handHint: "Select cards, then choose an action." },
  es: { bySuit: "Por palo", byRank: "Por valor", chooseMeld: "Primero selecciona la jugada de tu pareja a la que quieres añadir cartas.", targetSelected: "Jugada seleccionada: ahora elige las cartas que añadir.", selected: "seleccionadas", handHint: "Selecciona cartas y luego elige una acción." },
  pt: { bySuit: "Por naipe", byRank: "Por valor", chooseMeld: "Primeiro selecione o jogo da sua dupla para adicionar cartas.", targetSelected: "Jogo selecionado: agora escolha as cartas para baixar.", selected: "selecionadas", handHint: "Selecione as cartas e depois escolha uma ação." },
} as const;

function FaceCard({ card, selected, onClick, small = false }: { card: Card; selected?: boolean; onClick?: () => void; small?: boolean }) {
  const shown = cardDisplay(card);
  const className = `game-card ${shown.red ? "game-card-red" : ""} ${selected ? "game-card-selected" : ""} ${small ? "game-card-small" : ""}`;
  const face = <><span className="game-card-index"><b>{shown.label}</b><i>{shown.suit}</i></span><strong aria-hidden="true">{shown.suit}</strong></>;
  if (!onClick) return <span className={className} aria-hidden="true">{face}</span>;
  return <button type="button" onClick={onClick} className={className} aria-pressed={selected}>{face}</button>;
}

function MeldStrip({ melds, title, selectedMeldId, onSelect }: { melds: ClassicPairsState["melds"]["a"]; title: string; selectedMeldId?: string | null; onSelect?: (meldId: string) => void }) {
  return <div className="meld-strip"><span>{title}</span><div className="meld-groups">{melds.length ? melds.map(meld => <button type="button" key={meld.id} onClick={() => onSelect?.(meld.id)} disabled={!onSelect} aria-pressed={selectedMeldId === meld.id} className={`meld-group ${selectedMeldId === meld.id ? "meld-group-selected" : ""}`}>{meld.cards.map(card => <FaceCard key={card.id} card={card} small />)}</button>) : <em>—</em>}</div></div>;
}

function botTurn(state: ClassicPairsState) {
  const afterDraw = drawCard(state);
  const hand = [...afterDraw.hands[afterDraw.activePosition]].sort((a, b) => cardPoints(a) - cardPoints(b));
  return discardCard(afterDraw, hand[0].id);
}

export default function Play() {
  const { copy, locale } = useLocale();
  const pc = practiceCopy[locale];
  const { isAuthenticated } = useAuth();
  const recordResult = trpc.practice.record.useMutation();
  const [state, setState] = useState<ClassicPairsState>(() => createDemoState());
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedMeldId, setSelectedMeldId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<HandSortMode>("suit");
  const [notice, setNotice] = useState(pc.welcome);
  const [turnHistory, setTurnHistory] = useState<string[]>([pc.welcome]);
  const activeIsPlayer = state.activePosition === "north";
  const playerHand = state.hands.north;
  const sortedPlayerHand = useMemo(() => sortHand(playerHand, sortMode), [playerHand, sortMode]);
  const discard = state.discardPile[state.discardPile.length - 1];
  const discardView = cardDisplay(discard);

  useEffect(() => {
    if (activeIsPlayer || state.phase !== "draw") return;
    const timer = window.setTimeout(() => {
      try {
        setState(current => (current.activePosition === "north" || current.phase !== "draw" ? current : botTurn(current)));
        const name = positionNames[state.activePosition];
        setNotice(`${name} ${pc.completed}`);
        setTurnHistory(current => [`${name} ${pc.completed}`, ...current].slice(0, 5));
      } catch {
        setNotice(pc.endPile);
      }
    }, 850);
    return () => window.clearTimeout(timer);
  }, [activeIsPlayer, state.activePosition, state.phase, state.turnNumber]);

  const toggleCard = (cardId: string) => {
    if (!activeIsPlayer || state.phase !== "play") return;
    setSelected(current => current.includes(cardId) ? current.filter(id => id !== cardId) : [...current, cardId]);
  };
  const draw = () => { try { setState(current => drawCard(current)); setNotice(pc.drawNotice); setTurnHistory(current => [pc.drawNotice, ...current].slice(0, 5)); } catch (error) { setNotice(error instanceof Error ? error.message : pc.unavailable); } };
  const takeDiscard = () => { try { setState(current => takeDiscardPile(current)); setNotice(pc.takeNotice); setTurnHistory(current => [pc.takeNotice, ...current].slice(0, 5)); } catch (error) { setNotice(error instanceof Error ? error.message : pc.unavailable); } };
  const openSelectedMeld = () => { try { const newMeldId = `m-${state.turnNumber}-${state.melds.a.length + 1}`; setState(current => openMeld(current, selected)); setSelectedMeldId(newMeldId); setTurnHistory(current => [pc.openedNotice, ...current].slice(0, 5)); setSelected([]); setNotice(pc.openedNotice); } catch { setNotice(pc.invalidMeld); } };
  const attachSelected = () => { const targetId = selectedMeldId ?? (state.melds.a.length === 1 ? state.melds.a[0].id : null); if (!targetId) { setNotice(tableInteractionCopy[locale].chooseMeld); return; } try { setState(current => attachToMeld(current, targetId, selected)); setTurnHistory(current => [pc.attachNotice, ...current].slice(0, 5)); setSelected([]); setNotice(pc.attachNotice); } catch { setNotice(pc.invalidAttach); } };
  const takeReserve = () => { try { setState(current => takePozzetto(current)); setTurnHistory(current => [pc.reserveNotice, ...current].slice(0, 5)); setNotice(pc.reserveNotice); } catch (error) { setNotice(error instanceof Error ? error.message : pc.invalidReserve); } };
  const closeSelected = () => { if (selected.length !== 1) { setNotice(pc.closeSelect); return; } try { const playerScore = scoreTeam({ melds: state.melds.a, remainingCards: [], hasTakenPozzetto: state.takenPozzetto.a, closed: true }).total; const opponentScore = scoreTeam({ melds: state.melds.b, remainingCards: [...state.hands.east, ...state.hands.west], hasTakenPozzetto: state.takenPozzetto.b, closed: false }).total; setState(current => closeHand(current, selected[0])); setSelected([]); setTurnHistory(current => [pc.closeNotice, ...current].slice(0, 5)); setNotice(`${pc.closeNotice} · ${playerScore} — ${opponentScore}.`); if (isAuthenticated) recordResult.mutate({ playerScore, opponentScore }); } catch (error) { setNotice(error instanceof Error ? error.message : pc.invalidClose); } };
  const discardSelected = () => { if (selected.length !== 1) { setNotice(pc.discardSelect); return; } try { setState(current => discardCard(current, selected[0])); setTurnHistory(current => [pc.discardNotice, ...current].slice(0, 5)); setSelected([]); setNotice(pc.discardNotice); } catch (error) { setNotice(error instanceof Error ? error.message : pc.invalidDiscard); } };
  const reset = () => { setState(createDemoState()); setSelected([]); setSelectedMeldId(null); setTurnHistory([pc.resetNotice]); setNotice(pc.resetNotice); };

  return <main className="game-shell">
    <header className="game-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><div className="game-mode"><Sparkles size={15} />Classic Pairs · {pc.practiceWithAi}</div><div className="game-actions"><Link href="/rules"><CircleHelp size={17} /> {copy.nav.rules}</Link><button type="button" onClick={reset}><RotateCcw size={17} /> {pc.reset}</button></div></header>
    <section className="game-layout">
      <aside className="game-side-panel"><div className="practice-label"><Bot size={18} />{pc.label}</div><h1>{pc.titleA}<br /><em>{pc.titleB}</em></h1><p>{pc.intro}</p><div className="game-info-card"><span>{pc.variant}</span><b>Classic Pairs</b><span>{pc.round}</span><b>{pc.freePractice}</b><span>{pc.turn}</span><b>{state.turnNumber} · {positionNames[state.activePosition]}</b></div><div className="rule-tip"><Layers3 size={17} /><p><b>{pc.tip}</b><br />{pc.tipCopy}</p></div></aside>
      <div className="table-stage">
        <div className="table-rim"><div className="table-felt" aria-label="Classic Pairs table">
          <div className="table-topline"><span>{pc.yourTeam}</span><span className="state-badge"><i />{state.phase.toUpperCase()}</span></div>
          <div className={`seat seat-south ${state.activePosition === "south" ? "seat-active" : ""}`}><span className="seat-avatar gold">R</span><div><b>Rui</b><small>{pc.partner} · {state.hands.south.length} {pc.cards}</small></div></div>
          <div className={`seat seat-east ${state.activePosition === "east" ? "seat-active" : ""}`}><span className="seat-avatar coral">E</span><div><b>Elena</b><small>{state.hands.east.length} {pc.cards}</small></div></div>
          <div className={`seat seat-west ${state.activePosition === "west" ? "seat-active" : ""}`}><span className="seat-avatar">S</span><div><b>Sofia</b><small>{state.hands.west.length} {pc.cards}</small></div></div>
          <div className="team-melds"><MeldStrip title={pc.teamMelds} melds={state.melds.a} selectedMeldId={selectedMeldId} onSelect={meldId => { setSelectedMeldId(meldId); setNotice(tableInteractionCopy[locale].targetSelected); }} /><MeldStrip title={pc.opponents} melds={state.melds.b} /></div>
          <div className="table-piles"><div className="pile-wrap"><button type="button" className="deck-card" onClick={activeIsPlayer && state.phase === "draw" ? draw : undefined} aria-label={pc.drawCard}><i /><i /><i /></button><span>{pc.draw} · {state.drawPile.length}</span></div><div className="pile-wrap"><button type="button" className="discard-card" onClick={activeIsPlayer && state.phase === "draw" ? takeDiscard : undefined} aria-label={pc.takeDiscard}><span className={`game-card ${discardView.red ? "game-card-red" : ""}`}><b>{discardView.label}</b><span>{discardView.suit}</span></span></button><span>{pc.discard} · {state.discardPile.length}</span></div><div className="pile-wrap reserve-pile"><div className="deck-card reserve"><i /><i /></div><span>{pc.reserve}</span></div></div>
          <div className="table-notice" role="status"><span>{activeIsPlayer ? pc.yourMove : `${positionNames[state.activePosition].toUpperCase()} ${pc.playing}`}</span><p>{notice}</p></div><div className="turn-history" aria-live="polite"><b>{pc.latest}</b>{turnHistory.slice(0, 3).map((entry, index) => <span key={`${entry}-${index}`}>{entry}</span>)}</div>
          <div className={`seat seat-north ${activeIsPlayer ? "seat-active" : ""}`}><span className="seat-avatar player-avatar">T</span><div><b>{pc.you}</b><small>{playerHand.length} {pc.cards}</small></div></div>
          <div className="hand-dock"><div className="hand-toolbar"><span>{selected.length ? `${selected.length} ${tableInteractionCopy[locale].selected}` : tableInteractionCopy[locale].handHint}</span><div><button type="button" onClick={() => setSortMode("suit")} className={sortMode === "suit" ? "active" : ""}>{tableInteractionCopy[locale].bySuit}</button><button type="button" onClick={() => setSortMode("rank")} className={sortMode === "rank" ? "active" : ""}>{tableInteractionCopy[locale].byRank}</button></div></div><div className="hand-controls"><button type="button" onClick={openSelectedMeld} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 3}>{pc.openMeld}</button><button type="button" onClick={attachSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 1}>{pc.attach}</button><button type="button" onClick={takeReserve} disabled={!activeIsPlayer || state.phase !== "play" || playerHand.length > 0}>{pc.takeReserve}</button><button type="button" onClick={closeSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>{pc.close}</button><button type="button" onClick={discardSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>{pc.discardAction}</button></div><div className="practice-hand">{sortedPlayerHand.map(card => <FaceCard key={card.id} card={card} selected={selected.includes(card.id)} onClick={() => toggleCard(card.id)} />)}</div></div>
        </div></div>
      </div>
    </section>
    <div className="game-mobile-actions"><button type="button" onClick={draw} disabled={!activeIsPlayer || state.phase !== "draw"}>{pc.drawCard}</button><button type="button" onClick={takeDiscard} disabled={!activeIsPlayer || state.phase !== "draw"}>{pc.takeDiscard}</button><button type="button" onClick={openSelectedMeld} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 3}>{pc.openMeld}</button><button type="button" onClick={attachSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 1}>{pc.attachCards}</button><button type="button" onClick={takeReserve} disabled={!activeIsPlayer || state.phase !== "play" || playerHand.length > 0}>{pc.takeReserve}</button><button type="button" onClick={closeSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>{pc.closeHand}</button><button type="button" onClick={discardSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>{pc.discardAction} <SendHorizonal size={15} /></button></div>
  </main>;
}
