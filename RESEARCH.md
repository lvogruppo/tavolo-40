# Ricerca su regole e perimetro del prodotto

## Fonti consultate

| Fonte | URL | Utilizzo nel progetto |
| --- | --- | --- |
| Fedibur — Regolamento ed Etica di Gara | https://www.fedibur.com/index.php?menu=10 | Riferimento di base per la variante italiana a coppie, il flusso della mano e i valori di punteggio. |
| Fibur — Documenti | https://www.fibur.it/documenti.aspx | Fonte federale consultata per verificare la disponibilità di ulteriore documentazione regolamentare. |

## Variante iniziale da implementare

La prima variante disponibile sarà **Burraco classico a coppie 2 contro 2**, regolato in modo esplicito all’interno dell’app e selezionabile come “Classic Pairs”. Questa scelta evita di presentare una variante nazionale come una regola universale e consente di aggiungere in futuro modalità regionali senza alterare le partite esistenti.

Il tavolo utilizzerà un mazzo da 108 carte, derivato da due mazzi francesi completi con quattro jolly. Ogni giocatore riceve 11 carte, sono predisposti due pozzetti da 11 carte, una carta apre il monte degli scarti e il tallone iniziale contiene 41 carte.

| Area del motore | Regola da applicare nella variante Classic Pairs |
| --- | --- |
| Turno | Il giocatore pesca una carta dal tallone oppure raccoglie integralmente il monte degli scarti; può calare e attaccare, quindi termina normalmente con uno scarto. |
| Giochi validi | Sequenze dello stesso seme e combinazioni di stesso valore, entrambe da almeno tre carte; gestione delle matte secondo le condizioni della variante. |
| Pozzetto | La coppia ottiene il pozzetto quando un giocatore esaurisce la mano; il passaggio può essere immediato senza scarto oppure al turno successivo dopo scarto. |
| Burraco | Almeno sette carte. Il classificatore distingue burraco pulito e sporco in base all’uso delle matte; una pinella nello stesso seme e nella posizione naturale del 2 resta pulita in una sequenza. |
| Chiusura | Richiede pozzetto già preso, almeno un burraco e l’esaurimento della mano con scarto finale non matta. |
| Punteggio | Chiusura +100; burraco pulito +200; burraco sporco +100; jolly 30; pinella 20; asso 15; figure e 8–10 10; 3–7 5; pozzetto non preso −100. Le carte calate sono positive e le carte residue negative. |

## Regolamento operativo Classic Pairs

L’app implementerà una **apertura libera**, senza una soglia minima di punteggio per il primo calo: dopo avere pescato o raccolto gli scarti, il giocatore può aprire uno o più nuovi giochi validi e può anche attaccare alle combinazioni della propria squadra. Un gioco nuovo deve contenere almeno tre carte. La sequenza è una scala contigua dello stesso seme; il tris è una combinazione di carte dello stesso valore. Due sequenze uguali possono coesistere, mentre una seconda combinazione dello stesso valore non può essere aperta se esiste già un tris della squadra a cui le carte possono essere attaccate.

| Caso | Regola applicata dal validatore | Esempio verificabile |
| --- | --- | --- |
| Sequenza naturale | Almeno tre carte consecutive dello stesso seme; l’asso può essere collegato al 2 oppure al re, ma non attraversare i due estremi nella stessa sequenza. | `4♥ 5♥ 6♥` è valida; `Q♥ K♥ A♥ 2♥` non è valida. |
| Combinazione naturale | Almeno tre carte dello stesso valore; il limite fisico è dato dalle carte dei due mazzi. | `8♣ 8♦ 8♠` è valida. |
| Matta | Jolly e pinella (2) agiscono da matta, con al massimo una matta per meld salvo l’eccezione della pinella naturale nella sequenza del suo seme. | `7♣ Jolly 9♣` è una sequenza sporca; `2♥ 3♥ 4♥` è sequenza pulita se il 2♥ è posto come carta naturale. |
| Limiti | Una sequenza può arrivare a 13 carte naturali più l’eventuale matta; una combinazione può contenere fino a nove carte inclusa l’eventuale matta. Non sono ammessi meld formati solo da matte. | `Jolly 2♦ 2♠` è rifiutato. |
| Sostituzione | Una matta in un gioco può essere sostituita dalla carta naturale che rappresenta; la matta resta nel medesimo meld e può essere ricollocata solo in una posizione ancora valida. | In `5♠ 6♠ Jolly 8♠`, l’aggiunta di `7♠` libera il jolly, da riposizionare nel meld in una posizione regolare. |
| Raccolta scarti | Il giocatore raccoglie sempre l’intero monte degli scarti. Se il monte contiene una sola carta, essa non può essere subito riscattata come scarto, salvo il caso in cui il giocatore mostri di possedere l’identica carta prevista dalla variante. | Scarti `K♦, 3♣, 8♥`: raccogliendo, il giocatore acquisisce tutte e tre le carte e poi effettua un nuovo scarto. |
| Pozzetto al volo | Quando un giocatore usa o attacca tutte le carte della mano senza scartare, prende il pozzetto e può continuare l’azione con la nuova mano. Se termina con uno scarto, prende il pozzetto e lo usa al turno successivo. | Con due carte entrambe calate, il giocatore prende il pozzetto immediatamente; con una carta scartata, il pozzetto resta coperto fino al turno seguente. |
| Chiusura | Per chiudere, la squadra deve aver preso il pozzetto e realizzato almeno un burraco; l’ultima carta viene normalmente scartata e non può essere una matta. | Una mano priva di carte dopo uno scarto `Jolly` non chiude; lo stesso stato con scarto `9♦` chiude se gli altri requisiti sono rispettati. |

Il classificatore assegna “pulito” a una sequenza senza matte oppure con la pinella dello stesso seme usata naturalmente come 2; assegna “sporco” a ogni meld che utilizza un jolly o una pinella come sostituto. Una combinazione che abbia usato una matta resta sporca anche se raggiunge sette carte. Il sistema esporrà questi criteri nell’interfaccia della pagina Regole e bloccherà l’azione prima che lo stato non conforme arrivi in partita.

## Decisioni di originalità

Tavolo 40 userà un nome, una palette, un logo, testi, icone, layout, asset illustrativi e microcopy **creati da zero**. Il sito citato dall’utente è utilizzato esclusivamente come ispirazione funzionale ad alto livello; non saranno riutilizzati marchi, schermate, immagini, testi, suoni, URL, database, né elementi distintivi dell’interfaccia.

La piattaforma includerà una pagina “Regole” e presenterà il regolamento come variante dell’app, con attribuzione alla fonte consultata nella documentazione interna. Prima del rilascio commerciale, dovrà essere previsto un controllo legale indipendente delle denominazioni, della disciplina dei tornei, del regolamento pubblicato e dei requisiti di privacy per i mercati target.

## Analisi statica del pacchetto di riferimento fornito dall’utente

L’eseguibile ricevuto è stato ispezionato **senza mai avviarlo**. L’analisi ha identificato un installer Windows Inno Setup che contiene un client Unity desktop; sono stati consultati soltanto metadati PE, manifesto, elenco dei file installati, configurazioni testuali e un catalogo privato di texture. Non sono stati decompilati né riutilizzati codice, database, testi, audio, modelli, immagini, loghi o altri asset del riferimento.

| Riscontro tecnico | Interpretazione ammessa | Decisione per Tavolo 40 |
| --- | --- | --- |
| Client desktop Unity con moduli UI e rete | Il prodotto di riferimento è un’applicazione interattiva con interfaccia di gioco dedicata. | Tavolo 40 resta una web app responsive, con un’architettura separata e idonea a una futura app mobile. |
| Presenza di una schermata di accesso e di un controllo impostazioni tra le poche texture individuate | Un percorso iniziale breve e una configurazione facilmente raggiungibile sono pattern UX generici. | Mantenere la CTA primaria, onboarding profilo e selettore lingua/accessibilità compatti nell’header, con componenti originali. |
| Poche texture di sistema e asset visivi riconoscibili | L’identità del riferimento è fortemente dipendente da propri asset e trattamento grafico. | Non riutilizzare colori, pulsanti circolari, immagini, testi, layout o linguaggio visivo individuato; la direzione editoriale verde bosco/pergamena di Tavolo 40 rimane indipendente. |
| File Unity per gestione UI, localizzazione e richieste web | Le aree attese in un gioco sociale includono impostazioni, localizzazione e contenuti online. | Priorità a localizzazione IT/EN/ES/PT, profilo, lobby, inviti, Club, tornei e sicurezza delle chat già previste nel backlog. |

> L’unico apprendimento trasferito è di natura **astratta**: una piattaforma di carte sociale beneficia di una prima azione chiara, impostazioni subito raggiungibili e separazione tra gioco, community e account. Tavolo 40 implementerà questi principi con un design system, testi, asset, logica e flussi propri.

## Analisi della pagina pubblica indicata dall’utente

Fonte consultata il 15 agosto 2026: [pagina pubblica del concorrente](https://www.burracoepinelle.com/burrachi_pinelle/). Sono stati rilevati esclusivamente concetti funzionali e di posizionamento; **non** vengono riutilizzati nome, testo promozionale, marchi, grafica, palette, navigazione laterale, asset, valutazioni o certificazioni esibiti nella pagina.

| Osservazione pubblica | Pattern astratto trasferibile | Decisione originale per Tavolo 40 |
| --- | --- | --- |
| La proposta evidenzia subito accesso, registrazione e avvio del gioco | Una pagina di gioco sociale beneficia di un percorso d’ingresso corto e di CTA distinte. | Tavolo 40 mantiene CTA separate di registrazione/accesso, onboarding obbligatorio e scelta tra pratica, lobby e inviti; non replica etichette, layout o linguaggio del riferimento. |
| La pagina presenta gioco contro computer, gioco con amici, Club e tornei | Il prodotto è più comprensibile quando gioco individuale e comunità sono esposti come aree complementari. | Le aree Practice, Lobby, Community, Club e Tornei restano sezioni autonome della navigazione, con architettura, microcopy e visual design originali. |
| È presente un richiamo alla casualità del gioco | Nei giochi competitivi la fiducia sulla correttezza è una necessità di prodotto, non una scelta di stile. | Tavolo 40 privilegia stato server-side, validazione deterministica del motore e documentazione delle regole. Eventuali audit o certificazioni esterne saranno valutati solo in una futura fase legale e tecnica indipendente. |
| Sono richiamati inviti e community | Gli inviti condivisibili e una community moderabile riducono l’attrito nel gioco sociale. | Tavolo 40 usa link di invito propri, chat autorizzate, Club, sfide e tornei con dati persistenti e nessun contenuto utente fittizio. |

> Gli apprendimenti della fonte sono limitati a struttura del prodotto e bisogni utente generici. Tavolo 40 non replica la presentazione, i claim, l’aspetto grafico o gli elementi distintivi della pagina analizzata.

La pagina Regole di Tavolo 40 è stata quindi verificata nella preview pubblica: la sezione originale “Fiducia al tavolo” presenta in modo leggibile validazione del motore, persistenza dei dati e comportamento di aggiornamento Autoscale, senza claim di certificazione o richiami grafici alla fonte analizzata.
