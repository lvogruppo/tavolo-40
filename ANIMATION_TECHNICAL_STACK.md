# Tavolo 40 — Stack tecnico per animazioni carte e tavolo

## Raccomandazione

La soluzione più adatta è **Framer Motion**, già incluso nel progetto, come livello principale per le carte e gli elementi che cambiano posizione, affiancato dal **CSS nativo** per segnali semplici del tavolo e dei giocatori. Non introdurrei ora Canvas, PixiJS, GSAP o Lottie: aumenterebbero peso, complessità o divergenza dal DOM accessibile senza risolvere il problema centrale, che è sincronizzare il movimento con lo stato confermato dal server.

> La carta non deve “partire” al clic. Deve essere visualmente trasferita quando la nuova `stateVersion` conferma che l’azione è stata accettata dal motore.

| Esigenza | Strumento consigliato | Applicazione concreta |
|---|---|---|
| Carta che cambia area, ad esempio mano → meld | Framer Motion con `LayoutGroup` e `layoutId` stabile della carta | La stessa carta, identificata dal suo `card.id`, viene proiettata verso la nuova posizione mentre il layout si assesta. |
| Carta che viaggia tra pile distanti | Livello overlay `CardFlightLayer` con `useAnimate` e misure degli elementi origine/destinazione | Una copia esclusivamente visiva percorre la traiettoria; le carte reali restano determinate dallo snapshot. |
| Ventaglio della mano e riordino | `motion.div` con `layout="position"` | Le carte si ricompongono senza reflow bruschi e senza animare larghezza o altezza. |
| Comparsa/scomparsa di carta, meld o risultato | `AnimatePresence` | Entrata e uscita brevi; evita elementi residui quando lo stato cambia. |
| Turno, timer, obiettivi, Burraco e stato giocatore | CSS `transform`/`opacity` e classi cue già presenti | Pulse sobrio, alone o cambio stato senza trasformare l’interfaccia in un videogioco arcade. |
| Avatar e posti degli altri giocatori | `motion` su opacità, scala contenuta e bordo | Il posto attivo riceve un halo; un’azione remota produce una nota breve, non una falsa animazione di carta privata. |
| Preferenza di movimento ridotto | `useReducedMotion` di Framer Motion più la media query esistente | Il motore conserva gli stessi esiti, eliminando traiettorie, stagger e glow non essenziali. |

## Architettura proposta

La base già presente, `deriveMultiplayerMotion`, va trasformata gradualmente in una piccola **motion event bus**. Al confronto tra due snapshot consecutivi, il client determina un evento descrittivo, ad esempio `discard_confirmed`, `take_discard_confirmed`, `meld_opened`, `wildcard_replaced` o `game_finished`. L’evento contiene solo ciò che è lecito visualizzare: versione, posto attivo, carta locale se già presente nella mano privata, area sorgente e destinazione pubblica.

Per una carta locale, la sala mantiene riferimenti DOM alle aree mano, tallone, scarti, pozzetto e meld. Dopo la risposta tRPC con versione superiore, `CardFlightLayer` misura origine e destinazione e anima un clone visuale assoluto. La carta effettiva viene poi resa nello snapshot aggiornato. Se il polling salta una versione, la regola resta quella già implementata: cue `sync` neutro, senza simulare una traiettoria che il client non ha osservato.

| Componente previsto | Responsabilità | Stato del gioco |
|---|---|---|
| `GameMotionCoordinator` | Confronta snapshot e genera eventi motion. | Sola lettura. |
| `CardFlightLayer` | Esegue traiettorie visuali con clone della carta. | Nessun accesso a mosse o database. |
| `TableAnchors` | Espone ancore stabili per pile, mano, pozzetto e meld. | Nessun dato di carte avversarie. |
| `PlayerPresenceMotion` | Evidenzia turno e azioni pubbliche dei quattro posti. | Solo dati pubblici. |
| CSS cue layer | Applica feedback di stato leggero e ridotto. | Nessun effetto su regole. |

## Sequenza pratica di integrazione

Il primo passo tecnico consigliato è aggiungere **`LayoutGroup` e `layoutId` alle carte locali**: consente di rendere naturale apertura, attacco, sostituzione matta e riordino senza il livello overlay. Il secondo è introdurre `CardFlightLayer` soltanto per pesca, scarto, raccolta scarti e pozzetto, dove sorgente e destinazione sono visivamente lontane. Il terzo passo è rendere più espressivi i giocatori, con alone del turno, micro-cue di azione remota e feedback di squadra per Burraco.

La durata dovrebbe restare fra **180 e 360 ms** per i gesti ricorrenti; Burraco e chiusura possono arrivare a 500–600 ms, senza bloccare input o countdown. Il livello grafico dovrà animare solo `transform` e `opacity`; non verranno animate dimensioni, margini, `top` o `left` degli elementi permanenti.

## Decisione

La scelta proposta è quindi: **Framer Motion per tutte le carte e le transizioni di layout; CSS per segnali ambientali e stati dei giocatori; overlay misurato solo per le traiettorie che attraversano il tavolo**. È il compromesso più solido tra effetto visivo, prestazioni mobile, accessibilità e stato multiplayer autorevole.
