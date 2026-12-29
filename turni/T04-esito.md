# T04 · Scene, intermezzi e classifica

**Codex · 28 dicembre 2026 · BOTTO, cartella condivisa.** Implementazione e verifiche locali concluse. Rimangono la prova di comprensione con due persone e il riscontro estetico di Luca. [Galleria delle 13 schermate](prove-T04/index.html) · [QA di partenza](QA-T02-C-esito.md) · [Piano](../PIANO.md).

## Percorso di gioco

Avvia `Avvia-BOTTO.bat` sul PC predisposto. Per una prova rapida scegli un quesito, entra in Serata con quattro o più profili e avvia dalla Regia. Per vedere la slot attiva l’intermezzo corrispondente e mantieni attivi i giocatori.

- **D2** · Il passaggio da una sessione attiva a nessuna sessione riporta la TV alla Home. Il pulsante esplicito di fine singola conserva il ritorno alla Piazza. Aprire la Piazza a sala chiusa continua a funzionare.
- **A3** · Mente alveare mostra fino a sei gruppi, prima quelli a punteggio pieno e poi i più numerosi. Riepiloga gruppi e risposte rimanenti, incluse eventuali altre vittorie. Le etichette molto lunghe hanno due righe. Durante il controllo dei sinonimi non mostra i nomi. La Regia mantiene l’elenco completo.
- **TV** · Estrazione animata delle icone con arresto sul gioco deciso dal server. Colori e componenti dedicati per confronto, voto, parole, colori, musica, Casse e Slot. Il Prezzo mantiene l’ingresso nel negozio, la foto originale e il Cartellino approvato. Le altre scene usano soprattutto HTML, SVG e CSS.
- **Bicchieri matti** · Modelli Three.js con bordo, anelli e luci. Il movimento usa gli scambi e l’orologio già condivisi con il motore. I modelli restano nella stessa scena fra gli aggiornamenti. È disponibile il disegno SVG se WebGL manca. Con movimento ridotto si disattivano decorazioni e rulli, gli scambi dei bicchieri restano necessari per giocare.
- **Slot** · Strofina il biglietto o premi Scopri. Chi ha la leva può trascinarla in giù o toccarla. La TV mostra i tre rulli, i volti delle bande usando i selfie disponibili, la vincitrice e il bonus. I simboli di frutta usano ancora i glifi di sistema.
- **Classifica** · Punti della manche e posizioni guadagnate dalla precedente classifica vista su quella TV. Il confronto riparte al ricaricamento. Prime posizioni su podio, elenco completo per parità numerose. In finale si leggono i totali. Le pagelle usano i dati e i titoli esistenti del server.

## File

- `app/clients/tv/main.ts`, `game-stages.ts`, `show.css`, `cups3d.ts`.
- `app/clients/phone/main.ts` e `touch.css`.
- Documenti di turno, galleria e sonde in `turni/prove-T04/`, piano e stato. Build ricompilata. Nessun cambio a protocolli, database, logica punteggi, asset del Prezzo o pacchetti.

## Prove

Per i comandi npm usa `app/`. Per quelli Node parti dalla radice BOTTO. Le sonde T04 richiedono Edge e playwright-core già disponibili sul PC. Usano loopback, dati temporanei, timer pilotati e profili fittizi.

| Prova | Atteso | Osservato | Esito |
| --- | --- | --- | --- |
| `npm.cmd run check:all` | Tipi, contenuti, build e regressioni | Audit 0 errori, 36/36 clip, 65/65 test. Avviso Vite per pacchetto TV oltre 500 kB | Superato |
| `npm.cmd run simulate -- --players 18` | Serata completa | 18 classificati | Superato |
| `node turni/prove-T02-A/tempi.mjs` e `node turni/prove-T03/durata-ora.mjs` | Conservare T03 | 0 spettatori dopo due errori audio. Timer 874,84 / 2598,6 / 3339,9 secondi | Superato |
| [t04.mjs](prove-T04/t04.mjs) · D2 | Regia torna alla Home dalla singola | Visibile il pulsante Serata | Superato |
| Stessa sonda · A3 | Nessuna collisione con intestazione e barra inferiore | [15 gruppi](prove-T04/herd.png) con 18 profili, limiti misurati a 1280×720, 1920×1080 e 3840×2160 | Superato |
| Stessa sonda · Q4 | Scelta dopo il mescolamento stabile mentre gli altri rispondono | [Canvas 3D](prove-T04/lift.png) attivo in Edge con rendering software, pulsante ancora connesso dopo 17 risposte | Superato |
| Stessa sonda · Q4 | Scoperta tramite gesto e un solo giocatore abilitato alla leva | Gesto simulato sul [biglietto](prove-T04/ticket.png), ruolo unico, primo comando accettato, ripetizione respinta, [esito](prove-T04/slot.png) | Superato |
| [quiz.mjs](prove-T04/quiz.mjs) · Q1 | Selezione a metà testo stabile | Segnale audio simulato, 17 risposte fittizie, focus e intervallo 2–4 mantenuti. Nessun titolo o audio riprodotto | Superato |
| Persone e hardware | Due ospiti senza spiegazioni, touch reale, Wi-Fi e TV | Non disponibili in questa sessione | Non eseguito |

Per ripetere usa `node turni/prove-T04/t04.mjs` e `node turni/prove-T04/quiz.mjs`. Pagelle e Casse in galleria sono viste della build con dati di scena simulati. La leva è stata verificata al livello dei comandi del motore. Restano da provare il trascinamento su touch fisico, il comportamento della grafica di riserva, l’audio dal vivo e la fluidità 4K sul PC di Luca.

## Consegna a Neon

**Prima priorità T05 · D1.** Una sola estensione per pausa anche con due comandi distinti o due regie. Calcolare le riserve al netto dei blocchi già in coda, proteggere il finale, verificare ripresa e pausa successiva. Fino alla correzione premere +15 una sola volta nella stessa pausa. Tenere separata la scelta O1 sui nomi uguali, nessun cambio automatico in T04. O2 resta a discrezione del responsabile motore.

Per la prova con due persone osservare senza suggerire come entrano, come distinguono voto e stima, se trovano Scopri e capiscono chi ha la leva, come leggono punteggio totale e avanzamento. Annotare per ciascuna la prima esitazione, il testo frainteso e l’eventuale aiuto richiesto. Riferire il risultato a Codex prima del congelamento. Il giudizio visivo rimane a Luca.
