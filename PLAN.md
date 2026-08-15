# Game Plan: Tavolo 40

## Direzione del prodotto

Tavolo 40 è una piattaforma di Burraco online con un’identità autonoma. Il primo regolamento disponibile è **Classic Pairs**, una variante 2v2 documentata nell’app; le quattro localizzazioni rendono accessibile l’esperienza, ma non dichiarano una singola variante nazionale come universale.

## Risk Tasks

### 1. Motore di gioco deterministico e validazione delle mosse

- **Why isolated:** una singola incongruenza tra stato visualizzato e regole su meld, matte, pozzetto, scarto o punteggio compromette l’intera partita.
- **Approach:** mantenere tutte le regole in moduli TypeScript puri, con stato serializzabile, azioni atomiche e validazione lato server per le partite condivise. Separare classificazione dei meld, applicazione della mossa e calcolo dei punteggi.
- **Verify:** gli stessi input producono lo stesso stato; sono rifiutate combinazioni non valide; burraco pulito/sporco, pozzetto e bonus di chiusura sono classificati correttamente nei test.

### 2. Sincronizzazione multiplayer, matchmaking e link d’invito

- **Why isolated:** il multiplayer deve difendere il turno e l’ordine delle azioni da collisioni, riconnessioni e manipolazioni del client.
- **Approach:** il server mantiene una sessione autorevole e accetta solo comandi validi del giocatore di turno. Le code matchmaking e gli inviti usano stati espliciti e token non prevedibili con scadenza.
- **Verify:** quattro client possono osservare lo stesso stato e solo il giocatore attivo può inviare una mossa; un link valido occupa uno slot, mentre link scaduti o tavoli pieni restituiscono un errore gestito.

### 3. Progressione, classifiche, club e tornei

- **Why isolated:** statistiche e classifiche derivano da esiti non modificabili; i tornei richiedono avanzamento univoco e gestione coerente dei partecipanti.
- **Approach:** salvare gli esiti finali con identificativi di partita, aggiornare statistiche in operazioni transazionali e rappresentare il bracket come nodi con stato.
- **Verify:** una partita conclusa aggiorna una sola volta statistiche e classifica; ogni round genera accoppiamenti non duplicati; gli utenti non autorizzati non possono modificare club o tornei.

## Main Build

La piattaforma comprende una landing premium multilingue, autenticazione, personalizzazione del profilo, dashboard statistiche, lobby, tavolo di gioco responsive, IA locale per l’allenamento, matchmaking pubblico, inviti, chat, club e tornei. Il tavolo è costruito con componenti DOM accessibili e un motore di regole TypeScript puro: questa soluzione è più adatta a carte trascinabili, lettori di schermo e schermi piccoli rispetto a un canvas 3D a schermo intero.

- **Assets needed:** riferimento visivo di tavolo premium, texture/fondo editoriale, simbolo grafico originale di Tavolo 40 e set di carte stilizzato senza marchi.
- **Verify:**
  - Layout leggibile da 320 px a desktop ampio, senza sovrapposizioni o azioni irraggiungibili.
  - Controlli utilizzabili con mouse, touch e tastiera; supporto `prefers-reduced-motion`.
  - Il cambio lingua aggiorna tutte le stringhe delle viste disponibili nelle quattro localizzazioni.
  - Le azioni di gioco mostrano feedback, cronologia e stati di errore espliciti.
  - Nessun asset, testo o marchio del prodotto esterno di riferimento è riutilizzato.
  - Nessun errore del browser nelle viste verificate e nessun placeholder visivo nella consegna.
  - Coerenza con il riferimento visivo: verde petrolio, noce scuro, avorio, ottone discreto e densità editoriale raffinata.

