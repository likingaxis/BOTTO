# T10-C4 · Canzone, Fotogrammi, Anno ed Età

Codex · 30 dicembre 2026 · BOTTO/app · Testata, timer, tutorial e comandi riprendono [Alto o basso](prove-T10-B.1/raccordo/03-open-tv.png). Portatili T07 e T09 invariati.

## Canzone

[Ascolto](prove-T10-C4/song/disco-tv.png) · [Invito sul telefono](prove-T10-C4/song/invito-phone.png) · [Voto concluso](prove-T10-C4/song/esito-tv.png)

Il primo titolo corretto porta il volto del giocatore sull’etichetta del disco. Si può passare conservando l’80%, oppure cantare e arrivare al 100% col voto del gruppo. Restano attivi l’isolamento audio del quiz e il supporto al movimento ridotto. La prova usa il catalogo locale e simula i comandi e i voti.

## Fotogrammi

[Seconda proiezione](prove-T10-C4/frames/secondo-tv.png) · [Telefono](prove-T10-C4/frames/secondo-phone.png) · [Esito](prove-T10-C4/frames/esito-tv.png)

Un tentativo per fotogramma. La pellicola mostra solo gli indizi già disponibili e i valori 100%, 67%, 33%. Alla fine raccoglie i volti sotto l’immagine che ha permesso di indovinare. Le opere restano quattro. Per ampliare il catalogo servono altri materiali autorizzati.

## Anno

[Stime](prove-T10-C4/year/stime-tv.png) · [Parità](prove-T10-C4/year/esito-tv.png)

Per 1,8 secondi a risposte chiuse, la TV raggruppa le stime anonime in ordine cronologico. Poi evidenzia l’anno corretto e i più vicini sui due lati. La prova usa un evento fissato per il collaudo e verifica le stime 1967 e 1971 a due anni dal 1969. Punteggi invariati.

## Età

[Scelta](prove-T10-C4/age/scelta-tv.png) · [Indizio a 320 × 640](prove-T10-C4/age/indizio-phone.png) · [Foto datata](prove-T10-C4/age/esito-tv.png)

Si può bloccare la fascia al primo passo o aspettare l’indizio. La fascia resta selezionata e il massimo dipende dalla configurazione del server. La data dello scatto arriva solo al verdetto.

## Verifiche e ripresa

In app, npm.cmd run check:all ha superato 129 test in 35 file. Cinque nuovi casi in tests/spotlight-ui.test.ts. Dalla radice eseguire node turni/prove-T10-C4/giro.mjs seguito da song, frames, year oppure age. Edge locale con TV, un telefono emulato e cinque partecipanti via socket. Da provare su dispositivi fisici la leggibilità a distanza, la tastiera, l’audio e la rete.

Scene in clients/tv/game-stages.ts e spotlight.css, integrazione in main.ts e nei fogli condivisi. Telefono in clients/phone/main.ts e controller.css. Dati in games/age, games/year, shared/contracts.ts e server/module-dispatch.ts. Tempi in server/engine.ts ed engine-types.ts.

Prossimo turno Codex · [C5, Bicchieri matti](../T10-C-GUIDA.md).
