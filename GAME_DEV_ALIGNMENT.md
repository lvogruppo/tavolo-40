# Confronto con la skill Game Dev

## Sintesi decisionale

Tavolo 40 è già allineato alla parte più importante del metodo **game-dev**: le regole sono esplicite, i rischi principali sono isolati nel piano, il gameplay vive in moduli TypeScript e la verifica combina test, anteprima e pubblicazione WebDev. La differenza centrale è intenzionale: la skill usa Babylon.js per giochi con mondo, camera e simulazione grafica; Tavolo 40 è un gioco di carte 2D, multiplayer e accessibile. Per questo il tavolo deve restare **DOM-first** e non va migrato a canvas 3D solo per aderire alla skill.

> Per Tavolo 40, React è il tavolo e l’interfaccia di gioco; il motore TypeScript è l’autorità delle regole; il server tRPC è l’arbitro delle partite condivise.

| Area del metodo game-dev | Stato in Tavolo 40 | Decisione |
|---|---|---|
| Motore indipendente dalla UI | Le regole e le dinamiche di pratica sono in `client/src/game/`; le azioni multiplayer hanno contratti e validazione separati. | **Mantenere e rafforzare**. |
| Rischi isolati in `PLAN.md` | Il piano già copre determinismo delle regole, sincronizzazione multiplayer e progressione. | **Allineato**; aggiungere rischi di animazione multiplayer e resilienza dei turni. |
| Architettura per oggetti e stati espliciti | Fasi di gioco, turno, mani, pile, meld e risultato sono rappresentati in modo esplicito. | **Allineato**; non introdurre un ECS. |
| Visual target e manifest degli asset | Esistono direzione artistica e un riferimento esterno in `ASSETS.md`. | **Parziale**; estendere il manifest a carte, dorsi, texture, icone e stato/licenza. |
| Canvas Babylon a schermo intero | Non presente; il tavolo usa React/DOM, controlli touch e tastiera. | **Non adottare** per il Burraco corrente. |
| Verifica visiva deterministica | Screenshot desktop/mobile e test sono già usati, ma manca una modalità demo ripetibile. | **Adottare** con scenari `?demo=practice` e `?demo=table`. |
| Input semantici | I comandi esistono, ma sono distribuiti nella UI della pratica. | **Rafforzare** con azioni semantiche, scorciatoie e focus coerente. |
| Pubblicazione WebDev | Il progetto è pubblicato con checkpoint WebDev. | **Allineato**. |

## Architettura raccomandata

Il principio della skill — separare rendering e regole — è già valido per Tavolo 40, ma il rendering corretto resta HTML/CSS/Framer Motion. Babylon.js apporterebbe valore in un gioco di esplorazione 3D, con telecamera, fisica o scena persistente; nel Burraco aumenterebbe invece il costo di accessibilità, gestione del focus, selezione delle carte e adattamento mobile, senza migliorare l’autorevolezza del multiplayer.

| Componente | Direzione consigliata |
|---|---|
| Motore regole | Conservare moduli TypeScript puri e testabili per variante, mazzo, meld, punteggio e transizioni di turno. |
| Multiplayer | Conservare stato autorevole sul server; le animazioni devono derivare soltanto da snapshot confermati e `stateVersion` crescente. |
| Tavolo | DOM responsivo con carte reali accessibili, comandi tastiera/touch, `aria-live` per lo stato e Framer Motion per il layout. |
| Motion | Aggiungere un `CardFlightLayer` soltanto per trasferimenti distanti e pubblici; non simulare carte avversarie o aggiornamenti mancati. |
| Input | Introdurre un piccolo livello di azioni semantiche: seleziona, deseleziona, pesca, raccogli, apri meld, attacca, scarta, annulla. |

## Priorità di adozione

La prima priorità è aggiungere due percorsi dimostrativi deterministici. `?demo=practice` deve eseguire una sequenza stabile di pesca, selezione, calata, scarto e cambio turno; `?demo=table` deve visualizzare uno snapshot multiplayer sicuro senza esporre carte private. Questo rende le verifiche visive ripetibili e consente di controllare animazioni, testo, layout mobile e stati limite senza dipendere da input manuale.

La seconda priorità è portare l’attuale modello di animazione nella sala multiplayer: ogni evento confermato deve produrre un cue descrittivo, con origine e destinazione soltanto quando i dati sono visibili al giocatore. L’animazione di una carta locale dal tallone, dagli scarti o verso un meld può usare un overlay leggero; per azioni altrui è sufficiente evidenziare il posto attivo, la pila pubblica o il meld.

La terza priorità è completare il manifest grafico. Ogni asset deve includere ruolo, dimensione, prompt o origine, URL `/manus-storage/`, schermate che lo usano e dichiarazione di originalità. La direzione attuale — feltro verde petrolio, noce, avorio e ottone — va mantenuta come linguaggio proprietario, senza derivazioni riconoscibili da giochi di terzi.

| Priorità | Intervento | Criterio di verifica |
|---|---|---|
| P0 | Modalità `?demo=practice` deterministica | Uno screenshot mostra una mano selezionata, una calata e uno scarto con testo leggibile; nessun errore console. |
| P0 | Stato motion confermato nella sala multiplayer | Ogni cue deriva da una `stateVersion` accettata; un salto di versione mostra sincronizzazione neutra, non una traiettoria inventata. |
| P1 | `CardFlightLayer` per azioni locali pubbliche | Pesca, raccolta scarti, calata e pozzetto usano solo `transform` e `opacity`, rispettando `prefers-reduced-motion`. |
| P1 | Input semantici e tastiera | Ogni azione del turno è raggiungibile senza puntatore e comunica l’esito al lettore di schermo. |
| P2 | Manifest asset completo | Nessun asset locale pesante; tutti gli elementi grafici di produzione hanno origine e URL di storage documentati. |

## Cosa non adottare ora

Non è consigliabile introdurre Babylon.js, un canvas fullscreen, modelli GLB o fisica 3D. Questi elementi soddisfano bene i requisiti di una scena 3D, ma non risolvono le priorità reali di Tavolo 40: correttezza delle regole, sincronizzazione, chiarezza delle mosse, accessibilità, affidabilità mobile e animazioni coerenti con dati multiplayer confermati.
