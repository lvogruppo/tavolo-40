# Roadmap mobile di Tavolo 40

## Obiettivo

Tavolo 40 è già progettato come esperienza **mobile-first**. La via consigliata per la prima distribuzione Android e iOS è mantenere l’attuale codice React e adottare **Capacitor** come contenitore nativo; in questo modo interfaccia, motore Classic Pairs, localizzazioni e procedure server restano condivisi.

| Fase | Attività principali | Esito atteso |
| --- | --- | --- |
| 1. Preparazione | Auditing touch, icona, splash screen, orientamento, safe area e link universali. | Web app pronta a essere incapsulata. |
| 2. Capacitor | Configurazione dei progetti Android e iOS, build firmate e integrazione OAuth con redirect nativo. | Prime build installabili sui dispositivi. |
| 3. Funzioni native | Deep link per inviti, notifiche per tavolo e Club, condivisione inviti, haptic feedback opzionale. | Esperienza mobile coerente con il web. |
| 4. Collaudo beta | Test reali su dispositivi, accessibilità mobile, rete instabile, privacy store e traduzioni. | Release candidate per store. |
| 5. Pubblicazione | Schede App Store/Google Play, policy privacy, classificazione età, monitoraggio crash e analytics. | Lancio internazionale progressivo. |

## Perché iniziare con Capacitor

Capacitor consente di riutilizzare l’app React esistente e di introdurre i plugin nativi solo dove aggiungono valore. La scelta riduce duplicazioni di logica e mantiene un solo motore di gioco, una sola base di localizzazione e un solo backend. È particolarmente adatta alla fase iniziale, in cui la priorità è validare l’esperienza 2v2, i Club e la retention.

> **Limite da considerare.** L’hosting Autoscale usa aggiornamenti periodici del database per le sale multiplayer. Le app native possono ricevere notifiche push, ma una presenza istantanea con connessioni persistenti richiederà un’evoluzione infrastrutturale dedicata prima di proporre una modalità competitiva in tempo reale.

## Quando valutare React Native

React Native diventa una scelta utile solo se Tavolo 40 dovrà offrire un tavolo di gioco con animazioni 60 fps molto più articolate, drag-and-drop nativo delle carte, forte integrazione offline oppure molte funzioni hardware. In quel caso il motore TypeScript, le regole, i contratti dati e il backend potranno comunque restare condivisi; cambierebbe soprattutto il livello di presentazione.

## Backlog mobile prioritizzato

| Priorità | Iniziativa | Motivazione |
| --- | --- | --- |
| Alta | OAuth e deep link di invito | Consentono registrazione e ingresso nel tavolo senza frizione. |
| Alta | Notifiche tavolo/Club con consenso esplicito | Riportano il giocatore quando serve un’azione. |
| Alta | QA su rete lenta, sospensione app e ripresa sessione | Protegge l’esperienza multiplayer mobile. |
| Media | Feedback aptico e condivisione nativa | Rafforzano gesti e inviti senza alterare il gameplay. |
| Media | Cache offline di regole, profilo e storico recente | Migliora la fruizione informativa in mobilità. |
| Futura | Infrastruttura real-time dedicata | Abilita presenza istantanea e tornei più competitivi. |

## Criteri di rilascio

La beta mobile dovrebbe essere distribuita solo quando le quattro lingue, il login, la ripresa sessione, gli inviti e le notifiche risultano verificati su dispositivi fisici Android e iOS. La pubblicazione non deve introdurre contenuti o asset riconducibili a prodotti concorrenti: Tavolo 40 mantiene identità, testi, interfaccia e materiali visivi originali.
