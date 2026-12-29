# T06-A · Primo ascolto

Codex · 29 dicembre 2026 · BOTTO locale · Concluso il primo ascolto tecnico. T06 resta aperto. Luca ha chiesto di scegliere insieme la direzione prima della produzione completa.

[Prova audio con capitoli](prove-T06/index.html) · [Video di 46,25 secondi](prove-T06/BOTTO-T06.mp4)

## Cosa ascoltare

| Prova | Impiego proposto | Da valutare |
| --- | --- | --- |
| [Il presentatore](prove-T06/voce.wav) · 15 s | Tre battute da [Battute.json](../riferimenti/prototipi/Battute.json), nell’ordine `sorpasso_1`, `basso_2`, `sorpasso_3`. Due pause attorno ai 700 ms e una di circa 640 ms. | Timbro, comicità, livello di volgarità. Nomi pronunciati nella frase intera. Nessuna cache di nomi ancora integrata. |
| [In piazza](prove-T06/baia.wav) · 16 s | Marimba e piano elettrico per Home e Piazza | Quanto spazio lascia alle conversazioni. Confrontare con [Pausa pranzo](../riferimenti/prototipi/Pausa-pranzo.mp3). |
| [Affari di famiglia](prove-T06/vetrina.wav) · 14 s | Bossa nova da negozio per il Prezzo | Il tema resta leggero durante la stima? |
| [Sei posizioni](prove-T06/rimonta.wav) · 10 s | Suspense e fiati sulla rimonta | Nel filmato l’attesa inizia prima del risultato. Per il gioco prevedere una versione breve che non anticipi il verdetto. |

La voce e i tre strumentali sono provini originali di Sound. Livelli regolati per il confronto, taglio delle frequenze basse sulla voce e brevi dissolvenze alle estremità. Luca ha autorizzato la creazione di due voci private. È disponibile il presentatore italiano. Le regole sui contenuti di Sound hanno impedito il salvataggio della seconda voce. Nessuna voce o musica è ancora approvata come definitiva.

## Modifiche e verifiche

- In `turni/prove-T06/` ci sono la pagina di ascolto locale, il video, i WAV e gli MP3 e le schermate aggiornate di Home, Impostazioni audio e Piazza. Per aprirla dalla radice di BOTTO usare `Start-Process .\turni\prove-T06\index.html`. Il video alterna immagini fisse e animazioni della build in Edge, compresi l’estrazione di T04.2 e il quesito di T04.1. Profili simulati, tempi abbreviati, montaggio a 24 fps. Nessun audio aggiunto alla partita.
- Difetto riprodotto nella fase `draw` con `game=price`. Il fondale della baia copriva il rendering 3D. Ora `app/clients/tv/main.ts` mantiene `data-show=price` anche durante questa estrazione. Verificato il cartellino con la mascotte nella build. Sincronizzati `tv.html` e il nuovo JS della TV nel pacchetto portatile, verificati gli hash. Nessun cambiamento a dati, timer, motore o regole.
- Eseguiti con successo da `app/` i comandi `npm.cmd run check:all` (69/69) e `npm.cmd run simulate -- --players 18`. Dalla radice superate le sonde `node turni/prove-T02-A/tempi.mjs` e `node turni/prove-T04.2/verifica.mjs`. Edge ha letto le cinque durate, riprodotto il capitolo e isolato la battuta. Nessuno scorrimento orizzontale a 375 px. Controllati ascolto, decodifica e durata degli export. Mancano collaudo fisico e prova di comprensione.

## Prossimo passaggio

Codex raccoglie la scelta di Luca. Poi preparare la produzione sulle scene approvate e concordare con Neon l’integrazione locale. Riservare i commenti ai fatti già pubblici. Rispettare almeno 90 secondi tra battute, evitare ripetizioni e lasciare libero il quiz anche durante il canto. Provare nomi e assenza di sintesi, pausa, rientro e volumi separati. Helium Medium può eseguire le verifiche ripetitive tramite Antigravity.
