# Tornei automatici — Contratto di avanzamento

## Principio

Un bracket può avanzare automaticamente soltanto dopo che il motore multiplayer ha chiuso la partita e ha calcolato il risultato dal proprio stato autorevole. Il flusso legacy che consente al proprietario del tavolo di inserire manualmente due punteggi resta separato: non può decidere il vincitore di un match torneo.

> Questo vincolo protegge classifiche e tornei da risultati non verificabili.

## Dati necessari prima dell’automazione

| Elemento | Stato | Necessità per il bracket automatico |
|---|---|---|
| `tournament_matches.tableId` | Disponibile | Collega un match a un tavolo di gioco. |
| Partecipante con capitano e partner | Disponibile | Deve essere confrontato con i due posti della squadra al tavolo. |
| Chiusura autorevole della mano | Prevista nell’incremento D | Produce vincitore e punteggio senza input manuale. |
| Match pronto/in corso/completato | Disponibile | Impedisce doppie propagazioni del vincitore. |
| Propagazione al round successivo | Disponibile nella funzione organizzatore | Va estratta in un helper riusabile dal motore. |

## Sequenza prevista

Il sistema crea o collega il tavolo a un match `ready` dopo aver verificato che i quattro posti corrispondano ai due partecipanti registrati. Quando il motore conclude la mano, registra il risultato, assegna il vincitore al match una sola volta e riusa la propagazione esistente verso il round successivo. In caso di parità, il match rimane aperto per la mano di spareggio prevista dalle regole prodotto: non viene scelta una squadra in modo arbitrario.

## Decisione di implementazione

La creazione del tavolo torneo e l’avanzamento automatico saranno implementati nell’incremento D, insieme a chiusura e punteggio multiplayer autorevoli. In questo modo la funzione non potrà mai dipendere dal form manuale di registrazione risultato.
