# T02-B · Il prezzo giusto

Codex · 28 dicembre 2026 · **Completato nella build condivisa di BOTTO**. Proposta visiva da valutare con Luca prima di T02-C. [Confronto con la bozza](prove-T02-B/index.html) · [Filmato](prove-T02-B/Ingresso.mp4) · [Vista di tre quarti](prove-T02-B/side.png) · [4K simulato](prove-T02-B/open-4k.png).

## Prova in partita

Da BOTTO, avvia `Avvia-BOTTO.bat` con Node 24. Se il server è già aperto ricarica la TV e i controller. Dalla Home entra in Piazza, scegli Il prezzo giusto, collega almeno due giocatori e avvia. In Serata il gioco compare anche nel Gran finale. L’oggetto della prova può cambiare.

- La tessera ambra ruota nel negozio. Nell’introduzione la camera si avvicina al piedistallo e la mascotte indica l’annuncio. Il movimento si chiude prima che parta il timer. Le domande successive cambiano fotografia senza ripetere l’ingresso.
- Durante la stima la TV mostra foto, nome breve, domanda, tempo e numero di risposte. Sul telefono prova a scrivere 19,50, apri e chiudi Regia e correggi prima di confermare. Una volta accettata la stima, la ricevuta resta visibile anche dopo la riconnessione finché la domanda è aperta.
- Alla rivelazione, la vetrina scorre a sinistra. A destra compaiono il prezzo e al massimo tre stime con lo stesso grado per distanze uguali. Le parità oltre la terza riga sono conteggiate a parte. Il telefono spiega la differenza e i punti personali.
- Timer server invariati per la manche normale. Estrazione 2,5 s, introduzione 5 s, fino a 18 s per la risposta, 6 s per l’esito. Lo stop anticipato resta possibile. Il filmato è una sequenza muta di fotogrammi della build, con orologio controllato e attese abbreviate. Non misura la fluidità del PC.

## Sorgenti e regia

- [shop.ts](../app/games/price/shop.ts) contiene le geometrie Three.js modificabili, la faccia a pixel, gli oggetti sugli scaffali, le luci e i materiali. La luce principale calda viene da sinistra e dall’alto, con riempimento azzurro e ombre di contatto. La texture dell’annuncio usa la foto locale in proporzione. Il modello vive nel codice, senza dipendenze esterne aggiunte.
- [scene.ts](../app/games/price/scene.ts) imposta la camera 16∶9, centrata a quota 2,27 e distanza 10,5. L’avvicinamento finisce a 1,76 s dell’intro. Il gesto termina entro 2,32 s. Il risultato sposta il piedistallo in 0,54 s. In movimento ridotto si va alla posa finale. Sulla TV, durante il gioco, apri `/tv?dev=1&angle=side` per vedere la geometria e `/tv?scene=off` per la versione HTML.
- In [clients/tv](../app/clients/tv) cambiano main.ts, scene-host.ts e game-stages.ts. Si aggiungono price.ts e price.css. Un solo ciclo TvScene, WebGL avviato alla prima scena pertinente, rilascio degli oggetti e delle texture all’uscita, HTML in caso di errore. La grafica resta ferma tra gli aggiornamenti del contatore. Limiti di larghezza 3D di 1920, 2560 o 3840 px secondo la qualità. I testi restano HTML.
- Le 50 didascalie brevi in [price.ts](../app/clients/tv/price.ts) corrispondono agli ID del pacchetto attuale. Se si riutilizzano gli ID per oggetti diversi, aggiornare anche le didascalie. Per ID sconosciuti si usa il titolo abbreviato. Titolo completo e provenienza sono conservati nei dati.
- In [clients/phone](../app/clients/phone) cambiano main.ts e i nuovi price.ts e price.css. La tastiera e la bozza restano attive durante l’arrivo di altre stime. Fuori dal Prezzo rimangono i percorsi esistenti. Nessuna modifica a contratti, motore, punti, salvataggi, cataloghi o brani.

## Verifiche

Comandi da BOTTO con Node 24, eseguiti sulla cartella condivisa.

```powershell
Set-Location app
npm.cmd run check:all
npm.cmd run simulate -- --players 18
Set-Location ..
node turni/prove-T02-A/tempi.mjs
```

| Prova | Dispositivo | Atteso e osservato | Esito |
| --- | --- | --- | --- |
| Tipi, audit, build, test | Windows | 45/45, inclusi [5 nuovi test](../app/tests/price-ui.test.ts). Audit senza errori. Vite segnala 577,36 kB per il JS TV, 154,05 kB gzip. | Superata |
| Simulazione | 18 client sintetici | Sessione conclusa e classifica prodotta | Superata |
| Serata | Edge, 1 controller emulato e altri 14 profili sintetici, server locale in memoria | [Domanda](prove-T02-B/open.png), [contatore](prove-T02-B/inplay.png), [esito](prove-T02-B/result.png), [15 a pari merito](prove-T02-B/all-tied.png) e [Gran finale](prove-T02-B/finale.png) | Superata |
| Leggibilità | Edge con WebGL software | 1280×720, [verticale](prove-T02-B/portrait.png), [titolo su due righe](prove-T02-B/two-lines.png) con testo di prova nel browser, canvas a 3840×2160 | Superata |
| Controller | Edge mobile emulato 390×844 e [320×480](prove-T02-B/small.png) | Virgola, cancellazione, Regia, focus mentre arriva una risposta, [ricevuta](prove-T02-B/receipt.png) dopo invio e riconnessione tramite ricarica, [scarto](prove-T02-B/mobile-result.png) | Superata |
| Singola | Edge, 3 profili | [Movimento ridotto](prove-T02-B/single.png), esito senza animazione, uscita alla Piazza | Superata |
| Degrado | Edge | [Scena spenta](prove-T02-B/fallback.png) e inizializzazione WebGL forzata al fallimento, foto HTML disponibile | Superata |
| Altri giochi | Test automatico su tutti e sei, passaggio reale ad [Alto o basso](prove-T02-B/higher-clean.png) in Edge | Nessuna interfaccia del Prezzo e nessun nuovo contesto richiesto | Superata |
| Durata e recupero A1 | Orologio simulato, 15 profili | 855,84 s con 4 domande e finestre intere. Due errori audio consecutivi lasciano 15 spettatori. Il primo invio nel finale è respinto. | Fallito il recupero, già assegnato a T03 |
| Hardware della festa | RTX 3060 Ti, TV e telefoni fisici sul Wi-Fi | Da misurare fluidità, distanza di lettura, latenza e tastiere reali | Non eseguita |

## Passaggio di turno

**T02-C · Codex** dopo il riscontro di Luca. Valutare dimensioni della foto, espressività del televisore, leggibilità e ritmo del filmato. Il negozio è una proposta per un singolo gioco. Estendere alle schermate comuni solo i componenti condivisi concordati. Seguire [PIANO](../PIANO.md) e [A2, A3 e A5](T02-A-esito.md). Home, Piazza e sala mantengono ancora la versione precedente.

**T03 · Neon** mantiene la priorità su A1. Finché resta aperto, escludere il quiz dalle prove lunghe se la riproduzione è incerta. Resta da verificare la durata della serata estesa.
