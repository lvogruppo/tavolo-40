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

## Evidenza della revisione visuale corrente

| Controllo | Evidenza raccolta | Esito |
| --- | --- | --- |
| Layout desktop | Acquisite schermate a 1280 × 720 delle route radice, Regole, Classifica, Lobby, Community, Profilo e invito non valido. Nella sessione corrente, il gate di onboarding reindirizza le aree protette al profilo: il comportamento è coerente con il flusso previsto. | Nessuna sovrapposizione o taglio rilevato nella schermata di onboarding e nella pagina invito. |
| Layout mobile | Acquisite schermate a 375 × 812 per radice, profilo e invito non valido. Le metriche, i badge e lo storico si dispongono verticalmente; la CTA dell’invito resta leggibile e operabile. | Conforme alla resa mobile prevista per le superfici visualizzate. |
| Focus e movimento | Scansione statica di `focus-visible` e `prefers-reduced-motion` nei fogli e componenti dell’interfaccia. | Sono presenti indicatori di focus e regole per la riduzione del movimento. |
| Stati vuoti ed errore | Verificati visivamente lo storico e i badge vuoti del profilo, oltre all’invito non valido. I messaggi dinamici Club e torneo usano fallback localizzati. | Nessun dato fittizio o testo tecnico del backend è mostrato nelle superfici controllate. |
| Selettore lingua pubblico | Cambio interattivo eseguito nella landing fra IT, EN, ES e PT; eseguito anche su invito non valido e lobby. Titoli, CTA, preview del tavolo, stato invito e stato vuoto della lobby si aggiornano senza ricariche o sovrapposizioni visibili. | Verificato per le superfici pubbliche. |
| UtilityDock autenticato | In un profilo autenticato ma ancora in onboarding, il cambio tramite UtilityDock da italiano a spagnolo ha aggiornato intestazioni, CTA, stati vuoti e le etichette accessibili di nickname, biografia e avatar. La lingua italiana è stata ripristinata al termine della verifica. | Verificato nel profilo; per Community è necessario completare l’onboarding senza usare dati fittizi. |
| Community autenticata | Dopo il completamento del profilo reale, il cambio tramite UtilityDock da italiano a spagnolo ha aggiornato titolo, navigazione, tab Club/Tornei/Chat, CTA e gli stati vuoti dell’area Community. La lingua italiana è stata ripristinata al termine della prova. | Verificato. |
| Profilo mobile autenticato | Acquisita schermata completa a 375 × 812 del profilo in onboarding. I campi, i quattro avatar, il selettore lingua e il comando di salvataggio restano leggibili; statistiche, badge e storico vuoto si impilano senza sovrapposizioni. | Verificato. |

> La revisione non sostituisce una prova end-to-end autenticata con quattro giocatori reali. I flussi Club, torneo, lobby e sala tavolo richiedono un profilo completato e dati reali, quindi restano soggetti al collaudo operativo indicato qui sotto.

## Esclusioni dal perimetro di prodotto

La scansione ha rilevato alcune etichette tecniche in `DashboardLayout` e `ComponentShowcase`, componenti ereditati dal template. Il router attivo di Tavolo 40 registra esclusivamente Home, Practice, Lobby, sala tavolo, invito, Community, Regole, Profilo, Classifica e pagina 404; i due componenti del template non sono quindi raggiungibili nell’esperienza di prodotto.

## Controlli da svolgere prima di un rilascio pubblico

Prima della pubblicazione è opportuno eseguire una verifica manuale con lettore di schermo su Safari/iOS e Chrome/Android, un controllo automatico con axe e test end-to-end autenticati su inviti, sala tavolo, chat, Club e tornei. Questi controlli richiedono account e tavoli reali e non vengono simulati nel progetto.
