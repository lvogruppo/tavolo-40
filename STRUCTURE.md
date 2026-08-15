# Tavolo 40 — Architettura di riferimento

## Principi

Il client React gestisce navigazione, localizzazione, interazioni e presentazione. Il motore del Burraco vive in moduli TypeScript puri e indipendenti dall’interfaccia; il server tRPC applica autorizzazione, persistenza e convalida autorevole per le sessioni multiplayer.

## Struttura prevista

| Area | Responsabilità |
| --- | --- |
| `client/src/i18n/` | Dizionari IT, EN, ES e PT, formattazione di numeri e accesso alla lingua corrente. |
| `client/src/components/` | Componenti riusabili: carte, badge, pannelli statistiche, dialoghi, controlli lingua e layout. |
| `client/src/pages/` | Landing, lobby, tavolo, profilo, classifica, club, tornei e regole. |
| `client/src/game/` | Tipi di carta, creazione mazzo, shuffle deterministico, regole, classificatore meld, reducer delle azioni, punteggio e strategia IA. |
| `server/routers/` | Procedure tRPC per profilo, partite, lobby, club, messaggi e tornei, separate per dominio. |
| `server/db.ts` | Query mirate e accesso ai dati con risultati privi di logica di presentazione. |
| `drizzle/schema.ts` | Schema relazionale per entità persistenti e relazioni. |

## Modello di stato della partita

Una sessione contiene identificativo, variante, fase, quattro sedute, squadra, giocatore attivo, round, tallone, scarti, pozzetti, mani, giochi per squadra, azioni e risultato. Il client invia comandi intenzionali; il server verifica l’identità, il turno e la legalità del comando prima di produrre il nuovo stato.

## Migrazione mobile

Le logiche sono indipendenti dalla vista e i componenti usano input touch nativi e layout mobile-first. Questa separazione consentirà di riutilizzare API, modello dati, motore e dizionari in un futuro client Android/iOS senza ricreare il dominio di gioco.

