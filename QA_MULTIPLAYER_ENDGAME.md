# QA — Pozzetto, Burraco, matte e chiusura multiplayer

## Verifiche completate

La compilazione TypeScript è pulita. La suite Vitest ha superato **24 file e 98 test**. Le regressioni coprono la presa del pozzetto dopo una mano esaurita, l’apertura e il riconoscimento di Burraco, la sostituzione di una matta con restituzione della carta sostituita in mano, la chiusura con scarto finale non-matta e la persistenza del dettaglio di una chiusura derivata dal motore.

La chiusura è ammessa esclusivamente quando la squadra ha preso il pozzetto, possiede almeno un Burraco e il giocatore mantiene una sola carta naturale da scartare. Il backend calcola punteggio, bonus Burraco, penalità delle carte residue, stato del pozzetto e bonus chiusura dal motore; il risultato viene quindi usato per storico, statistiche, Club ed eventuale match torneo collegato.

## Limite della QA visuale

La sala contiene i controlli localizzati per obiettivi di squadra, presa pozzetto, selezione della matta nel meld, sostituzione e chiusura. La verifica browser end-to-end di una mano reale resta subordinata alla disponibilità di quattro accessi reali: non sono stati generati profili o partite artificiali per simulare giocatori.
