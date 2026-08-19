# QA — Multiplayer Classic Pairs, incremento B

## Risultato della verifica

La compilazione TypeScript è pulita. La suite Vitest ha superato **24 file e 96 test**. La copertura aggiunta verifica l’apertura autorevole di una combinazione, l’attacco successivo allo stesso meld, la rotazione di turno al timeout e la nuova deadline; restano attivi anche i test di riservatezza snapshot, idempotenza, turno non autorizzato e riallineamento dopo refresh introdotti nella Fase A. Sono inoltre verificati il collegamento del match al tavolo con capitani nelle squadre assegnate e la propagazione automatica del vincitore al round seguente.

Il timeout è compatibile con Autoscale perché viene riconciliato dal backend su lettura della sala, azione di gioco o richiesta spettatore: non dipende da un processo in memoria o da una connessione persistente. Alla scadenza, il motore pesca se necessario, scarta la carta dal valore minore e trasferisce il turno con una nuova deadline.

## Limite della verifica visuale

Non è stato popolato artificialmente un tavolo con quattro profili. I controlli sala per selezione multipla, apertura, attacco e pozzetto sono integrati e tipizzati, mentre una QA browser end-to-end della partita richiede quattro accessi reali. La vista `/watch/:tableId` è limitata ai tavoli pubblici attivi e riceve esclusivamente lo snapshot pubblico.

Il bracket automatico si attiva solo dopo che l’organizzatore collega un match pronto a un tavolo attivo e il motore conclude validamente la mano. Il collegamento richiede che i capitani delle due partecipanti occupino le rispettive squadre al tavolo; il vecchio inserimento manuale del vincitore resta disponibile soltanto per match non collegati.
