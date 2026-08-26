# QA — Motion avanzata: scarti, pozzetto, matta e chiusura

## Verifiche completate

La compilazione TypeScript è pulita. La suite Vitest ha superato **25 file e 103 test**. Il motore dei cue verifica ora raccolta scarti, presa pozzetto e raggiungimento Burraco oltre a pesca, scarto, meld, turno, intento confermato e riallineamento in caso di versioni saltate.

La sala riceve cue separati per raccolta scarti, pozzetto, sostituzione matta, Burraco, chiusura e punteggio. La matta usa due animazioni contrapposte sulle sole superfici consentite: mano privata e meld di squadra. Il riepilogo finale usa esclusivamente `games.teamAScore`, `games.teamBScore` e l’eventuale dettaglio `finalState` prodotto dalla chiusura del motore.

## Responsive e accessibilità

La homepage è stata verificata a 375 px senza regressioni visive dopo gli stili aggiunti. Anche a questa larghezza, le nuove regole CSS mantengono il riepilogo in due pannelli leggibili. Con `prefers-reduced-motion`, ogni keyframe e transizione avanzata viene rimossa senza alterare pulsanti, focus o testo di stato.

## Limite di verifica

Il percorso di sala senza una partita reale rimane in stato di preparazione al momento della cattura. Per osservare direttamente le traiettorie servono un tavolo 2v2 `in_progress`, due snapshot consecutivi e quattro accessi reali; non sono stati creati utenti o partite artificiali per questa verifica.
