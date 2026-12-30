# T10-C1 · Il prezzo giusto

Codex · 30 dicembre 2026 · Completato in BOTTO/app e verificato in simulazione. [Confronto TV e telefono](prove-T10-C1/index.html) · Revisione visiva C1.1. Campione da valutare con Luca. T07 e T09 invariati.

## Scelte di regia

Design Bible §§ 01, 04–05, 09, 11, 13, 15–16. Il tutorial conserva la voce e i dieci secondi originali. Distingue spiegazione, esempio e via. La domanda era già sotto la foto. Il telefono conserva la ricevuta al rientro. Prima il verdetto ripeteva la stima lontana e lasciava poco spazio al vincitore. Ora il server sceglie gli estremi in ordine di posto, indipendentemente dal prezzo, per due secondi a risposte chiuse. Con meno di due risposte salta il confronto. Prezzo e punti arrivano insieme. Il verdetto riconosce i pari merito. Nessuna modifica al calcolo dei punti.

In app, server/engine.ts ed engine-types.ts gestiscono il tempo di locked. games/price/public.ts e server.ts aggiungono preview facoltativo. clients/tv/lesson e price (.ts e .css) curano tutorial e cartellini. clients/phone/price.ts e main.ts gestiscono la ricevuta e riusano lo sfondo del negozio tramite Vite dopo un 404. Corretto anche lo stiramento degli avatar sul podio. tests/price.unit.test.ts verifica il confine tra stime pubbliche e soluzione.

## C1.1 · Allineamento ad Alto o basso

Il primo intervento conservava una grafica separata. Ora clients/tv/main.ts, belvedere.css e channels.css riusano estrazione, testata, orologio e struttura del tutorial. lesson.ts e lesson.css sincronizzano l’esempio con il tempo comune. studio-price.ts conserva il negozio e il piedistallo, price.ts e price.css usano una scheda con foto intera. Su telefono main.ts e price.ts/.css riusano il contenitore, la conferma e il verdetto di Alto o basso. La mano di clients/tv/pointer usa hand.svg con la punta sul punto attivo e scompare a riposo in partita. Confronto tra [prima](prove-T10-C1/sei/azione-tv.png) e [dopo](prove-T10-C1/stile/azione-tv.png). Le vecchie registrazioni non rappresentano questa versione.

## Prove dalla radice BOTTO

In app, npm.cmd run check:all. Per Edge eseguire node turni/prove-T10-C1/giro.mjs con gli argomenti indicati.

- stile 6 · 390 px, [tutorial](prove-T10-C1/stile/tutorial-tv.png), [Piazza](prove-T10-C1/stile/cursore-tv.png), domanda, esito e dati privati.
- compatto 2 0 --zero · 320 px, rientro, pausa, movimento ridotto e [importo massimo](prove-T10-C1/compatto/stime-tv.png).
- gruppo 15 · 360 px, [pari merito](prove-T10-C1/gruppo/verdetto-tv.png).

Mancano le prove con persone, divano a 3–4 m, tastiere dei dispositivi reali, rete e ascolto in sala.

## Prossimo turno

Codex · C2, partire da Sfida Rullino secondo [guida](../T10-C-GUIDA.md) e [roadmap](../ROADMAP-T10.md). Conservare la cornice comune. Evitare di esporre gli autori prima del voto.
