# Tavolo 40 — Miglioramenti strutturali emersi dal video di gioco

**Autore:** Manus AI  
**Aggiornamento:** 19 agosto 2026  
**Base di analisi:** osservazioni funzionali già estratte dal video di una mano reale e stato attuale di Tavolo 40.[1]

## Perimetro

Questa roadmap usa il video unicamente per comprendere le esigenze generali di un tavolo di Burraco: chiarezza del turno, continuità della mano, velocità delle azioni e comprensibilità dello stato di squadra. Non propone di riutilizzare layout, assets, animazioni, testi, audio, marchi, nomi, icone, palette o sequenze visive distintive del prodotto mostrato. Ogni proposta deve essere realizzata con l’identità editoriale e i componenti originali di **Tavolo 40**.

> L’obiettivo non è rendere l’app “simile” al concorrente. L’obiettivo è rendere il gioco di Burraco **affidabile, leggibile, competitivo e piacevole** su mobile e web.

## Diagnosi sintetica

Tavolo 40 ha già una base importante: motore deterministico della Practice, flusso tallone/pozzo, combinazioni, Burraco, pozzetto, timer, tavoli privati, inviti, profilo, Club, tornei e chat. Il salto strutturale necessario riguarda l’allineamento tra questa logica e una **partita multiplayer effettivamente giocabile, autorevole e riprendibile**, non l’aggiunta di ulteriori pannelli sociali.

| Area | Stato attuale | Gap strutturale prioritario |
|---|---|---|
| Practice contro IA | Il flusso di mano è già ricco e verificato. | Trasferire lo stesso contratto di gioco a una partita 2v2 persistente. |
| Sala multiplayer | Posti, timer, risultato, chat e polling sono presenti. | Manca il motore di mosse condivise: pesca, gioco, attacco, scarto, pozzetto e chiusura. |
| Stato partita | Esiste persistenza per tavoli e risultati. | Serve un log autorevole di azioni, idempotenza e ripresa della partita dopo refresh o riconnessione. |
| Esperienza tavolo | Il tavolo Practice è leggibile e mobile-first. | Servono feedback di squadra e di turno coerenti anche nel multiplayer. |
| Social e inviti | Club, chat, tornei e inviti sono disponibili. | Gli elementi sociali devono seguire una partita solida, non compensarne l’assenza. |

## Backlog strutturale prioritizzato

### Priorità P0 — Rendere il multiplayer una vera partita

| Intervento | Perché è prioritario | Risultato atteso | Dipendenze | Criterio di accettazione |
|---|---|---|---|---|
| **Motore 2v2 autorevole lato server** | Il tavolo multiplayer deve applicare le regole, non solo mostrare presenze e punteggi. | Stato unico della mano, mani private, mazzo, scarti, pozzetti, meld di squadra e giocatore attivo. | Contratti gioco condivisi e schema `games`. | Nessun client può eseguire una mossa non valida né leggere carte altrui. |
| **Procedure di azione idempotenti** | Polling e reti mobili possono ripetere le richieste. | Azioni `drawDeck`, `takeDiscard`, `openMeld`, `extendMeld`, `discard`, `takePot`, `closeHand` con `actionId`. | Motore autorevole. | La stessa richiesta inviata due volte produce un solo effetto di gioco. |
| **Separazione stato pubblico/privato** | Le mani non devono circolare nella risposta di tutti i giocatori. | Snapshot pubblico del tavolo e snapshot privato per il giocatore autenticato. | Motore autorevole e tRPC. | Ogni risposta espone solo la mano del richiedente e informazioni lecite degli avversari. |
| **Ripresa e riconnessione** | Il video evidenzia una mano lunga; su mobile refresh e perdita rete sono normali. | Rientro al tavolo con stato corrente, countdown corretto e azioni ancora consentite. | Stato persistente, action log e polling. | Dopo refresh, il giocatore torna allo stesso turno senza duplicazioni o perdita di carte. |
| **Timeout multiplayer applicato dal server** | Il timer visuale non può essere l’unica fonte di verità. | Alla scadenza, il server registra la transizione prevista dal regolamento prodotto. | Job compatibile Autoscale oppure valutazione pigra su azioni/poll. | Un turno scaduto non può essere giocato con una richiesta tardiva. |

### Priorità P1 — Rendere la mano immediatamente leggibile e competitiva

| Intervento | Perché migliora la partita | Risultato atteso | Criterio di accettazione |
|---|---|---|---|
| **Regia degli stati di turno** | Pesca, gioco e scarto sono il cuore della leggibilità osservata nel video. | Una barra contestuale originale indica azione ammessa, vincoli e prossimo passo. | L’utente non può confondere la fase corrente né attivare azioni incompatibili. |
| **Timeline delle ultime azioni** | Riduce l’incertezza durante attese, refresh e turni avversari. | Registro sintetico: giocatore, azione pubblica, esito, timestamp relativo. | Non mostra carte private e resta consultabile su mobile. |
| **Superficie meld di squadra** | Il Burraco richiede la lettura rapida di combinazioni e matte. | Meld selezionabili, conteggio carte, stato pulito/sporco e possibili estensioni. | Tutti i feedback sono localizzati e non richiedono memorizzazione del regolamento. |
| **Pannello obiettivi di mano** | Pozzetto, Burraco e chiusura guidano le decisioni. | Stato di squadra in forma di checklist discreta, non intrusiva. | Spiega esattamente perché la chiusura è bloccata oppure disponibile. |
| **Gestione mano estesa su touch** | Le mani diventano lunghe dopo raccolta pozzo e pozzetto. | Scroll orizzontale con ancoraggio, ordinamento persistente e riordino accessibile. | Nessuna carta diventa inaccessibile a 320 px di larghezza. |
| **Feedback di mossa non distruttivo** | Le regole sono dense e gli errori devono insegnare. | Anteprima prima della conferma e messaggio breve che indica il vincolo violato. | Il giocatore può correggere senza perdere selezione o contesto. |

### Priorità P2 — Creare un’esperienza di partita completa

| Intervento | Valore di prodotto | Risultato atteso | Criterio di accettazione |
|---|---|---|---|
| **Distribuzione e inizio mano originali** | Rende riconoscibile l’avvio della partita senza imitare il video. | Sequenza breve e riducibile di preparazione, assegnazione posti e apertura turno. | Rispetta `prefers-reduced-motion` e non ritarda il primo input. |
| **Riepilogo finale spiegato** | Il punteggio deve essere verificabile, non solo visualizzato. | Voci per combinazioni, Burraco, pozzetto, chiusura, carte residue e totale. | La somma è coerente con il calcolo autorevole del server. |
| **Rematch con la stessa formazione** | Riduce frizione dopo una mano conclusa. | Proposta ai quattro posti con scadenza e ritorno controllato in lobby. | Non riutilizza tavoli archiviati né invita utenti non disponibili. |
| **Sistema reputazione leggero** | Serve affidabilità nelle partite pubbliche, non una classifica fittizia. | Indicatori interni basati su completamento partite, timeout e abbandoni reali. | Nessuna recensione o testimonianza inventata; dati osservabili e contestabili. |
| **Notifiche di stato tavolo** | Utile a chi gioca da mobile e torna nell’app. | Avvisi per turno, invito, ripristino, esito tavolo e rematch, con preferenze utente. | Ogni avviso deriva da un evento persistente e ha un destinatario identificato. |

### Priorità P3 — Espandere il gioco sociale solo dopo il core

| Intervento | Decisione architetturale | Nota |
|---|---|---|
| Tornei collegati a partite reali | Avanzare il bracket solo da `game` conclusi autorevolmente. | Evita risultati manuali non verificabili. |
| Sfide Club con tavolo programmato | Creare un invito Club → tavolo privato → partita → risultato. | Riutilizza il sistema inviti esistente. |
| Osservazione partita posticipata | Introdurre spettatori soltanto dopo la separazione robusta fra stato pubblico e privato. | Mai esporre mani o informazioni sensibili. |
| Analisi post-partita | Creare statistiche su azioni realmente registrate. | Nessun suggerimento generato su dati incompleti o non validati. |

## Sequenza raccomandata di implementazione

La prima iniziativa concreta deve essere un unico epic: **“Classic Pairs multiplayer giocabile”**. Prima di sviluppare ulteriori funzionalità di Community, va definito un contratto di stato versione 1 condiviso fra server e client, seguito dalle procedure autoritative della mano e da snapshot privati. Solo dopo questo nucleo ha senso adattare la regia visuale già riuscita della Practice.

| Fase | Deliverable | Non incluso deliberatamente |
|---|---|---|
| **A. Contratto e persistenza** | Schema `game_state`, action log, versionamento, snapshot pubblico/privato, test unitari di transizione. | Nuove animazioni e nuovi elementi sociali. |
| **B. Azioni fondamentali** | Pesca tallone/pozzo, apertura, attacco meld, scarto, rotazione turno, timer autorevole. | Tornei automatici e spettatori. |
| **C. Obiettivi e chiusura** | Pozzetto, Burraco, sostituzioni, chiusura e punteggio finale multiplayer. | Reputazione e rematch. |
| **D. Esperienza tavolo** | Regia turni, timeline, obiettivi, stati di rete, accessibilità e mobile QA. | Copia della coreografia o dell’interfaccia osservata. |
| **E. Ecosistema** | Rematch, tornei da risultati reali, Club challenge e notifiche granulari. | Funzionalità che richiedano connessioni persistenti non compatibili con Autoscale. |

## Misure di successo

Il miglioramento va considerato concluso quando una partita privata 2v2 può essere creata, riempita, giocata fino alla chiusura e riaperta dopo un refresh; ogni azione viene validata lato server; nessun giocatore vede carte riservate; il timer non è aggirabile; punteggio e statistiche derivano da una partita persistita; desktop, mobile e tastiera superano la QA prevista.

## Decisione proposta

La prossima attività di sviluppo consigliata è **la Fase A: contratto e persistenza del multiplayer Classic Pairs**. È la scelta che trasforma Tavolo 40 da un insieme già ricco di superfici in una piattaforma di gioco competitiva e credibile.

## Stato di avanzamento — Fase A completata

La Fase A è ora implementata. Ogni nuova partita 2v2 avviata crea uno snapshot `schemaVersion: 1` in `game_states`; la sala riceve un riepilogo pubblico e solo la mano del posto autenticato. Il server accetta le otto azioni previste dal contratto, verifica posto, turno e versione attesa, registra `actionId` e fornisce un esito idempotente per richieste duplicate. La sala è stata collegata alla mano privata con polling, stato di sincronizzazione, pescata dal tallone/raccolta scarti e scarto controllato.

| Incremento successivo | Focus | Risultato osservabile |
|---|---|---|
| **B. Gioco di combinazioni** | Apertura, attacco a meld e sostituzione di matte nella sala multiplayer. | Il giocatore può completare l’intera fase di gioco, non solo pescare e scartare. |
| **C. Obiettivi di squadra** | Presa pozzetto, Burraco pulito/sporco e indicatori di chiusura. | La partita rende visibili e applica tutti i requisiti della mano. |
| **D. Chiusura e risultato** | Chiusura autorevole, calcolo punteggi, statistiche e rematch. | Una partita 2v2 termina senza inserimento manuale dei punteggi. |
| **E. Consolidamento competitivo** | Timeout server-side, resilienza di concorrenza e QA reale a quattro profili. | Un tavolo pubblico o privato è pronto per l’uso continuativo. |

## Riferimenti

[1] [Analisi funzionale del video di una mano](/home/ubuntu/tavolo-40/VIDEO_FLOW_ANALYSIS.md)  
[2] [Backlog di adattamento originale](/home/ubuntu/tavolo-40/ADAPTATION_BACKLOG.md)
