# QA — Multiplayer Classic Pairs, Fase A

## Verifiche concluse

La compilazione TypeScript è pulita. La suite Vitest ha superato **24 file e 92 test**, inclusi i nuovi casi su snapshot pubblico e privato, transizione di pescata condivisa, autorizzazione della procedura multiplayer, turno non autorizzato, restituzione idempotente di un `actionId` già elaborato e riallineamento dopo refresh alla versione persistita più recente.

La verifica visuale della sala con un ID inesistente ha confermato l’assenza di errori di rendering. Il server restituisce correttamente l’errore di tavolo non trovato; la gestione dell’errore è stata esplicitata nella pagina per evitare di trattare l’assenza di dati come partita valida.

## Limite della verifica manuale

Non è stato creato un tavolo di prova popolato artificialmente da quattro profili, per non introdurre partecipanti o dati fittizi. La visualizzazione della mano privata e le azioni pesca/scarto su un tavolo realmente pieno sono quindi coperte dai test automatici e dal codice di sala, ma richiedono una sessione reale a quattro giocatori per una QA browser end-to-end.
