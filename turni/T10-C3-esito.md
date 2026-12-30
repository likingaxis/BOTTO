# T10-C3 · Hot Take, Mente alveare e Sfumature

Codex · 30 dicembre 2026 · BOTTO/app · Prove locali e partite simulate in Edge. Portatili invariati. [Alto o basso](prove-T10-B.1/raccordo/03-open-tv.png) guida testata, tempo, tutorial e telefono. Design Bible §§ 01, 04–05, 09, 11, 13, 15–16.

## Hot Take

[Voto sul telefono](prove-T10-C3/takes/voto-phone.png) · [Previsione sulla TV](prove-T10-C3/takes/stima-tv.png) · [Verdetto](prove-T10-C3/takes/verdetto-tv.png)

Voto anonimo, stima dei sì e termometro al verdetto. La TV prima ordinava le previsioni con lo scarto firmato e poteva premiare a schermo il 40% pur avendo una stima del 67% su quattro sì e due no. La distanza assoluta ora riconosce le stime più vicine da entrambi i lati. Il server già calcolava correttamente i punti. Solo le previsioni migliori hanno un nome. Sotto quattro voti non appaiono risultati aggregati.

## Mente alveare

[Controller](prove-T10-C3/gemello/parola-phone.png) · [Correzione anonima](prove-T10-C3/gemello/gruppi-tv.png) · [Gemello](prove-T10-C3/gemello/verdetto-tv.png) · [Gregge a 15](prove-T10-C3/gregge/verdetto-tv.png)

Il compito cambia tra risposta più comune e coppia esatta. Prima si formano i gruppi anonimi. Al verdetto i volti delle coppie si avvicinano e le risposte isolate contrassegnate dal server ricevono la Mucca Rosa. Con tanti gruppi il tabellone si compatta. I nomi lunghi possono essere abbreviati a schermo.

## Sfumature

[Griglia sul telefono](prove-T10-C3/hues/griglia-phone.png) · [TV durante la scelta](prove-T10-C3/hues/griglia-tv.png) · [Tre scelte su D3](prove-T10-C3/hues/verdetto-tv.png)

L’indizio si dà a voce. Solo il suggeritore riceve il campione segreto. La griglia mantiene i valori sRGB del gioco. Dopo le scelte un alone identifica la casella, una pedina con contatore indica le sovrapposizioni e la legenda raccoglie i volti per distanza.

## Verifiche e sorgenti

In app, npm.cmd run check:all ha superato 124 test. I 19 test mirati includono annullamenti, anonimato, parità, correzioni dei gruppi e riassegnazione del suggeritore. Per ripetere una prova dalla radice eseguire node turni/prove-T10-C3/giro.mjs seguito da takes, gemello, hues oppure gregge. I casi dimostrativi usano contenuti fissati per il collaudo, un telefono emulato e altri partecipanti via socket. Sei giocatori nei primi tre casi e quindici per Gregge. Restano da verificare la leggibilità dal divano, la rete e la resa dei colori su dispositivi fisici.

TV in clients/tv/{game-stages.ts,main.ts,lessons.ts,social.css,album.css,belvedere.css,channels.css}. Telefono in clients/phone/{main.ts,controller.css}. Prove di regressione in tests/social-ui.test.ts. Nessuna modifica alle regole dei giochi.

Prossimo turno Codex · [C4](../T10-C-GUIDA.md), partire da Canzone. Preservare il silenzio della base durante l’ascolto.
