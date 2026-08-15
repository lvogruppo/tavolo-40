# Verifica di accessibilità

## Misure implementate

Tavolo 40 usa controlli nativi per pulsanti, campi, select e navigazione. I collegamenti e i comandi mostrano un focus visibile ad alto contrasto mediante `:focus-visible`; l’interfaccia rispetta inoltre `prefers-reduced-motion: reduce`, eliminando durate di transizione, animazioni e scorrimento animato non essenziali.

| Area | Verifica | Esito |
| --- | --- | --- |
| Navigazione da tastiera | Link, CTA, selettori lingua, controlli di gioco, form, chat e azioni Club/Torneo sono elementi nativi raggiungibili con Tab. | Implementato |
| Focus visibile | Outline rame su pulsanti, link e select; offset di 4 px per non confondersi con i bordi. | Implementato |
| Movimento ridotto | Media query globale che riduce animazioni, transizioni e scroll animato. | Implementato |
| Stati dinamici | Messaggi di gioco e risposte di mutazione usano aree `role="status"`/`aria-live` dove necessario. | Implementato |
| Stati vuoti | Lobby, Club, tornei, chat, badge e storico descrivono la condizione reale senza dati fittizi. | Implementato |
| Mobile | Verificate le viste principali di profilo, invito e tavolo practice su viewport smartphone. | Implementato |

## Stato di errore verificato

Il percorso `/invite/invito-non-valido-000000000000` è stato verificato su viewport mobile **375 × 812**. Mostra una scheda leggibile di invito scaduto/non valido, spiega l’azione possibile e fornisce il collegamento “Browse public tables”; il comando universale per profilo e lingua rimane raggiungibile senza coprire la CTA.

## Controlli da svolgere prima di un rilascio pubblico

Prima della pubblicazione è opportuno eseguire una verifica manuale con lettore di schermo su Safari/iOS e Chrome/Android, un controllo automatico con axe e test end-to-end autenticati su inviti, sala tavolo, chat, Club e tornei. Questi controlli richiedono account e tavoli reali e non vengono simulati nel progetto.
