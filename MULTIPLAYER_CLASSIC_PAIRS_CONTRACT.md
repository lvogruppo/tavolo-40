# Contratto multiplayer Classic Pairs — Fase A

## Obiettivo

La Fase A introduce un confine netto tra **stato autorevole custodito dal server**, **snapshot pubblici del tavolo** e **mano privata del giocatore autenticato**. Il browser invia un’intenzione di gioco; il server convalida identità, posto, turno, versione attesa e regole, quindi persiste una nuova versione dello stato oppure restituisce in modo idempotente il risultato già prodotto.

## Stato e visibilità

| Dato | Conservazione | Visibile a tutti i posti | Visibile solo al posto interessato |
|---|---|---:|---:|
| Mazzo, pozzetti e mani | Snapshot persistito della partita | No | Solo la propria mano |
| Fase, turno, conteggi mano e carte scartate | Snapshot pubblico derivato | Sì | Sì |
| Meld e relativo stato Burraco | Snapshot pubblico derivato | Sì | Sì |
| Versione dello stato e orario aggiornamento | Tavolo e snapshot | Sì | Sì |
| `actionId` e ricezione azione | Registro azioni | No | Solo come esito della propria richiesta |

## Invariante di sicurezza

> Nessuna route di sala può restituire l’oggetto persistito completo della partita. La sala riceve una proiezione pubblica; l’utente autenticato riceve soltanto l’estensione contenente la sua mano.

## Protocollo delle azioni

Ogni comando include un `actionId` univoco e `expectedStateVersion`. Le azioni iniziali previste sono: pesca dal tallone, raccolta scarti, apertura, attacco a meld, sostituzione di matta, scarto, presa pozzetto e chiusura.

| Controllo server | Esito |
|---|---|
| L’attore non occupa un posto al tavolo | Rifiuto `FORBIDDEN`. |
| Non è il turno del posto dell’attore | Rifiuto senza modificare lo stato. |
| La versione attesa è superata | Rifiuto con snapshot corrente per riallineare il client. |
| Lo stesso `actionId` è già registrato | Restituzione del risultato precedentemente registrato, senza doppia applicazione. |
| La transizione viola il motore Classic Pairs | Rifiuto localizzabile, senza modifica di stato. |
| La transizione è valida | Nuovo snapshot, incremento versione e ricevuta azione nello stesso flusso persistente. |

## Persistenza prevista

La tabella `game_tables` mantiene metadati pubblici e versione corrente. Il nuovo snapshot privato è collegato alla partita attiva e viene interrogato esclusivamente dal backend. Il registro azioni rende verificabili la sequenza del gioco e l’idempotenza. Le versioni evolveranno in modo append-only nelle migrazioni; la forma corrente è dichiarata con `schemaVersion: 1`.

## Limite deliberato della Fase A

La Fase A fonda la persistenza, privacy e ripresa della partita. Gli incrementi successivi applicheranno progressivamente l’intero regolamento multiplayer: azioni fondamentali, pozzetto, Burraco, sostituzioni, chiusura, punteggio e aggiornamento statistiche. Questo evita di esporre una partita 2v2 apparentemente completa ma non validata dal server.
