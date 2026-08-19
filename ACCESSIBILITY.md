# Verifica di accessibilità

## Misure implementate

Tavolo 40 usa controlli nativi per pulsanti, campi, select e navigazione. I collegamenti e i comandi mostrano un focus visibile ad alto contrasto mediante `:focus-visible`; l’interfaccia rispetta inoltre `prefers-reduced-motion: reduce`, eliminando durate di transizione, animazioni e scorrimento animato non essenziali.

| Area | Verifica | Esito |
| --- | --- | --- |
| Navigazione da tastiera | Link, CTA, selettori lingua, controlli di gioco, form, chat e azioni Club/Torneo sono elementi nativi raggiungibili con Tab. | Implementato |
| Focus visibile | Outline rame su pulsanti, link e select; offset di 4 px per non confondersi con i bordi. | Implementato |
| Movimento ridotto | Media query globale che riduce animazioni, transizioni e scroll animato. | Implementato |
| Stati dinamici | Messaggi di gioco e risposte di mutazione usano aree `role="status"`/`aria-live` dove necessario. | Implementato |
| Stati vuoti | Lobby, Club, tornei, chat, badge e storico descrivono la condizione reale senza dati fittizi. | Implementato |
| Mobile | Verificate le viste principali di profilo, invito e tavolo practice su viewport smartphone. | Implementato |

## Stato di errore verificato

Il percorso `/invite/invito-non-valido-000000000000` è stato verificato su viewport mobile **375 × 812**. Mostra una scheda leggibile di invito scaduto/non valido, spiega l’azione possibile e fornisce il collegamento “Browse public tables”; il comando universale per profilo e lingua rimane raggiungibile senza coprire la CTA.

## Evidenza della revisione visuale corrente

| Controllo | Evidenza raccolta | Esito |
| --- | --- | --- |
| Layout desktop | Acquisite schermate a 1280 × 720 delle route radice, Regole, Classifica, Lobby, Community, Profilo e invito non valido. Nella sessione corrente, il gate di onboarding reindirizza le aree protette al profilo: il comportamento è coerente con il flusso previsto. | Nessuna sovrapposizione o taglio rilevato nella schermata di onboarding e nella pagina invito. |
| Layout mobile | Acquisite schermate a 375 × 812 per radice, profilo e invito non valido. Le metriche, i badge e lo storico si dispongono verticalmente; la CTA dell’invito resta leggibile e operabile. | Conforme alla resa mobile prevista per le superfici visualizzate. |
| Focus e movimento | Scansione statica di `focus-visible` e `prefers-reduced-motion` nei fogli e componenti dell’interfaccia. | Sono presenti indicatori di focus e regole per la riduzione del movimento. |
| Stati vuoti ed errore | Verificati visivamente lo storico e i badge vuoti del profilo, oltre all’invito non valido. I messaggi dinamici Club e torneo usano fallback localizzati. | Nessun dato fittizio o testo tecnico del backend è mostrato nelle superfici controllate. |
| Selettore lingua pubblico | Cambio interattivo eseguito nella landing fra IT, EN, ES e PT; eseguito anche su invito non valido e lobby. Titoli, CTA, preview del tavolo, stato invito e stato vuoto della lobby si aggiornano senza ricariche o sovrapposizioni visibili. | Verificato per le superfici pubbliche. |
| UtilityDock autenticato | In un profilo autenticato ma ancora in onboarding, il cambio tramite UtilityDock da italiano a spagnolo ha aggiornato intestazioni, CTA, stati vuoti e le etichette accessibili di nickname, biografia e avatar. La lingua italiana è stata ripristinata al termine della verifica. | Verificato nel profilo; per Community è necessario completare l’onboarding senza usare dati fittizi. |
| Community autenticata | Dopo il completamento del profilo reale, il cambio tramite UtilityDock da italiano a spagnolo ha aggiornato titolo, navigazione, tab Club/Tornei/Chat, CTA e gli stati vuoti dell’area Community. La lingua italiana è stata ripristinata al termine della prova. | Verificato. |
| Profilo mobile autenticato | Acquisita schermata completa a 375 × 812 del profilo in onboarding. I campi, i quattro avatar, il selettore lingua e il comando di salvataggio restano leggibili; statistiche, badge e storico vuoto si impilano senza sovrapposizioni. | Verificato. |
| Tastiera nel tavolo practice | Avanzamento con Tab verificato nella navigazione e nei controlli iniziali del tavolo; il focus resta visibile su home, Regole e Reimposta senza attivare azioni di gioco. | Verificato senza modificare lo stato della mano. |

> La revisione non sostituisce una prova end-to-end autenticata con quattro giocatori reali. I flussi Club, torneo, lobby e sala tavolo richiedono un profilo completato e dati reali, quindi restano soggetti al collaudo operativo indicato qui sotto.

## Esclusioni dal perimetro di prodotto

La scansione ha rilevato alcune etichette tecniche in `DashboardLayout` e `ComponentShowcase`, componenti ereditati dal template. Il router attivo di Tavolo 40 registra esclusivamente Home, Practice, Lobby, sala tavolo, invito, Community, Regole, Profilo, Classifica e pagina 404; i due componenti del template non sono quindi raggiungibili nell’esperienza di prodotto.

## Scansione finale delle superfici attive

| Superficie | Esito della verifica | Note |
| --- | --- | --- |
| Landing | Verificata interattivamente in IT, EN, ES e PT. | Navigazione, CTA, preview e doppio selettore lingua leggibili. |
| Lobby | Verificata autenticata con stato vuoto e selettore lingua. | Le azioni che creano una coda o un tavolo non sono state avviate per non modificare dati reali. |
| Invito non valido | Verificato in italiano e inglese. | Stato scaduto, CTA e UtilityDock raggiungibili. |
| Profilo | Verificato autenticato, desktop e mobile. | Salvataggio invariato confermato con esito visibile; stati vuoti leggibili. |
| Community | Verificata autenticata in italiano e spagnolo. | Tab, CTA e stati vuoti Club/Tornei/Chat aggiornano correttamente la lingua. |
| Regole e classifica | Verificate autenticate. | Contenuto, CTA e UtilityDock restano leggibili e raggiungibili. |
| Practice | Verificata autenticata sul campo 2v2 a pieno schermo, desktop e mobile. | Partner in alto, avversari ai lati, mano inferiore e pile centrali restano leggibili. Dopo il ridisegno sono stati rieseguiti nel browser pesca, selezione della mano, apertura della scala 3-4-5 di fiori, attacco del 6 di fiori, scarto e ritorno del turno dopo le tre IA; un controllo con Tab ha confermato il focus visibile. I target centrali e inferiori non risultano ostruiti. |
| 404 | Verificata visivamente. | Messaggio e ritorno alla home disponibili. |
| Sala tavolo 2v2 | Verificata con un tavolo privato temporaneo autorizzato. | Stato 1/4, quattro posti, chat, navigazione e UtilityDock restano leggibili; il cambio IT/EN aggiorna la stanza e l’italiano è stato ripristinato. |
| Aree Club | Verificate con un Club temporaneo autorizzato. | Elenco, posto proprietario, classifica, sfide senza proposte e chat Club vuota risultano leggibili e senza feedback tecnici. |
| Gestione Club | Verificata tecnicamente in quattro lingue e visivamente nel caso del solo proprietario. | Il ruolo proprietario visualizza il proprio posto senza un’uscita o un trasferimento ingannevole quando manca un altro membro. I messaggi di successo e fallimento per uscita, ruolo e proprietà sono centralizzati in `clubLocale`, verificati dalla suite automatica; i casi backend di successo e permesso negato sono coperti senza creare un secondo account fittizio. |

> **Limite controllato della verifica Club.** Le azioni di cambio ruolo, trasferimento proprietà e uscita come membro richiedono almeno due profili autenticati. L’utente ha confermato di non poter creare un secondo accesso; per non inserire identità artificiali o modificare account di terzi, la verifica visuale si è limitata al guardrail del proprietario singolo. I casi di successo, fallimento e autorizzazione dei flussi multi-membro restano coperti dalle suite backend `clubFlows.test.ts` e `clubPermissions.test.ts`, mentre i testi mostrati all’utente sono coperti da `clubLocale.test.ts` nelle quattro lingue.

> **Limite della prova mobile interattiva.** Il campo full-screen è stato acquisito a 390 × 844 e i suoi controlli risultano raggiungibili secondo le regole CSS responsive. Il browser di verifica non consente di simulare tocchi in una viewport mobile separata dalla sessione desktop; per questo pesca, attacco e scarto sono stati esercitati nella sessione browser desktop e coperti anche dalle regressioni del motore. Prima di un rilascio pubblico resta raccomandata una prova manuale su dispositivo fisico.

> **Dinamiche Practice.** Dopo l’aggiunta del timer, il browser ha confermato countdown, pescata, passaggio automatico allo scadere con successivo ciclo IA e ritorno del turno all’utente. È stata inoltre esercitata una sequenza manuale completa: pescata, selezione di una carta, scarto, aggiornamento della pila, stato “sta pensando” dell’IA e avanzamento del turno. La QA browser automatizzata ha percorso senza focus programmatico `Tab × 4 → Enter → Tab × 4 → Enter → Shift+Tab → Space`, verificando nell’ordine Pesca carta, una carta della mano e Scarta. Il flusso automatico di scarto allo zero è coperto dai test `practiceDynamics.test.ts` per fase pesca e gioco. L’ispezione delle regole CSS attive conferma che `prefers-reduced-motion: reduce` azzera durata e iterazione di animazioni e transizioni, includendo gli effetti di carte, timer e posti giocatore.

> **Durata turno configurabile.** Le impostazioni Practice espongono un selettore nativo accessibile con quattro durate: 30, 45, 60 e 90 secondi. Nel browser sono state provate le due estremità: 90 secondi visualizza `01:29` dopo il primo tick e 30 secondi `00:29`; in entrambi i casi la modifica riavvia il countdown del turno corrente. Il formato minuto:secondo e le opzioni sono coperti dai test della dinamica.

> **Impostazioni da tastiera e movimento ridotto.** La QA browser eseguita con preferenza `reduce` ha percorso `Tab × 3 → Enter → Tab × 2 → ArrowDown`: ha aperto Impostazioni, raggiunto il selettore nativo e cambiato la durata a 90 secondi, aggiornando il countdown a `01:30`. La verifica delle regole calcolate conferma che pannello e controlli ereditano durate di animazione e transizione di massimo 0,01 ms con movimento ridotto.

> **Scelta tallone/pozzo nella Practice.** Il turno inizia ora nello stato localizzato “Scelta pesca”: il tallone è attivo, mentre il pozzo degli scarti resta disabilitato con una spiegazione fino a quando non contiene almeno due carte. Sono stati esercitati nel browser un turno `tallone → gioco → scarto`, i tre turni IA e una raccolta del pozzo. La mano estesa usa ora una striscia orizzontale scorrevole, senza carte fuori dal target cliccabile. La QA browser ripetibile `practice-discard-pile-qa.mjs` conferma l’intero ciclo `tallone → scarto → IA → raccolta pozzo → scarto`, la pila vuota e il passaggio del turno senza errori UI.

> **Mano e combinazioni Practice.** La mano può essere ordinata per seme, valore o manualmente: trascinamento desktop e controlli “Sposta a sinistra/destra” offrono la stessa operazione anche senza puntatore. Un’anteprima localizzata identifica scala/tris validi prima dell’apertura, l’attacco valido o bloccato alla combinazione bersaglio e i requisiti per la chiusura. La QA `practice-hand-tools-qa.mjs` verifica scala valida, riordino manuale e messaggio di chiusura bloccata; `practice-burraco-qa.mjs` apre una scala di sette carte e conferma l’etichetta Burraco visibile; `practice-attach-preview-qa.mjs` verifica il ciclo selezione bersaglio → anteprima valida → attacco → anteprima bloccata. Le carte visualizzate dentro un meld sono ora elementi non interattivi, evitando controlli annidati.

> **Regole private.** La lobby mostra un configuratore separato per tavoli privati; il creatore può impostare durata turno, chat e scadenza del link prima dell’avvio. Sul tavolo privato di verifica sono state salvate durata 90 secondi e chat disabilitata: il riepilogo si è aggiornato, il composer è scomparso e il salvataggio è poi stato ripristinato a 60 secondi con chat abilitata. Una nuova creazione privata ha confermato in lobby il link di invito e il riepilogo read-only delle regole effettive. La sala e il link invito mostrano lo stesso riepilogo localizzato. Le suite automatiche coprono valori ammessi, autorizzazione creatore, non-host, tavolo avviato, esclusione dai tavoli pubblici e preservazione delle regole all’avvio della partita 2v2.

> **Metadati, timer e link rigenerato.** Il creatore ha salvato nome e descrizione nel tavolo temporaneo: entrambi compaiono in sala e nel nuovo invito. Il link rigenerato ha prodotto un token diverso; il collegamento precedente è stato verificato come scaduto, mentre il nuovo mostra correttamente metadati e regole. La lobby host-only espone ora il link corrente in chiaro, l’accesso alla sala e la copia del token; la verifica desktop autenticata ha mostrato due link distinti e i relativi comandi copia. La QA Playwright mobile applicativa ha simulato le risposte `auth.me` e `tables.myPrivate`, rendendo la stessa lista React popolata a 390 × 844: ha confermato `text-overflow: ellipsis` dell’URL e una larghezza scheda di 309 px senza sovrapposizione con le azioni. Lo stato autorevole all’avvio 2v2 include durata, inizio e scadenza del turno; la resa visiva del countdown richiede quattro partecipanti reali ed è coperta nel frattempo dalle regressioni dello stato di avvio.

> **Archiviazione privata.** Il creatore può archiviare esclusivamente un tavolo privato inattivo. La sala presenta una conferma accessibile, quindi conserva il riepilogo storico e blocca editor e chat. Nel tavolo temporaneo autorizzato, la conferma ha portato allo stato “Tavolo privato archiviato”; il link invito corrente è stato poi verificato come scaduto. I test backend rifiutano non-host, tavoli pubblici e tavoli già avviati.

> **Archiviazione dalla lobby e storico.** Un secondo tavolo temporaneo è stato archiviato dalla lobby: la conferma localizzata ha rimosso immediatamente la scheda host-only e mostrato il feedback “Tavolo privato archiviato”. Il record resta presente nel database con modalità `private_2v2`, stato `cancelled`, `finishedAt` valorizzato e token invito nullo; il collegamento precedente non può quindi riaprire il tavolo né esporre operazioni attive.

> **QA conferma lobby.** Su un ulteriore tavolo temporaneo, la conferma di archiviazione è stata aperta e annullata, mantenendo scheda e link disponibili; una seconda conferma ha archiviato il tavolo. La lobby ha mostrato il feedback localizzato, rimosso la scheda host-only e cancellato anche il pannello “Invito privato pronto”, evitando di esporre un URL ormai invalidato.
| Matchmaking pubblico | Verificato con il profilo autorizzato dopo la creazione di un tavolo privato. | La ricerca rapida apre la coda pubblica al posto di riaprire il tavolo privato; l’uscita dalla coda ripristina lo stato iniziale. Il ramo di riempimento con quattro giocatori, che richiederebbe tre account reali aggiuntivi, è coperto dal test backend con assegnazione north/east/south/west e svuotamento della coda. |

## Controlli da svolgere prima di un rilascio pubblico

Prima della pubblicazione è opportuno eseguire una verifica manuale con lettore di schermo su Safari/iOS e Chrome/Android, un controllo automatico con axe e test end-to-end autenticati su inviti, sala tavolo, chat, Club e tornei. Questi controlli richiedono account e tavoli reali e non vengono simulati nel progetto.
