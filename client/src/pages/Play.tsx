import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Bot, ChevronLeft, CircleHelp, Layers3, RotateCcw, SendHorizonal, Settings2, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Card, ClassicPairsState } from "@shared/game/contracts";
import { attachToMeld, canClose, cardDisplay, cardPoints, closeHand, createDemoState, discardCard, drawCard, isBurraco, isWild, openMeld, scoreTeam, sortHand, takeDiscardPile, takePozzetto, validateMeld, type HandSortMode } from "@/game/classicPairs";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { practiceCopy } from "@/lib/practiceLocale";
import { canSelectPracticeCards, expirePracticeTurn, formatTurnSeconds, isUrgentTurn, TURN_DURATION_OPTIONS, TURN_DURATION_SECONDS, type TurnDurationSeconds } from "@/game/practiceDynamics";
import { getHandCardEntry, getMeldCardEntry, PRACTICE_MOTION_DURATION_MS, type PracticeMotion } from "@/game/practiceMotion";

const positionNames = { north: "You", east: "Elena", south: "Rui", west: "Sofia" } as const;
const tableInteractionCopy = {
  it: { bySuit: "Per seme", byRank: "Per valore", chooseMeld: "Prima seleziona la scala della tua squadra a cui vuoi attaccare le carte.", targetSelected: "Scala selezionata: ora scegli le carte da attaccare.", selected: "selezionate", handHint: "Tocca le carte, poi scegli l’azione.", prepareBeforeDraw: "Puoi già selezionare le carte: resteranno pronte dopo la pesca." },
  en: { bySuit: "By suit", byRank: "By rank", chooseMeld: "First select your partnership’s meld, then add cards to it.", targetSelected: "Meld selected: now choose cards to add.", selected: "selected", handHint: "Select cards, then choose an action.", prepareBeforeDraw: "You can select cards now; they remain ready after drawing." },
  es: { bySuit: "Por palo", byRank: "Por valor", chooseMeld: "Primero selecciona la jugada de tu pareja a la que quieres añadir cartas.", targetSelected: "Jugada seleccionada: ahora elige las cartas para añadir.", selected: "seleccionadas", handHint: "Selecciona cartas y luego elige una acción.", prepareBeforeDraw: "Ya puedes seleccionar las cartas: seguirán listas después de robar." },
  pt: { bySuit: "Por naipe", byRank: "Por valor", chooseMeld: "Primeiro selecione o jogo da sua dupla para adicionar cartas.", targetSelected: "Jogo selecionado: agora escolha as cartas para baixar.", selected: "selecionadas", handHint: "Selecione as cartas e depois escolha uma ação.", prepareBeforeDraw: "Você já pode selecionar as cartas: elas continuam prontas após comprar." },
} as const;

const practiceSettingsCopy = {
  it: { settings: "Impostazioni", turnDuration: "Durata del turno", durationHint: "La modifica riparte dal tempo scelto per il turno in corso.", seconds: "secondi" },
  en: { settings: "Settings", turnDuration: "Turn duration", durationHint: "Changing this resets the current turn timer.", seconds: "seconds" },
  es: { settings: "Ajustes", turnDuration: "Duración del turno", durationHint: "El cambio reinicia el tiempo del turno actual.", seconds: "segundos" },
  pt: { settings: "Configurações", turnDuration: "Duração do turno", durationHint: "A alteração reinicia o tempo do turno atual.", seconds: "segundos" },
} as const;

const drawChoiceCopy = {
  it: { chooseSource: "Scegli il tallone o raccogli il pozzo degli scarti per iniziare.", tallone: "Tallone", discardPileTooSmall: "Per raccogliere il pozzo servono almeno due carte negli scarti.", choosePhase: "SCELTA PESCA" },
  en: { chooseSource: "Choose the draw pile or collect the discard pile to begin.", tallone: "Draw pile", discardPileTooSmall: "At least two cards must be in the discard pile to collect it.", choosePhase: "CHOOSE DRAW" },
  es: { chooseSource: "Elige el mazo o recoge el pozo de descartes para comenzar.", tallone: "Mazo", discardPileTooSmall: "Se necesitan al menos dos cartas en los descartes para recoger el pozo.", choosePhase: "ELEGIR ROBO" },
  pt: { chooseSource: "Escolha o monte ou pegue o poço de descartes para começar.", tallone: "Monte", discardPileTooSmall: "São necessárias pelo menos duas cartas nos descartes para pegar o poço.", choosePhase: "ESCOLHER COMPRA" },
} as const;

const burracoCopy = { it: "Burraco", en: "Burraco", es: "Burraco", pt: "Burraco" } as const;
const practiceInteractionCopy = {
  it: { manual: "Manuale", moveLeft: "Sposta a sinistra", moveRight: "Sposta a destra", preview: "Anteprima combinazione", chooseThree: "Seleziona almeno tre carte per verificare la combinazione.", validRun: "Scala valida: puoi aprire il gioco.", validSet: "Tris valido: puoi aprire il gioco.", invalid: "Combinazione non valida: controlla seme, valore e sequenza.", attachValid: "Attacco valido: puoi aggiungere le carte alla scala scelta.", attachInvalid: "Attacco non valido: le carte non estendono la scala scelta.", closeReady: "Chiusura possibile: tutti i requisiti sono soddisfatti.", closeBlocked: "Per chiudere servono pozzetto, Burraco e uno scarto naturale." },
  en: { manual: "Manual", moveLeft: "Move left", moveRight: "Move right", preview: "Meld preview", chooseThree: "Select at least three cards to validate a meld.", validRun: "Valid run: you can open the meld.", validSet: "Valid set: you can open the meld.", invalid: "Invalid meld: check suit, rank and sequence.", attachValid: "Valid add: you can add these cards to the selected meld.", attachInvalid: "Invalid add: these cards do not extend the selected meld.", closeReady: "You can close: all requirements are met.", closeBlocked: "Closing needs the reserve, a burraco and a natural discard." },
  es: { manual: "Manual", moveLeft: "Mover a la izquierda", moveRight: "Mover a la derecha", preview: "Vista previa de jugada", chooseThree: "Selecciona al menos tres cartas para validar la jugada.", validRun: "Escalera válida: puedes abrir la jugada.", validSet: "Trío válido: puedes abrir la jugada.", invalid: "Jugada no válida: revisa palo, valor y secuencia.", attachValid: "Ataque válido: puedes añadir las cartas a la jugada elegida.", attachInvalid: "Ataque no válido: las cartas no amplían la jugada elegida.", closeReady: "Puedes cerrar: se cumplen todos los requisitos.", closeBlocked: "Para cerrar necesitas pozo, burraco y descarte natural." },
  pt: { manual: "Manual", moveLeft: "Mover para a esquerda", moveRight: "Mover para a direita", preview: "Prévia do jogo", chooseThree: "Selecione ao menos três cartas para validar o jogo.", validRun: "Sequência válida: você pode baixar o jogo.", validSet: "Trinca válida: você pode baixar o jogo.", invalid: "Jogo inválido: confira naipe, valor e sequência.", attachValid: "Anexo válido: você pode adicionar as cartas ao jogo escolhido.", attachInvalid: "Anexo inválido: as cartas não ampliam o jogo escolhido.", closeReady: "Você pode fechar: todos os requisitos foram atendidos.", closeBlocked: "Para fechar são necessários poço, burraco e descarte natural." },
} as const;

type DisplaySortMode = HandSortMode | "manual";

function FaceCard({ card, selected, onClick, small = false, draggable = false, onDragStart, onDragOver, onDrop }: { card: Card; selected?: boolean; onClick?: () => void; small?: boolean; draggable?: boolean; onDragStart?: () => void; onDragOver?: (event: React.DragEvent<HTMLButtonElement>) => void; onDrop?: () => void }) {
  const shown = cardDisplay(card);
  const className = `game-card ${shown.red ? "game-card-red" : ""} ${selected ? "game-card-selected" : ""} ${small ? "game-card-small" : ""}`;
  const face = <><span className="game-card-index"><b>{shown.label}</b><i>{shown.suit}</i></span><strong aria-hidden="true">{shown.suit}</strong></>;
  if (!onClick) return <span className={className} aria-hidden="true">{face}</span>;
  return <button type="button" onClick={onClick} className={className} aria-pressed={selected} draggable={draggable} onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop}>{face}</button>;
}

function MotionHandCard({ card, index, selected, onClick, onDragStart, onDragOver, onDrop, practiceMotion }: { card: Card; index: number; selected: boolean; onClick: () => void; onDragStart: () => void; onDragOver: (event: React.DragEvent<HTMLButtonElement>) => void; onDrop: () => void; practiceMotion: PracticeMotion }) {
  const entry = getHandCardEntry(practiceMotion, index);
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : { layout: { type: "spring" as const, stiffness: 480, damping: 34, mass: .62 }, default: { duration: .28, delay: entry.delay, ease: [.23, 1, .32, 1] } };
  return <motion.div className="hand-card-motion" layout="position" initial={reduceMotion ? false : { opacity: 0, x: entry.x, y: entry.y, rotate: entry.rotate, scale: .96 }} animate={{ opacity: 1, x: 0, y: reduceMotion ? 0 : selected ? -11 : 0, rotate: 0, scale: 1 }} whileHover={reduceMotion ? undefined : { y: selected ? -11 : -7 }} exit={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 18, y: -12, rotate: 3, scale: .96 }} transition={transition}><FaceCard card={card} selected={selected} onClick={onClick} draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} /></motion.div>;
}

function MotionMeldCard({ card, index }: { card: Card; index: number }) {
  const entry = getMeldCardEntry(index);
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : { layout: { type: "spring" as const, stiffness: 460, damping: 34, mass: .62 }, default: { duration: .26, delay: entry.delay, ease: [.23, 1, .32, 1] } };
  return <motion.span className="meld-card-motion" layout="position" initial={reduceMotion ? false : { opacity: 0, x: entry.x, y: entry.y, rotate: entry.rotate, scale: .96 }} animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }} exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8, rotate: -2, scale: .96 }} transition={transition}><FaceCard card={card} small /></motion.span>;
}

function MeldStrip({ melds, title, selectedMeldId, onSelect, burracoLabel }: { melds: ClassicPairsState["melds"]["a"]; title: string; selectedMeldId?: string | null; onSelect?: (meldId: string) => void; burracoLabel: string }) {
  return <div className="meld-strip"><span>{title}</span><div className="meld-groups">{melds.length ? melds.map(meld => <button type="button" key={meld.id} onClick={() => onSelect?.(meld.id)} disabled={!onSelect} aria-pressed={selectedMeldId === meld.id} className={`meld-group ${selectedMeldId === meld.id ? "meld-group-selected" : ""}`}><AnimatePresence initial={false} mode="popLayout">{meld.cards.map((card, index) => <MotionMeldCard key={card.id} card={card} index={index} />)}</AnimatePresence>{isBurraco(meld) && <b className="burraco-state">{burracoLabel}</b>}</button>) : <em>—</em>}</div></div>;
}

function botTurn(state: ClassicPairsState) {
  const afterDraw = drawCard(state);
  const hand = [...afterDraw.hands[afterDraw.activePosition]].sort((a, b) => cardPoints(a) - cardPoints(b));
  return discardCard(afterDraw, hand[0].id);
}

export default function Play() {
  const { copy, locale } = useLocale();
  const pc = practiceCopy[locale];
  const settingsCopy = practiceSettingsCopy[locale];
  const drawChoice = drawChoiceCopy[locale];
  const burracoLabel = burracoCopy[locale];
  const interactionCopy = practiceInteractionCopy[locale];
  const { isAuthenticated } = useAuth();
  const recordResult = trpc.practice.record.useMutation();
  const [state, setState] = useState<ClassicPairsState>(() => createDemoState());
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedMeldId, setSelectedMeldId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<DisplaySortMode>("suit");
  const [manualOrder, setManualOrder] = useState<string[]>([]);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>(drawChoice.chooseSource);
  const [turnHistory, setTurnHistory] = useState<string[]>([drawChoice.chooseSource]);
  const [turnDuration, setTurnDuration] = useState<TurnDurationSeconds>(TURN_DURATION_SECONDS);
  const [turnSeconds, setTurnSeconds] = useState(TURN_DURATION_SECONDS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [motion, setMotion] = useState<PracticeMotion>("deal");
  const activeIsPlayer = state.activePosition === "north";
  const playerHand = state.hands.north;
  useEffect(() => {
    setManualOrder(current => [...current.filter(id => playerHand.some(card => card.id === id)), ...playerHand.filter(card => !current.includes(card.id)).map(card => card.id)]);
  }, [playerHand]);
  const sortedPlayerHand = useMemo(() => {
    if (sortMode !== "manual") return sortHand(playerHand, sortMode);
    const position = new Map(manualOrder.map((id, index) => [id, index]));
    return [...playerHand].sort((left, right) => (position.get(left.id) ?? 999) - (position.get(right.id) ?? 999));
  }, [manualOrder, playerHand, sortMode]);
  const discard = state.discardPile.at(-1);
  const discardView = discard ? cardDisplay(discard) : null;
  const activeSeatName = positionNames[state.activePosition];
  const canChooseSource = activeIsPlayer && state.phase === "choose";
  const canSelectPlayerHand = canSelectPracticeCards(activeIsPlayer, state.phase);
  const canTakeDiscardPile = state.discardPile.length >= 2;
  const selectedCards = playerHand.filter(card => selected.includes(card.id));
  const selectedValidation = selectedCards.length >= 3 ? validateMeld(selectedCards) : null;
  const attachTargetId = selectedMeldId ?? (state.melds.a.length === 1 ? state.melds.a[0].id : null);
  const attachTarget = attachTargetId ? state.melds.a.find(meld => meld.id === attachTargetId) : null;
  const attachValidation = attachTarget && selectedCards.length ? validateMeld([...attachTarget.cards, ...selectedCards]) : null;
  const closeEligible = selectedCards.length === 1 && canClose({ hasPozzetto: state.takenPozzetto.a, melds: state.melds.a, finalDiscard: selectedCards[0] });
  const triggerMotion = (nextMotion: Exclude<PracticeMotion, "idle">) => {
    setMotion(nextMotion);
    window.setTimeout(() => setMotion("idle"), PRACTICE_MOTION_DURATION_MS);
  };
  const seatStatus = (position: keyof typeof positionNames) => {
    if (state.activePosition === position) return position === "north" ? pc.yourMove : pc.thinking;
    return pc.waiting;
  };

  useEffect(() => {
    setTurnSeconds(turnDuration);
  }, [state.activePosition, state.turnNumber, turnDuration]);

  useEffect(() => {
    if (!activeIsPlayer || state.phase === "complete") return;
    const tick = window.setInterval(() => setTurnSeconds(current => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(tick);
  }, [activeIsPlayer, state.phase, state.turnNumber]);

  useEffect(() => {
    if (!activeIsPlayer || turnSeconds !== 0 || state.phase === "complete") return;
    try {
      setState(current => expirePracticeTurn(current));
      triggerMotion("discard");
      setSelected([]);
      setNotice(pc.timeUp);
      setTurnHistory(current => [pc.timeUp, ...current].slice(0, 5));
    } catch {
      setNotice(pc.unavailable);
    }
  }, [activeIsPlayer, pc.timeUp, pc.unavailable, state.phase, turnSeconds]);

  useEffect(() => {
    if (activeIsPlayer || state.phase !== "choose") return;
    const timer = window.setTimeout(() => {
      try {
        triggerMotion("bot");
        setState(current => (current.activePosition === "north" || current.phase !== "choose" ? current : botTurn(current)));
        const name = activeSeatName;
        setNotice(`${name} ${pc.completed}`);
        setTurnHistory(current => [`${name} ${pc.completed}`, ...current].slice(0, 5));
      } catch {
        setNotice(pc.endPile);
      }
    }, 850);
    return () => window.clearTimeout(timer);
  }, [activeIsPlayer, activeSeatName, pc.completed, pc.endPile, state.activePosition, state.phase, state.turnNumber]);

  const toggleCard = (cardId: string) => {
    if (!canSelectPlayerHand) return;
    setSelected(current => current.includes(cardId) ? current.filter(id => id !== cardId) : [...current, cardId]);
  };
  const moveManualCard = (cardId: string, targetId: string) => {
    setManualOrder(current => {
      const sourceIndex = current.indexOf(cardId);
      const targetIndex = current.indexOf(targetId);
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return current;
      const next = [...current];
      next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, cardId);
      return next;
    });
    setSortMode("manual");
  };
  const moveSelectedCard = (direction: -1 | 1) => {
    const cardId = selected[0];
    if (!cardId) return;
    const index = manualOrder.indexOf(cardId);
    const target = manualOrder[index + direction];
    if (target) moveManualCard(cardId, target);
  };
  const draw = () => { try { setState(current => drawCard(current)); triggerMotion("draw"); setNotice(pc.drawNotice); setTurnHistory(current => [pc.drawNotice, ...current].slice(0, 5)); } catch { setNotice(pc.unavailable); } };
  const takeDiscard = () => { if (!canTakeDiscardPile) { setNotice(drawChoice.discardPileTooSmall); return; } try { setState(current => takeDiscardPile(current)); triggerMotion("collect"); setNotice(pc.takeNotice); setTurnHistory(current => [pc.takeNotice, ...current].slice(0, 5)); } catch { setNotice(pc.unavailable); } };
  const openSelectedMeld = () => { try { const newMeldId = `m-${state.turnNumber}-${state.melds.a.length + 1}`; setState(current => openMeld(current, selected)); triggerMotion("meld"); setSelectedMeldId(newMeldId); setTurnHistory(current => [pc.openedNotice, ...current].slice(0, 5)); setSelected([]); setNotice(pc.openedNotice); } catch { setNotice(pc.invalidMeld); } };
  const attachSelected = () => { if (!attachTargetId) { setNotice(tableInteractionCopy[locale].chooseMeld); return; } try { setState(current => attachToMeld(current, attachTargetId, selected)); triggerMotion("meld"); setTurnHistory(current => [pc.attachNotice, ...current].slice(0, 5)); setSelected([]); setNotice(pc.attachNotice); } catch { setNotice(pc.invalidAttach); } };
  const takeReserve = () => { try { setState(current => takePozzetto(current)); triggerMotion("reserve"); setTurnHistory(current => [pc.reserveNotice, ...current].slice(0, 5)); setNotice(pc.reserveNotice); } catch (error) { setNotice(error instanceof Error ? error.message : pc.invalidReserve); } };
  const closeSelected = () => { if (selected.length !== 1) { setNotice(pc.closeSelect); return; } try { const playerScore = scoreTeam({ melds: state.melds.a, remainingCards: [], hasTakenPozzetto: state.takenPozzetto.a, closed: true }).total; const opponentScore = scoreTeam({ melds: state.melds.b, remainingCards: [...state.hands.east, ...state.hands.west], hasTakenPozzetto: state.takenPozzetto.b, closed: false }).total; setState(current => closeHand(current, selected[0])); triggerMotion("discard"); setSelected([]); setTurnHistory(current => [pc.closeNotice, ...current].slice(0, 5)); setNotice(`${pc.closeNotice} · ${playerScore} — ${opponentScore}.`); if (isAuthenticated) recordResult.mutate({ playerScore, opponentScore }); } catch (error) { setNotice(error instanceof Error ? error.message : pc.invalidClose); } };
  const discardSelected = () => { if (selected.length !== 1) { setNotice(pc.discardSelect); return; } try { setState(current => discardCard(current, selected[0])); triggerMotion("discard"); setTurnHistory(current => [pc.discardNotice, ...current].slice(0, 5)); setSelected([]); setNotice(pc.discardNotice); } catch (error) { setNotice(error instanceof Error ? error.message : pc.invalidDiscard); } };
  const updateTurnDuration = (nextDuration: TurnDurationSeconds) => { setTurnDuration(nextDuration); setTurnSeconds(nextDuration); };
  const reset = () => { setState(createDemoState()); setSelected([]); setSelectedMeldId(null); setTurnHistory([drawChoice.chooseSource]); setNotice(drawChoice.chooseSource); triggerMotion("deal"); };

  return <main className="game-shell">
    <header className="game-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><div className="game-mode"><Sparkles size={15} />Classic Pairs · {pc.practiceWithAi}</div><div className="game-actions"><Link href="/rules"><CircleHelp size={17} /> {copy.nav.rules}</Link><button type="button" onClick={() => setSettingsOpen(current => !current)} aria-expanded={settingsOpen} aria-controls="practice-settings"><Settings2 size={17} /> {settingsCopy.settings}</button><button type="button" onClick={reset}><RotateCcw size={17} /> {pc.reset}</button></div></header>
    {settingsOpen && <section id="practice-settings" className="practice-settings" aria-label={settingsCopy.settings}><label htmlFor="turn-duration"><span>{settingsCopy.turnDuration}</span><select id="turn-duration" value={turnDuration} onChange={event => updateTurnDuration(Number(event.target.value) as TurnDurationSeconds)}>{TURN_DURATION_OPTIONS.map(seconds => <option key={seconds} value={seconds}>{seconds} {settingsCopy.seconds}</option>)}</select></label><p>{settingsCopy.durationHint}</p></section>}
    <section className="game-layout">
      <aside className="game-side-panel"><div className="practice-label"><Bot size={18} />{pc.label}</div><h1>{pc.titleA}<br /><em>{pc.titleB}</em></h1><p>{pc.intro}</p><div className="game-info-card"><span>{pc.variant}</span><b>Classic Pairs</b><span>{pc.round}</span><b>{pc.freePractice}</b><span>{pc.turn}</span><b>{state.turnNumber} · {positionNames[state.activePosition]}</b></div><div className="rule-tip"><Layers3 size={17} /><p><b>{pc.tip}</b><br />{pc.tipCopy}</p></div></aside>
      <div className="table-stage">
        <div className="table-rim"><div className={`table-felt motion-${motion}`} aria-label="Classic Pairs table">
          <div className="table-topline"><span>{pc.yourTeam}</span><div className={`turn-clock ${isUrgentTurn(turnSeconds) ? "turn-clock-urgent" : ""}`} role="timer" aria-label={`${pc.turnClock}: ${formatTurnSeconds(turnSeconds, turnDuration)}`}><span>{pc.turnClock}</span><b>{formatTurnSeconds(turnSeconds, turnDuration)}</b></div><span className="state-badge"><i />{state.phase === "choose" ? drawChoice.choosePhase : state.phase.toUpperCase()}</span></div>
          <div className={`seat seat-south ${state.activePosition === "south" ? "seat-active" : ""}`}><span className="seat-avatar gold">R</span><div><b>Rui</b><small>{pc.partner} · {state.hands.south.length} {pc.cards}</small><em className="seat-status">{seatStatus("south")}</em></div></div>
          <div className={`seat seat-east ${state.activePosition === "east" ? "seat-active" : ""}`}><span className="seat-avatar coral">E</span><div><b>Elena</b><small>{state.hands.east.length} {pc.cards}</small><em className="seat-status">{seatStatus("east")}</em></div></div>
          <div className={`seat seat-west ${state.activePosition === "west" ? "seat-active" : ""}`}><span className="seat-avatar">S</span><div><b>Sofia</b><small>{state.hands.west.length} {pc.cards}</small><em className="seat-status">{seatStatus("west")}</em></div></div>
          <div className="team-melds"><MeldStrip title={pc.teamMelds} melds={state.melds.a} selectedMeldId={selectedMeldId} onSelect={meldId => { setSelectedMeldId(meldId); setNotice(tableInteractionCopy[locale].targetSelected); }} burracoLabel={burracoLabel} /><MeldStrip title={pc.opponents} melds={state.melds.b} burracoLabel={burracoLabel} /></div>
          <div className="table-piles"><div className="pile-wrap"><button type="button" className="deck-card" onClick={draw} disabled={!canChooseSource} aria-label={pc.drawCard}><i /><i /><i /></button><span>{drawChoice.tallone} · {state.drawPile.length}</span></div><div className="pile-wrap"><button type="button" className="discard-card" onClick={takeDiscard} disabled={!canChooseSource || !canTakeDiscardPile} aria-label={pc.takeDiscard}>{discardView ? <span className={`game-card ${discardView.red ? "game-card-red" : ""}`}><b>{discardView.label}</b><span>{discardView.suit}</span></span> : <span className="empty-discard" aria-hidden="true">—</span>}</button><span>{pc.discard} · {state.discardPile.length}</span>{canChooseSource && !canTakeDiscardPile && <small>{drawChoice.discardPileTooSmall}</small>}</div><div className="pile-wrap reserve-pile"><div className="deck-card reserve"><i /><i /></div><span>{pc.reserve}</span></div></div>
          <div className="table-notice" role="status"><span>{activeIsPlayer ? pc.yourMove : `${positionNames[state.activePosition].toUpperCase()} ${pc.playing}`}</span><p>{notice}</p></div><div className="turn-history" aria-live="polite"><b>{pc.latest}</b>{turnHistory.slice(0, 3).map((entry, index) => <span key={`${entry}-${index}`}>{entry}</span>)}</div>
          <div className={`seat seat-north ${activeIsPlayer ? "seat-active" : ""}`}><span className="seat-avatar player-avatar">T</span><div><b>{pc.you}</b><small>{playerHand.length} {pc.cards}</small><em className="seat-status">{seatStatus("north")}</em></div></div>
          <div className="hand-dock"><div className="hand-toolbar"><span>{selected.length ? `${selected.length} ${tableInteractionCopy[locale].selected}` : canChooseSource ? tableInteractionCopy[locale].prepareBeforeDraw : tableInteractionCopy[locale].handHint}</span><div><button type="button" onClick={() => setSortMode("suit")} className={sortMode === "suit" ? "active" : ""}>{tableInteractionCopy[locale].bySuit}</button><button type="button" onClick={() => setSortMode("rank")} className={sortMode === "rank" ? "active" : ""}>{tableInteractionCopy[locale].byRank}</button><button type="button" onClick={() => setSortMode("manual")} className={sortMode === "manual" ? "active" : ""}>{interactionCopy.manual}</button></div></div><div className="hand-controls"><button type="button" onClick={() => moveSelectedCard(-1)} disabled={!selected.length}>{interactionCopy.moveLeft}</button><button type="button" onClick={() => moveSelectedCard(1)} disabled={!selected.length}>{interactionCopy.moveRight}</button><button type="button" onClick={openSelectedMeld} disabled={!activeIsPlayer || state.phase !== "play" || !selectedValidation?.valid}>{pc.openMeld}</button><button type="button" onClick={attachSelected} disabled={!activeIsPlayer || state.phase !== "play" || !attachValidation?.valid}>{pc.attach}</button><button type="button" onClick={takeReserve} disabled={!activeIsPlayer || state.phase !== "play" || playerHand.length > 0}>{pc.takeReserve}</button><button type="button" onClick={closeSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1 || !closeEligible}>{pc.close}</button><button type="button" onClick={discardSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>{pc.discardAction}</button></div><div className="meld-preview" role="status"><b>{interactionCopy.preview}</b><span>{attachTarget ? (selectedCards.length ? (attachValidation?.valid ? interactionCopy.attachValid : interactionCopy.attachInvalid) : tableInteractionCopy[locale].targetSelected) : (selected.length < 3 ? interactionCopy.chooseThree : selectedValidation?.valid ? (selectedValidation.kind === "run" ? interactionCopy.validRun : interactionCopy.validSet) : interactionCopy.invalid)}</span>{selected.length === 1 && <small>{closeEligible ? interactionCopy.closeReady : interactionCopy.closeBlocked}</small>}</div><div className="practice-hand"><AnimatePresence initial={false} mode="popLayout">{sortedPlayerHand.map((card, index) => <MotionHandCard key={card.id} card={card} index={index} selected={selected.includes(card.id)} practiceMotion={motion} onClick={() => toggleCard(card.id)} onDragStart={() => setDraggedCardId(card.id)} onDragOver={event => event.preventDefault()} onDrop={() => { if (draggedCardId) moveManualCard(draggedCardId, card.id); setDraggedCardId(null); }} />)}</AnimatePresence></div></div>
        </div></div>
      </div>
    </section>
    <div className="game-mobile-actions"><button type="button" onClick={() => moveSelectedCard(-1)} disabled={!selected.length}>{interactionCopy.moveLeft}</button><button type="button" onClick={() => moveSelectedCard(1)} disabled={!selected.length}>{interactionCopy.moveRight}</button><button type="button" onClick={draw} disabled={!canChooseSource}>{pc.drawCard}</button><button type="button" onClick={takeDiscard} disabled={!canChooseSource || !canTakeDiscardPile}>{pc.takeDiscard}</button><button type="button" onClick={openSelectedMeld} disabled={!activeIsPlayer || state.phase !== "play" || !selectedValidation?.valid}>{pc.openMeld}</button><button type="button" onClick={attachSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length < 1}>{pc.attachCards}</button><button type="button" onClick={takeReserve} disabled={!activeIsPlayer || state.phase !== "play" || playerHand.length > 0}>{pc.takeReserve}</button><button type="button" onClick={closeSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1 || !closeEligible}>{pc.closeHand}</button><button type="button" onClick={discardSelected} disabled={!activeIsPlayer || state.phase !== "play" || selected.length !== 1}>{pc.discardAction} <SendHorizonal size={15} /></button></div>
  </main>;
}
