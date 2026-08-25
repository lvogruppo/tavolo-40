# QA — Primo incremento motion multiplayer

## Verifiche completate

La compilazione TypeScript è pulita. La suite Vitest ha superato **25 file e 102 test**. Il nuovo helper puro `deriveMultiplayerMotion` verifica assenza di animazioni al primo snapshot o a versione invariata, cue consecutivi per pesca, scarto, turno e meld, priorità dell’intento locale solo dopo conferma e fallback `sync` quando il polling salta versioni.

Le classi visuali del tavolo usano soltanto `transform` e `opacity` per: evidenziazione del turno, arrivo carta, conferma scarto, assestamento meld, cue di sincronizzazione e sollevamento della carta selezionata. La media query `prefers-reduced-motion: reduce` rimuove animazioni, transizioni e spostamento della carta selezionata, senza cambiare pulsanti, focus o stato del motore.

## Verifica visuale e limite noto

La pagina iniziale continua a essere resa correttamente nel browser dopo il cambiamento. Il percorso verso una sala senza tavolo reale resta in stato di preparazione nel momento della cattura; la QA interattiva delle animazioni richiede un tavolo `in_progress` con quattro accessi reali e almeno due snapshot consecutivi. Non sono stati generati tavoli o utenti artificiosi per produrre una dimostrazione visiva.
