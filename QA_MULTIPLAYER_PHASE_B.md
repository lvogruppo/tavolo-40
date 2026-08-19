# QA — Multiplayer Classic Pairs, incremento B

## Risultato della verifica

La compilazione TypeScript è pulita. La suite Vitest ha superato **24 file e 94 test**. La copertura aggiunta verifica l’apertura autorevole di una combinazione, l’attacco successivo allo stesso meld, la rotazione di turno al timeout e la nuova deadline; restano attivi anche i test di riservatezza snapshot, idempotenza, turno non autorizzato e riallineamento dopo refresh introdotti nella Fase A.

Il timeout è compatibile con Autoscale perché viene riconciliato dal backend su lettura della sala, azione di gioco o richiesta spettatore: non dipende da un processo in memoria o da una connessione persistente. Alla scadenza, il motore pesca se necessario, scarta la carta dal valore minore e trasferisce il turno con una nuova deadline.

## Limite della verifica visuale

Non è stato popolato artificialmente un tavolo con quattro profili. I controlli sala per selezione multipla, apertura, attacco e pozzetto sono integrati e tipizzati, mentre una QA browser end-to-end della partita richiede quattro accessi reali. La vista `/watch/:tableId` è limitata ai tavoli pubblici attivi e riceve esclusivamente lo snapshot pubblico.
