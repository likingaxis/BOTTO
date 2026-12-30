# T10-D · Regia, audio e chiusura della Serata

Codex · 30 dicembre 2026 · BOTTO/app. Su richiesta di Luca questo turno anticipa le pagelle e il podio di T10-E. Portatili T07 e T09 invariati.

## Percorso

Il telefono distingue la [dimostrazione](prove-T10-D/solo/tutorial-phone.png) dalla domanda. Il cronometro di risposta parte dopo la spiegazione. In Sfumature la [prova con due ruoli](prove-T10-D/ruoli/tutorial-tv.png) distingue chi dà l’indizio da chi cerca la casella. Le animazioni dei tutorial seguono l’orologio di partita anche dopo la pausa.

Al termine della manche i punti salgono prima dello spostamento delle righe, se la TV ha visto la classifica precedente con gli stessi partecipanti. Con movimento ridotto l’ordine è immediato. Il telefono mostra posizione e totale. La classifica resta 8 secondi fino a sei persone, 8,5 fino a dieci e 10,5 oltre. Durante la manche la durata del verdetto varia con il gioco, la sala e l’esito.

Il [Gran Finale](prove-T10-D/solo/finale-tv.png) indica quante stime restano e i 100 punti complessivi disponibili. Le pagelle usano gli eventi già registrati. La regia alterna i protagonisti quando possibile, riserva il trofeo per ultimo e passa al podio senza ripetere tutte le schede. L’ordine nel riepilogo salvato resta invariato. Ogni pagella ha 3,25–4,3 secondi, il titolo 4,65 secondi oppure 5,6 in caso di parità. Nella prova a sei, cinque schede hanno occupato 17,65 secondi invece di 27.

## Audio

Le basi locali misurate con FFmpeg ebur128 sono tra −19,2 e −19 LUFS. Le letture di Alto o basso e Prezzo misuravano −16,7 e −20,1 LUFS. In riproduzione i moltiplicatori 0,77 e 1,13 le portano entrambe a circa −19 LUFS prima del controllo utente. La base cala di circa 2 dB durante la voce. Le ripetizioni restano senza parlato. Bonus continua dalle pagelle alla classifica finale a volume ridotto. Il segnale della vittoria accompagna il trofeo. Gli effetti già disponibili scandiscono anche l’arrivo di indizi e votazioni senza aggiungere audio al quiz musicale.

Sono disponibili due letture complete con la voce B. Per gli altri tutorial restano didascalie e dimostrazione visiva. Nessuna nuova incisione o chiamata a servizi esterni.

## Prove

Da app eseguire `npm.cmd run check:all` e `npm.cmd test -- tests/ceremony.test.ts tests/t06.test.ts tests/awards.test.ts tests/block-b.test.ts tests/tutorials.test.ts tests/t066a.test.ts tests/t03.engine.test.ts`. Superati 137 test in 36 file e 31 test mirati. Coperti pausa, ripresa della voce, richiamo silenzioso, musica continua, isolamento del quiz e ordine delle pagelle.

Dalla radice eseguire `node turni/prove-T10-D/giro.mjs solo`, poi con pari e ruoli. Server e TV locali in Edge con un telefono emulato e partecipanti simulati. I prezzi delle prove sono fissati per riprodurre le parità. Lo script usa Avanti tra le prove e lascia al server la scansione delle pagelle.

| Prova | Risultato |
|---|---|
| Sei partecipanti, pausa nel tutorial | [Classifica](prove-T10-D/solo/classifica-tv.png) · [Pagella](prove-T10-D/solo/pagella-tv.png) · [Podio](prove-T10-D/solo/podio-tv.png) · [Telefono](prove-T10-D/solo/podio-phone.png) |
| Quindici, movimento ridotto, pausa nelle pagelle e quattro primi | [Due colonne](prove-T10-D/pari/classifica-tv.png) · [Trofeo](prove-T10-D/pari/trofeo-tv.png) · [Risultato stabile](prove-T10-D/pari/podio-tv.png) |

Il controllo Web Audio rileva gli avvii di basi ed effetti. Restano da provare volume in sala, leggibilità dal divano e continuità con dispositivi reali.

## File e ripresa

Tempi e ordine in app/shared/ceremony.ts, server/engine.ts e server/awards.ts. TV in clients/tv/main.ts, game-stages.ts, curtain.css e soundtrack.ts. Telefono in clients/phone/main.ts e price.ts. Test in tests/ceremony.test.ts e tests/t06.test.ts. Nessuna migrazione o modifica ai punti.

Prossimo turno Codex · [T10-E](../ROADMAP-T10.md). Partire da Casse e Slot, quindi verificare uscita, ritorno alla Piazza e salvataggi.
