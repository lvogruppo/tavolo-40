# QA — Ripristino tavoli privati

## Verifica eseguita

Il 19 agosto 2026 è stata verificata la compilazione TypeScript e l’intera suite Vitest: **22 file di test e 86 test superati**. I test dei flussi privati includono il ripristino autorizzato, il divieto per non-host e per tavoli non archiviati, la generazione di un nuovo token e la creazione delle notifiche per i partecipanti identificati.

La verifica visuale desktop del profilo autenticato conferma la resa delle nuove schede **Tavoli archiviati** e **Avvisi tavolo**, inclusi gli stati vuoti, senza sovrapposizioni. Un ID tavolo inesistente continua a mostrare correttamente lo stato di indisponibilità.

## Limite della verifica manuale

Nel profilo di verifica non era presente un tavolo già archiviato; quindi l’azione reale di ripristino e la lista di avvisi con dati persistenti sono coperte dai test backend e dall’interfaccia implementata, ma non sono state attivate manualmente con dati artificiali. Le notifiche possono essere inviate solo a utenti identificati che risultano partecipanti del tavolo: un link anonimo condiviso fuori piattaforma non permette di conoscere il destinatario.
