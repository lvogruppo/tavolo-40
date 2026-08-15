# Tavolo 40 — Memoria di progetto

- Il progetto usa il template React 19, Express, tRPC, Drizzle e autenticazione Manus; database, backend e utenti sono già disponibili.
- L’implementazione usa un tavolo 2D accessibile basato su DOM e TypeScript, non una copia visuale o funzionale del sito esterno indicato come ispirazione.
- La variante iniziale è Classic Pairs 2v2; pozzetto, burraco pulito/sporco e punteggi di riferimento sono registrati in `RESEARCH.md`.
- L’esperienza sarà localizzata sin dal primo rilascio in italiano, inglese, spagnolo e portoghese.
- L’asset visivo non va inserito nel repository: la risorsa generata è servita da `/manus-storage/`.
- Per qualsiasi schema persistente, aggiornare prima `drizzle/schema.ts`, generare la migrazione e applicare il relativo SQL con lo strumento di database.
- Prima della consegna, eseguire test unitari e verificare viste desktop e mobile tramite screenshot; i mock di chat e utenti devono essere dichiarati come dati dimostrativi e non devono apparire come recensioni o testimonianze.

