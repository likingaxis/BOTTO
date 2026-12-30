# T10-C2 · Sfida Rullino e Un tratto di troppo

Codex · 30 dicembre 2026 · BOTTO/app · Verificato in simulazione. Riferimento visivo [Alto o basso](prove-T10-B.1/raccordo/03-open-tv.png), Design Bible §§ 01, 04–05, 09, 11, 13, 15 e 16. Le versioni portatili restano invariate.

## Sfida Rullino

[Album](prove-T10-C2/rullino/album-tv.png) · [Voto privato](prove-T10-C2/rullino/album-phone.png) · [Autori](prove-T10-C2/rullino/verdetto-tv.png)

Si può passare. Il rullino si riempie senza anticipare le foto. La galleria votabile parte dalla prima pagina e gira ogni cinque secondi anche senza messaggi. A voto chiuso conserva numeri e ordine, aggiunge autori e voti e premia solo i vincitori indicati dal server. Con più pagine il verdetto lascia almeno 4,5 secondi per pagina. Il voto di ciascuno rimane privato.

## Un tratto di troppo

[Telefono](prove-T10-C2/disegno/tratto-phone.png) · [Discussione](prove-T10-C2/disegno/tela-tv.png) · [Indizio svelato](prove-T10-C2/disegno/verdetto-tv.png)

Il giocatore scopre il ruolo sul telefono. Il primo contatto lo ricopre. La tela mostra un riferimento colorato vicino al dito e conserva la fine dei gesti lunghi. La TV riproduce il tratto confermato. Al verdetto ripassa la linea dell’infiltrato, se presente. Restano invariati punteggi, turno da otto secondi e ballottaggio.

## Prove

- In app, npm.cmd run check:all ha superato 120 test. I 18 mirati includono anonimato, rinuncia, zero voti, pari merito su pagine diverse, ballottaggio e tutorial.
- Dalla radice, node turni/prove-T10-C2/giro.mjs rullino avvia sette profili Edge e socket, sei immagini del progetto e un passaggio. Verifica anteprima, anonimato, rotazione con pausa e verdetto.
- node turni/prove-T10-C2/giro.mjs disegno usa sei profili, ricarica al turno del telefono, gesto con puntatore, discussione abbreviata a tre secondi solo nella prova e voto. Il ballottaggio è coperto dai test automatici.
- La fascia della domanda si sovrapponeva al titolo con la nuova testata. Ora usa il posizionamento di Alto o basso. La prova in Edge controlla la fascia in entrambi i giochi. Restano da provare telefono fisico, rete locale con persone e lettura dal divano.

## Sorgenti e ripresa

TV in clients/tv/{main.ts,game-stages.ts,lessons.ts,album.css,belvedere.css,channels.css}. Telefono in clients/phone/{main.ts,controller.css}. Durata in server/engine.ts. Nuovi test in tests/album-ui.test.ts.

Prossimo turno Codex · C3, partire da Hot Take. Preservare l’anonimato anche al verdetto. [Guida](../T10-C-GUIDA.md).
