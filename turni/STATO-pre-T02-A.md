# BOTTO! · Stato condiviso

| Campo | Valore |
| --- | --- |
| Specifica | 0.3.1 |
| Ultimo turno completato | T01 + anticipo tecnico + passata di pulizia architetturale pre-Codex · Neon (Antigravity) · [Rapporto T01](../turni/T01-esito.md) |
| Turno da prendere | **T02 · Codex / Astra** |
| Stato | **Pulizia tecnica completata (40/40 test, `npm run check:all` verde).** Pronto per la revisione critica e la direzione 3D/estetica/testi/tutorial di Codex/Astra. |
| Ricerche parallele (Helium Medium) | Tutte completate e **importate offline in `app/content/`**: [R01](../turni/R01-esito.md)+[R03](../turni/R03-esito.md)+[R05](../turni/R05-esito.md)+[R06](../turni/R06-esito.md) (**50 annunci reali EUR con foto locali** per `price`, `5 €`–`2.500 €`), [R02](../turni/R02-esito.md)+[R07](../turni/R07-esito.md) (**49 coppie** per `higher`), [R04](../turni/R04-esito.md)+[R08](../turni/R08-esito.md) (**48 domande** `herd` + **45 affermazioni** `takes`). |
| Incarico successivo | **T02 · Codex** — revisionare la build, costruire la prima scena 3D di riferimento per *Il prezzo giusto* e preparare la direzione estetica/tutorial/regia. |
| Radice di lavoro | `BOTTO/app/` (`npm run check:all`, `npm run simulate -- --players 18`, `npm run party`) · doppio clic Windows: `BOTTO/Avvia-BOTTO.bat`. |
| Prova prioritaria | Revisione critica + prima scena 3D reale per *Il prezzo giusto* (screenshot prima/dopo e vista di lato), preservando i **40 test automatici** attuali. |
| Ultima build giocabile | `BOTTO/app/` compilata offline (`BOTTO/Avvia-BOTTO.bat` oppure `npm run party`, porta 3000) con **contenuti reali offline attivi**. |
| Prossima consegna | Scrivere `turni/T02-esito.md` dal [modello](../turni/Modello.md). |

## Cosa è già pronto in `BOTTO/app/` (prima di T02 · Codex)

- **Core & Architettura modulare pulita:**
  - Server locale autorevole scomposto per responsabilità (`server/engine.ts`, `engine-types.ts`, `module-dispatch.ts`, `awards.ts`, `db.ts`, `recap.ts`, `settings.ts`, `selfies.ts`, `content-loader.ts`, `app.ts`).
  - Client TV modulare (`clients/tv/main.ts`, `scene-host.ts`, `game-stages.ts`, `audio.ts`, `copy.ts`) e CSS diviso in 4 fogli (`clients/shared/styles/{tokens,tv,phone-admin,games}.css`).
  - **Parità completa Regia:** `/admin` e il drawer Regia dentro il telefono (`/`) condividono il modulo `clients/shared/regia-ui.ts` (tutti i controlli live, inclusa scelta di tutti e 7 i giochi da `/admin` e impostazioni reali).
  - **Punto di montaggio `TvScene` (`app/clients/tv/scene-host.ts` + `app/games/price/scene.ts`) e `/tv?dev=1` lasciati intatti per T02 · Codex** (con fix definitivo del canvas: `ProvisionalPriceTvScene` disegna ora solo su `price`/Finale e `sceneHost.sync(null)` pulisce il canvas fuori partita).
- **Minigiochi & Intermezzi implementati e testati:**
  - *Alto o basso (`higher`)* — **49 coppie reali offline** (confronti sorprendenti/controintuitivi, 0 pareggi) in `app/content/higher/pack.json`, mescolate a ogni sessione.
  - *Il prezzo giusto (`price`)* — **50 annunci reali EUR offline** con foto locali a nomi neutri (`item-01`..`item-50`, da `5 €` a `2.500 €`: kitsch, nostalgia anni '80/'90, retrogames, insegne neon, oggetti assurdi) in `app/content/price/`, mescolati a ogni sessione con riserva inedita garantita per il Finale.
  - *Hot Take Anonimi (`takes`)* — **45 affermazioni reali offline** in `app/content/takes/pack.json` + invio anonimo dagli ospiti in sala (`POST /api/takes/submit`), flusso 2 passi, anonimato `>= 4` voti.
  - *Mente alveare (`herd`)* — **48 domande reali offline** (24 Gregge + 24 Gemello con mappe sinonimi verificate) in `app/content/herd/pack.json` + finestra `locked` 6 s con fusione sinonimi anonima in Regia.
  - *Sfumature (`hues`)* — **attivo in Piazza** (min 3 giocatori), griglia sRGB 6×6 condivisa A–F / 1–6 priva di filtri 3D, suggeritore a rotazione con riassegnazione unica su timeout, distanza Chebyshev `1 / 0,6 / 0,25 / 0` e media al suggeritore.
  - *Indovina la canzone (`song`)* — logica completa pronta, testata e **ATTIVA in Piazza con 36/36 clip MP3 locali verificate (~25 s)** e ripulite da tutti i tag ID3/copertine (`app/content/song/pack.json`, `app/content/song/media/clip-01.mp3`..`clip-36.mp3`, `npm run check:songs`, `npm run sanitize:songs`). **Nota anti-spoiler per Codex:** non stampare mai i titoli dei brani in chat/log con Luca (gioca anche lui!).
  - *Bicchieri matti (`cups`)* — **7° gioco giocabile (min 2 giocatori)** stile gioco delle campanelle da casinò: 6 round a escalation (3→4 bicchieri, Jackpot `100%` / Medio `50%` / Vuoto `0%` + giri tutto-o-niente), scambi deterministici guidati dal server animati a 60fps sul tavolo verde (`games/cups/{public,server,demo-content}.ts`, icona `assets/icons/cups.svg`). Predisposto per eventuale upgrade 3D + battute da parte di Codex!
  - *Intermezzi Serata:* **La slot delle bande** (default, accredito multi-beneficiario atomico `+5`/`+10`) e **Casse** selezionabili in Impostazioni.
- **Funzioni Serata, Impostazioni, Selfie, Scalabilità 10–20 giocatori e Launcher:**
  - Impostazioni reali a 4 schede (`Audio` con **Test Audio TV** + sblocco autoplay browser, `Schermo`, `Serata` con scelta `Quesiti per manche` 1/3/4/5/6 e **spunte sui singoli giochi da includere**, `Rete e contenuti`) persistenti in `app/data/settings.json`.
  - Layout TV adattivo (Lobby compatta sopra 10 giocatori, Classifica a 2 colonne automatiche sopra 8 giocatori fino a 24 in 16:9) + stress-test verificato a **18 giocatori**.
  - **Ricordo della Serata** automatico in HTML offline (`app/data/storico/serata-*.html`) generato a ogni fine Serata (`server/recap.ts`) con classifica e Pagelle pronte da condividere.
  - Selfie check-in reale sul telefono (`capture="user"`, ritaglio 512×512 JPEG senza EXIF, upload `<= 1 MB`, pulizia automatica a chiusura definitiva).
  - Bonus di rientro `+5` una tantum, conclusione anticipata (`finishAtBreak`), **Finale** da 3 stime e **Pagelle (`awards`)**.
  - Launcher Windows offline a doppio clic: `BOTTO/Avvia-BOTTO.bat` + `BOTTO/app/tools/launcher.mjs` + script Firewall LAN `BOTTO/Configura-Firewall-BOTTO.bat` + checklist 5 minuti prima della festa [GUIDA-SERATA.md](../GUIDA-SERATA.md).
- **Paracadute di emergenza e Controlli Live in Regia (implementati e testati):**
  1. **Codice recupero profilo monouso (4 cifre, 5 min):** la Regia genera un codice per qualsiasi giocatore; il giocatore su un nuovo telefono/browser entra con quel codice (`rebind`) e riprende punti, selfie e stato senza creare duplicati (ruotando `resumeToken`).
  2. **QR in pausa / su richiesta:** overlay QR automatico sulla TV ogni volta che la partita è in pausa (incluso dopo un riavvio del terminale) + pulsante `Mostra/Nascondi QR` in Regia.
  3. **Backup rotativo SQLite (`VACUUM INTO`):** snapshot atomico automatico in `app/data/backups/` a ogni fine manche e chiusura (conserva gli ultimi 10).
  4. **Pausa volontaria / rientro dal telefono:** pulsante `Faccio una pausa` / `Rientro in gioco dal prossimo quesito` (`player:spectator`).
  5. **Controlli live in Regia (`/admin`):** `Rinomina`, `Rimuovi` duplicati/fantasmi, modifica punti manuale (`+5` / `-5` tracciata nel ledger SQLite come `admin_adjust`), `🔊 Test Audio TV` remoto e moderazione anonima degli Hot Take inviati dagli ospiti (`Scarta` dalla coda prima che vadano in TV).

## Richieste esplicite di Luca per Codex / Astra (T02 / T04 / T06)

- **Testi, frasi, tutorial e chiarezza per chi gioca:** Luca vuole che **Astra/Codex scriva tutte le frasi, i tutorial e la spiegazione comprensibile dei minigiochi** (Neon ha lasciato volutamente vuoti gli agganci `GAME_TUTORIAL_SLOTS` in `app/clients/tv/copy.ts`).
- **Attenzione particolare su *Hot Take Anonimi (`takes`)*:** oggi la UI provvisoria **non spiega cos'è un Hot Take né come funzionano i due passi** (1. voto segreto Sì/No; 2. indovinare che percentuale della stanza ha detto Sì). Inserire una spiegazione immediata e intuitiva prima del primo quesito!
- **Direzione artistica, scena 3D, estetica, battute e musica:** costruire la scena 3D di *Il prezzo giusto* su `TvScene`, rifinire l'estetica dei 7 minigiochi (incluso *Bicchieri matti* stile tavolo casinò), del telefono e della classifica, scrivere/integrare battute, voce e OST.

## Punti aperti per la revisione critica ("Red Team") di Codex / Astra

Luca ha chiesto a Codex/Astra di mettere in discussione criticamente tutto il lavoro tecnico fatto finora. Ecco i punti più utili da esaminare:
1. **Rendering DOM su TV e telefono:** `clients/tv/main.ts` e `clients/phone/main.ts` usano oggi template string (`innerHTML`) ad ogni snapshot. Su TV questo resetta eventuali animazioni CSS se arrivano snapshot ravvicinati (su `cups` è mitigato da `requestAnimationFrame` basato su `shuffleStartedAtMs`, ma per transizioni/classifiche animate in T04 potrebbe convenire un diff leggero o layer separati).
2. **Durata e ritmo della Serata:** oggi `Impostazioni → Serata` parte con default `4 quesiti per manche` su tutti i giochi spuntati (7 × 4 = 28 quesiti + intermezzo + 3 Finale, ~60–75 min). Verificare se 3 quesiti per manche o una selezione predefinita di 4–5 giochi dia un ritmo migliore.
3. **Sicurezza e validazione dei socket admin:** i comandi live `admin:renamePlayer`, `admin:removePlayer`, `admin:adjustPoints`, `admin:discardGuestTake` verificano `adminToken`, ma non usano ancora `commandId` idempotente sul DB come `admin` standard (valutare se aggiungere idempotenza anche lì).
4. **Titoli lunghi in `price/pack.json`:** alcuni annunci reali Subito.it hanno titoli tra 95 e 150 caratteri (oggi protetti con `-webkit-line-clamp: 2` su TV); in fase di pulizia editoriale si possono asciugare per leggibilità dal divano senza alterare i prezzi né l'oggetto.
5. **Anti-spoiler obbligatorio su `song`:** **NON aprire né stampare mai in chat i titoli in `app/content/song/pack.json` o `LISTA-PER-AMICO.md`** (Luca gioca alla festa!). Usare solo `npm run check:songs` e `npm run audit:content`.

## Verifiche e prove ancora aperte

- **Verifiche superate:** `npm run check:all` (`tsc --noEmit` 0 errori + `audit:content` 0 errori + `check:songs` `36/36` + `build` + **40/40 test automatici** su 12 suite), `npm run sanitize:songs` (`36/36` puliti da tag ID3), `npm run simulate -- --players 18` (Serata completa 6 giochi + intermezzo), **collaudo visivo browser** su TV 1280×720 + Telefono 390×844 + Regia (`/admin` e drawer telefono).
- **Non ancora eseguite (richiedono hardware fisico):**
  - Prova QR su smartphone fisici iOS/Android connessi al Wi-Fi della festa a Internet scollegato (usando `BOTTO/Configura-Firewall-BOTTO.bat` su Windows) e verifica 4K/60Hz sulla TV reale (**non dichiarare pronto il Wi-Fi della festa**).
  - Eventuale verifica diritti d'uso sulle 50 foto locali Subito.it in `app/content/price/media/` (per uso privato domestico sono già scaricate e funzionanti offline).

## Come aggiornare

All’avvio indicare chi ha preso il turno e che cosa sta modificando. Alla fine sostituire i valori sopra, collegare l’ultimo esito, aggiornare i problemi aperti e indicare un obiettivo preciso. Conservare i vecchi rapporti. Non indicare come completata una prova che richiede dispositivi non disponibili.
