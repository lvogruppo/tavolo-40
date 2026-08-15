# Design system — Tavolo 40

## Direzione creativa

Tavolo 40 adotta un’identità editoriale da tavolo da gioco contemporaneo: **verde bosco**, pergamena calda e un accento rame. La direzione evita volutamente segni, asset o layout del prodotto di riferimento analizzato; logo, microcopy, palette applicata e componenti sono originali del progetto.

| Elemento | Regola | Applicazione |
| --- | --- | --- |
| Colore base | `#f4f0e8` pergamena; `#173a36` verde bosco; `#b87546` rame | Fondi, superfici gioco, CTA e focus visibile |
| Tipografia | DM Sans per interfaccia, Playfair Display per titoli, DM Mono per dati e meta-informazioni | Gerarchia tra prodotto, tavolo e statistiche |
| Spaziatura | Multipli compatti di 4/8 px, sezioni desktop 10vw e mobile 5–7vw | Griglie, pannelli e layout responsive |
| Superfici | Bordi sottili, ombre morbide e pannelli carta/feltro | Profilo, Community, tavoli e inviti |
| Interazioni | Pressione rapida, focus rame, transizioni brevi e riduzione motion | CTA, form, schede, comandi lingua |
| Mobile | Griglie a una colonna, controlli a larghezza disponibile e dock compatto | Lobby, sala tavolo, inviti, Community e profilo |

## Stati del componente

I componenti espongono stati di caricamento, assenza dati, errore o accesso richiesto senza usare record dimostrativi: i messaggi descrivono lobby vuota, nessun Club, nessun torneo, storico assente, invito non valido e sala non disponibile. I pulsanti mantengono disabilitazione esplicita durante le mutazioni e il focus resta sempre visibile alla tastiera.

## Responsività e movimento

I breakpoint rendono a colonna singola i tavoli, le chat e le griglie Community sui dispositivi stretti. La media query `prefers-reduced-motion: reduce` riduce animazioni, transizioni e scroll animato in tutta l’app.
