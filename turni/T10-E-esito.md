# T10-E · Casse, Slot e ritorno alla Piazza

Codex · 30 dicembre 2026 · BOTTO/app. Riferimenti [Alto o basso](prove-T10-B.1/raccordo/03-open-tv.png), [Design Bible](../BOTTO-DESIGN-BIBLE.md) §§ 01, 04–07, 12, 14–16 e [Intermezzi](../docs/Intermezzi.md). Le [pagelle e il podio](T10-D-esito.md) sono già stati provati in T10-D con un vincitore e quattro primi a pari merito. Nessuna modifica ai portatili T07 e T09.

## Le tre casse

La TV mostra il volto di chi decide. La sala dà consigli a voce. Il telefono del giocatore mostra le stesse casse numerate nello stesso ordine. Il premio resta segreto fino alla chiusura. Si apre prima la cassa scelta, poi le altre due. Con movimento ridotto si vede direttamente il fotogramma finale. La ricevuta distingue il valore della cassa dai punti accreditati alla persona. Senza scelta non viene assegnato alcun bonus.

## La slot delle bande

Il simbolo del biglietto non compare più nel titolo prima del gesto. Si strofina la patina o si tocca Scopri. Ogni volto appare sulla TV nella banda corrispondente. Solo il giocatore alla leva può trascinarla o premere il pulsante. Se non interviene il motore avvia il giro. Il telefono continua a mostrare il frutto durante il giro, anche per chi rientra. I rulli si arrestano in sequenza sul risultato comunicato dal server. Con movimento ridotto i simboli cambiano a scatti. Coppia e tris valgono 5 e 10 punti per ciascun componente della banda vincente. Nessuna modifica a sorteggi, timer o accrediti.

## Prove locali

Da app eseguire `npm.cmd run check:all` e `npm.cmd test -- tests/intermezzi.test.ts tests/t08.integration.test.ts tests/block-b.test.ts tests/t01.integration.test.ts tests/b6-claim.test.ts tests/t06.test.ts tests/t05.engine.test.ts`. Superati 139 test in 36 file e 31 test mirati. Coperti anche la ripresa da SQLite, la conservazione dei biglietti, i comandi di Regia e il salvataggio della Serata mentre si apre un’altra partita.

Dalla radice usare `node turni/prove-T10-E/giro.mjs casse` e ripetere con slot, tris, tempo e controlli. Edge locale con TV e telefono emulati, altri partecipanti via socket. Partite temporanee con estrazioni fissate per la verifica.

| Prova | Risultato osservato |
|---|---|
| Casse, 6 persone, 390 px | [Consiglio](prove-T10-E/casse/consiglio-tv.png) · [Scelta sul telefono](prove-T10-E/casse/consiglio-phone.png) · [Cassa 1 da 50](prove-T10-E/casse/premio-tv.png) · [Ricevuta](prove-T10-E/casse/premio-phone.png) |
| Nessuna scelta | [Scadenza, zero punti](prove-T10-E/tempo/premio-tv.png) |
| Slot, 6 persone, 360 px | [Biglietto](prove-T10-E/slot/biglietto-phone.png) grattato e [leva](prove-T10-E/slot/leva-phone.png) trascinata. [Coppia per due persone](prove-T10-E/slot/premio-tv.png) |
| Slot, 15 persone, 320 px | Scopri a un tocco, leva automatica e movimento ridotto. [Tris per cinque persone](prove-T10-E/tris/premio-tv.png) |
| Uscita e ripresa | Annullare la conferma mantiene il podio. Accettare riapre la [Piazza](prove-T10-E/casse/ritorno-tv.png) dopo l’avviso di eliminazione delle foto della partita conclusa. Dalla Home verificati i tre valori di Impostazioni e la riapertura di una sala salvata con tutti i sei profili. |

## File e ripresa

TV in clients/tv/main.ts, game-stages.ts, bonus.css, soundtrack.ts e fogli condivisi album.css, belvedere.css, channels.css e social.css. Telefono in clients/phone/main.ts e controller.css. Dati in games/intermezzo/band-slot-server.ts e server/module-dispatch.ts. Regressioni in tests/intermezzi.test.ts. Nessuna migrazione.

Prossimo turno · [T11](../ROADMAP-T10.md). Preparare un candidato portatile separato e provarlo senza rete esterna. Restano da verificare su TV e telefoni fisici leggibilità, volume, gesti, ripresa e ritmo con persone in sala.
