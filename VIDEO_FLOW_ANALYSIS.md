# Analisi funzionale della mano condivisa

## Ambito e confini

Questo documento ricava dal video fornito dall’utente esclusivamente **comportamenti di gioco e priorità di interazione**. Non trasferisce nell’app Tavolo 40 grafiche, asset, testi, marchi, decorazioni o layout distintivi della piattaforma mostrata.

## Sequenza di turno osservata

| Fase | Azione richiesta | Implicazione per Tavolo 40 |
|---|---|---|
| 1. Pesca | Il giocatore sceglie una carta dal tallone oppure raccoglie il pozzo degli scarti quando ammesso. | Il turno deve iniziare in uno stato esplicito `scelta_pesca`, con azioni mutuamente esclusive e spiegazione delle regole di raccolta. |
| 2. Gioco | Il giocatore può aprire combinazioni e attaccare carte alle combinazioni della propria squadra. | Le combinazioni devono avere un bersaglio selezionabile, validazione immediata e anteprima della mossa. |
| 3. Scarto | Una carta della mano termina il turno, salvo chiusura o presa pozzetto in diretta. | Il pulsante Scarta deve abilitarsi solo con una carta selezionata e guidare il passaggio al giocatore successivo. |

## Eventi rilevanti della mano

| Timestamp indicativo | Evento | Requisito funzionale originale |
|---|---|---|
| 00:45 | Avvio turno e pescata dal tallone. | Transizione chiara da pesca a gioco, con carta aggiunta alla mano e feedback non intrusivo. |
| 00:46–06:30 | Gestione di una mano estesa. | Ordinamento automatico per seme/valore e riordino manuale tramite trascinamento accessibile. |
| 06:31–07:30 | Apertura di scale e tris in successione. | Selezione multi-carta, anteprima, validazione live e invio della combinazione all’area della squadra. |
| 06:58 | Raggiungimento di una combinazione da sette carte. | Riconoscimento Burraco, classificazione pulito/sporco e feedback di stato della combinazione. |
| 07:54 | Scarto conclusivo. | Scarto esplicito, fine turno o fine mano e calcolo risultato autorevole. |

## Regole da priorizzare

1. **Raccolta degli scarti.** Gestire la differenza tra pesca dal tallone e raccolta del pozzo, incluso il vincolo sullo scarto unico non raccoglibile quando applicabile al regolamento scelto.
2. **Pinelle e jolly.** Distinguere una pinella naturale da una pinella usata come matta, incluse sostituzione e scorrimento quando la carta naturale corrispondente entra nella combinazione.
3. **Pozzetto.** Applicare correttamente presa in diretta e presa dopo lo scarto, senza perdere la continuità del turno.
4. **Chiusura.** Consentire la chiusura solo dopo pozzetto e Burraco, con validazione server-side.
5. **Burraco e punteggio.** Consolidare classificazione della combinazione, bonus/malus e schermata finale di punteggio.

## Backlog prioritario Practice

| Priorità | Intervento | Esito atteso |
|---|---|---|
| Alta | Inserire uno stato di turno esplicito: scelta tallone/pozzo → gioco → scarto. | Nessuna azione ambigua o consentita fuori fase. |
| Alta | Rendere la raccolta del pozzo degli scarti un flusso completo e validato. | Le carte raccolte entrano nella mano e il vincolo sullo scarto unico è gestito. |
| Alta | Aggiungere riordino manuale della mano con alternativa accessibile da tastiera. | Il giocatore pianifica le combinazioni senza dipendere solo dall’ordinamento automatico. |
| Media | Mostrare anteprima di apertura/attacco e motivo localizzato di una mossa non valida. | Le combinazioni sono comprensibili prima della conferma. |
| Media | Evidenziare Burraco, pozzetto e requisiti di chiusura durante la mano. | Il giocatore conosce sempre lo stato della squadra e il prossimo obiettivo. |
