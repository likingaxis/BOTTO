# T10-C5 · Bicchieri matti

Codex · 30 dicembre 2026 · BOTTO/app · T10-C completato in app. Portatili T07 e T09 invariati. [Alto o basso](prove-T10-B.1/raccordo/03-open-tv.png) guida la cornice, i tempi di lettura e il telefono. Design Bible §§ 01, 04–07, 09, 11, 14–16.

## La mano

Bicchieri matti rimane un extra della Serata. Il [tutorial](prove-T10-C5/largo/tutorial-tv.png) mostra una scelta sul telefono nello stesso ordine della TV. Dopo la prima occhiata ai premi, i bicchieri si coprono e si scambiano lungo due archi, davanti e dietro. I numeri restano associati alle posizioni. Con movimento ridotto i bicchieri restano fermi e la coppia di numeri evidenziata indica ogni scambio con una freccia.

Allo stop si tocca un numero. Il telefono conferma la scelta anche dopo un ricaricamento. A scelte chiuse la TV mostra i tifosi per due secondi, poi alza i bicchieri. Se nessuno risponde si passa direttamente al verdetto. I premi restano 100%, 50% e 0%. Dado, casse e slot invariati.

## Modifiche

- In games/cups/public.ts e server.ts il tabellone espone i premi iniziali durante la prima occhiata, gli scambi durante il movimento e il campo facoltativo lockedPicks solo dopo la chiusura. I premi finali arrivano con il verdetto. Il calcolo della pausa include i 900 ms già previsti dal server. Nessuna migrazione dei salvataggi.
- In server/engine.ts ed engine-types.ts la fase locked usa cupsLockMs e mantiene la scelta sul telefono. I test con tempi di verdetto personalizzati possono impostare esplicitamente la durata del blocco.
- TV in clients/tv/{main.ts,game-stages.ts,cups3d.ts,cups.css,lessons.ts,album.css,belvedere.css,channels.css,social.css}. Telefono in clients/phone/{main.ts,controller.css}. Prove in tests/cups.test.ts.

## Verifiche

Da app eseguire `npm.cmd test -- tests/cups.test.ts tests/tutorials.test.ts` e `npm.cmd run check:all`. Superati 13 test mirati e 131 test complessivi in 35 file. Le verifiche coprono gli incroci di ogni configurazione, la corrispondenza tra posa e premio, la pausa e i dati visibili in ogni fase.

Dalla radice eseguire `node turni/prove-T10-C5/giro.mjs tavolo`, poi ripetere con `largo` e `fermo`. Prove in Edge locale, una TV, un telefono emulato e gli altri partecipanti via socket. La mano fissata per le prove porta la coppa dalla prima alla terza posizione.

| Simulazione | Atteso | Osservato |
|---|---|---|
| 6 giocatori, 360 px | Scelta privata fino al blocco | [Scelta](prove-T10-C5/tavolo/scelta-phone.png), [tifosi](prove-T10-C5/tavolo/tifosi-tv.png) e [due vincitori](prove-T10-C5/tavolo/esito-tv.png) |
| 6 giocatori, 390 px | Incrocio visibile, tre pulsanti in riga | [Scambio](prove-T10-C5/largo/scambi-tv.png) e [telefono](prove-T10-C5/largo/scelta-phone.png) |
| 15 giocatori, 320 px, movimento ridotto | Quattro bicchieri, pausa e rientro | [Coppia indicata](prove-T10-C5/fermo/scambi-tv.png), [scelta recuperata](prove-T10-C5/fermo/ricevuta-phone.png), [un solo vincitore](prove-T10-C5/fermo/esito-tv.png) |

Non eseguite prove con persone e dispositivi fisici. Da verificare dal divano la tracciabilità alle velocità più alte, la resa sulla TV di destinazione e l’inserimento in una Serata completa.

Prossimo turno Codex · [T10-D](../ROADMAP-T10.md), verificare prima spiegazione e richiamo nella partita reale.
