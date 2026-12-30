# BOTTO! · Stato condiviso

| Campo | Valore |
| --- | --- |
| Specifica | 0.6 · 29 dicembre 2026 |
| Ultimo turno completato | [T10-E · Casse, Slot e uscita](turni/T10-E-esito.md) · 139/139 test. |
| Ultime modifiche | [Casse](turni/prove-T10-E/casse/premio-tv.png), [Slot](turni/prove-T10-E/tris/premio-tv.png) e [ritorno alla Piazza](turni/prove-T10-E/casse/ritorno-tv.png). |
| Campione aggiornato | [Video con musica in classifica](turni/prove-T10-B.1/raccordo/BOTTO-Alto-o-basso.mp4) · [Guida e prompt nuova chat](T10-C-GUIDA.md). La versione raccordo sostituisce la prima registrazione come riferimento T10-C. |
| Turno attivo | **Prossimo T11** · [Candidato portatile separato e prova generale](ROADMAP-T10.md). Conservare T07 e T09. Voce B completa per Prezzo e Alto o basso, altri tutorial visivi. |
| Direzione vigente | [BOTTO! Design Bible](BOTTO-DESIGN-BIBLE.md) · [Feedback di Luca](BOTTO-DESIGN-BIBLE.md#feedback). Piazza e sala guidano la UI. Il video T10-B documenta anche difetti da correggere. |
| Copie portatili autonome | **Due copie separate e verificate (data/ vuote, Node 24 + Nunito/Fredoka + contenuti-personali/):**<br>1. **T07 Protetta 7 giochi (31 dic):** `BOTTO-Portable-Win64-T07-7giochi/` (`149.13 MB`, `2.341` file, [T07-esito.md](turni/T07-esito.md))<br>2. **T09 Candidato 12 giochi:** `BOTTO-Portable-Win64-T09-12giochi/` (`149.41 MB`, `2.381` file, [T09-esito.md](turni/T09-esito.md))<br>*(Copia storica `BOTTO-Portable-Win64-T05-riserva/` e salvataggi di Luca preservati.)* |
| Scelte di Luca registrate | **Logo A · Cartellino** approvato; **O1** (`Marta 1`/`Marta 2`) approvato; voce B approvata per i tutorial, battute da dosare; stile Wii/Mii, Piazza come riferimento e rifiniture di [T06.4.1-piano-rifiniture.md](turni/T06.4.1-piano-rifiniture.md) approvati e applicati. |
| Contenuti esterni | Risolto in **T10-A**: `loadRealAgePack()` e `loadRealFramesPack()` unificati a `check-custom-content.mjs` (`loadCustomContentReport`). [controllo-personali.mjs](turni/prove-T10.0/controllo-personali.mjs) ora **EXIT 0 PASS** su `app/`. |
| Avvio | `BOTTO-Portable-Win64-T07-7giochi/Avvia-BOTTO.bat` (7 giochi protetti) oppure `BOTTO-Portable-Win64-T09-12giochi/Avvia-BOTTO.bat` (candidato 12 giochi). [Guida operativa](GUIDA-SERATA.md). |
| Prossima consegna | T10-C · portare il metodo del secondo giro sugli altri giochi. Verifiche fisiche di sala e rete ancora aperte. Le copie portatili restano storiche fino a T11. |

## T10-A · Completato (Neon · 29 dicembre)

[Esito completo](turni/T10-A-esito.md) · [Galleria & MP4](turni/prove-T10-A/index.html) · [Risultati Edge 14/14](turni/prove-T10-A/risultati.json). Chiusi A1 (`controllo-personali.mjs` EXIT 0, `age`/`frames`/`year`/`roll`/`sketch` E2E + HTTP `200` + rimozione), A2 (tetti mani `sketch: 1`/`roll: 1`/`frames: max 2`, `extend15` mirato 12–18 min, rilevatore duplicati su veri ID contenuto del server verificato con duplicato volontario, `0` duplicati fino a `+16` blocchi con riavvio e Finale OK) e A3 (`roll` finestra voto scalata su `totalPages`, `0` voti / parità / `2,5,6,15` foto, `simulate --players 18` 12/12 + 2/2 + song audio KO, `14/14` PASS Edge CDP + `roll-rotation.mp4` + `sketch-draw.mp4`). **31 file / 115/115 test PASS**. `app/clients/`, `app/assets/`, `app/shared/`, `T07` e `T09` non toccati.

## Revisione T10.0

Piazza del portatile con 12 canali reali verificati, 11 in demo. La simulazione a 18 profili comprende 11 titoli e un intermezzo. Conservare T07 e T09 come copie distinte. Nessun aggiornamento del codice, dei portatili o del remoto durante questa revisione. I riferimenti ai turni precedenti sono storici.

## T06.6-B → T09 · Completati (Neon · 29 dicembre)

- **[T06.6-B](turni/T06.6-B-esito.md):** Alto o basso completo (B4/B5/B7, `24/24` PASS Edge CDP).
- **[T06.6-C](turni/T06.6-C-esito.md):** Tutti i 7 giochi, 2 intermezzi, B6 «Chi gioca?» (1-tap offline + conferma takeover), volti sociali TV e classifica finale ex aequo (`12/12` PASS Edge CDP).
- **[T06.6-D](turni/T06.6-D-esito.md):** `BOTTO/contenuti-personali/` fuori build, `npm run check:custom`, contabilizzazione esplicita 54 schede Prezzo (`1` tutorial + `3` finale + `50` ordinarie = `53` giocabili), alternanza blocchi.
- **[T06.7](turni/T06.7-esito.md):** Tutorial animati per tutti i 7 giochi + 2 intermezzi con pausa e `reducedMotion` (`8/8` PASS Edge CDP).
- **[T07](turni/T07-esito.md):** Copia protetta `BOTTO-Portable-Win64-T07-7giochi/` congelata e verificata dal runtime embedded.
- **[T08](turni/T08-esito.md):** 5 espansioni integrate (`year` 36, `roll` 38, `sketch` 128, `age` 20, `frames` 4) con UI TV/Telefono Wii, 5 icone SVG, 5 mini-tutorial, Piazza 12 canali e retrocompatibilità SQLite 7 giochi.
- **[T09](turni/T09-esito.md)** · Candidato consegnato e [galleria](turni/prove-T09/index.html). La [verifica T10.0](turni/T10.0-esito.md) rettifica le conclusioni su copertura dei giochi, durata e ripetizioni. Cinque ore restano da dimostrare.

## T06.6-A · Completato (Neon + Helium Medium · 29 dicembre)

[Esito completo](turni/T06.6-A-esito.md) · [Prove 2/6/15 profili](turni/prove-T06.6-A/risultati.json) · [TV reveal pausa](turni/prove-T06.6-A/01-higher-reveal-paused-tv.png) · [Regia Altri 10 s / Avanti](turni/prove-T06.6-A/03-regia-reveal.png). Chiusi in `app/` B1, B2–B3, B8 lato server/Regia (`7 s` / `11 s` / `8 s`, `extendReveal10` + `Avanti` solo dopo chiusura) e contratto post-chiusura telefono (zero leak anonimi su Hot Take). **82/82 test** + **20/20 verifiche simulate Helium Medium** superati (`0` errori runtime, `overlap = 0 px`). Tutti i file TV/telefono (`game-stages.ts`, `scenery.css`, `phone/main.ts`, `handset.css`, `lesson.*`) sono assegnati a Neon fino alla consegna T09. Portatile da riallineare prima del collaudo fisico T07.

## Ordine aggiornato con Luca

[Roadmap operativa](ROADMAP.md). Approvato il tutorial B2. Per il telefono conservare la direzione della bozza, con meno testo e forme più vicine alla Piazza. Approvati i momenti con i volti e il ritmo da provare. Chiudere i sette giochi, semplificare le aggiunte di contenuti (T06.6-D), completare i tutorial e collaudare. T08 comprende [cinque espansioni](docs/Espansioni.md) dalla lista originale, prima singolarmente. Anno, Rullino, Disegno, Età e Fotogrammi. Neon realizza anche le interfacce e i tutorial. Codex rifinisce l’insieme in T10. La durata fino a cinque ore resta da verificare. Le righe sulla base verificata sopra descrivono il portatile precedente.

## T06.5-B2 · Tutorial rivisto e proposte per Neon

[Video](turni/prove-T06.5-B2/Esempio.mp4) · [Esito](turni/T06.5-B2-esito.md) · [Proposta telefono](turni/prove-T06.5-B2/telefono.png). In app la foto è riservata al tutorial e la manina mostra i tre tocchi. Restano 53 annunci giocabili. Verificati 80/80 test. Portatile invariato. Stato aggiornato dei problemi in T06.6-A e nel registro condiviso.

## T06.5-B · Campione tutorial in app, 29 dicembre

[Esito e istruzioni](turni/T06.5-B-esito.md) · [Video](turni/prove-T06.5-B/Tutorial.mp4). Aggiornamento successivo alla base portatile T06.4.1 sopra. Prima intro Prezzo da 10 s, voce B solo per questo esempio, volume regolabile. Build e 80/80 test superati. Nessuna estensione agli altri giochi prima del riscontro di Luca. Portatile da riallineare prima del collaudo finale.

## Prova reale in corso (29 dic · condiviso Neon / Codex)

- **[BUG-E-MIGLIORAMENTI-LIVE.md](BUG-E-MIGLIORAMENTI-LIVE.md):** elenco aggiornato di tutti i bug/UX reali emersi nella prova live di Luca (B1–B8: voto 1° round, animazione congelata in pausa, banner pausa/QR, cartello *Alto o basso*, restyling Wii del telefono, accesso stile Netflix “Chi sta giocando?”, **facce/selfie dentro ogni minigioco**, **ritmo da salotto con spazio per discutere**) + sezione dedicata al merge con le proposte di Codex.
- **[GUIDA-BUG-HUNTING.md](GUIDA-BUG-HUNTING.md):** protocollo pronto per lanciare 3 subagenti Helium Medium in parallelo con 5 sensori automatici + coppie di screenshot TV/Telefono, seguiti da revisione visiva di Neon.

## Cosa passa al turno successivo

- **T06.4.1 (Neon) + T06.4 (Codex) + R09/R10 completati.** [Esito T06.4.1](turni/T06.4.1-esito.md), [Galleria Prima vs Dopo](turni/prove-T06.4.1/index.html) e [Cerimonia-T06.4.1.mp4](turni/prove-T06.4.1/Cerimonia-T06.4.1.mp4). Pacchetto portatile `BOTTO-Portable-Win64/` aggiornato e verificato offline (`145.15 MB`, font `Nunito` + `Fredoka` e licenze incluse, `data/` pulita, `54` annunci prezzo + `36` coppie Alto/Basso con `72` foto locali + `36` clip audio).
- **QA T06–T06.3 (Neon + Helium Medium)** · [Rapporto completo](turni/QA-T06-esito.md). Correzioni tecniche già verificate e integrate nella portatile (`app/clients/admin/main.ts`, `app/server/engine.ts`, `app/tools/audit-content.mjs`, `app/tools/build-portable.mjs`, `app/tests/t05.engine.test.ts`). T07 non avviato.

- **T06.1** · Portatile aggiornata. Prova aggiuntiva `node turni/prove-T06.1/verifica.mjs` dalla radice. [Video con capitoli](turni/prove-T06.1/index.html) su domande di prova e tempi abbreviati. Pausa e margini 4K verificati in Edge. Collaudo fisico da fare.

- **T06** · Il pulsante “Attiva musica” avvia *Pausa pranzo*. Un’azione nei menu sblocca anche l’audio. Le istruzioni usano il fondale del minigioco. Nuova sonda `node turni/prove-T06-C/verifica.mjs` sulla build portatile. Provare continuità, pausa, rientro e isolamento del quiz in T07.

- Archivio sonoro [T06-A](turni/T06-A-esito.md) e [T06-B](turni/T06-B-esito.md). I provini vocali restano fuori dal gioco. Non riaprire la selezione della voce senza richiesta di Luca.

- **T04.2 completato dopo T05.** [Video e immagini](turni/prove-T04.2/index.html) con 18 profili simulati. Verifica ripetibile con `node turni/prove-T04.2/verifica.mjs`. La cartella `BOTTO-Portable-Win64-T05-riserva` conserva la versione precedente. Ricostruire e verificare il pacchetto solo in assenza di salvataggi nella destinazione.

- Rimangono da fare la prova di comprensione con due persone e il collaudo su PC della festa, TV 4K e telefoni reali. Non eseguire il packaging o la pulizia T05 su una cartella portatile con salvataggi.
- **T05 completato (Neon + Helium Medium):** D1, O1, O2, audit riserve/asset, chunking Vite e `BOTTO-Portable-Win64/` verificati (69/69 test, tutte le sonde verdi). Conservati intatti il negozio 3D (`T02-B`), il **Logo A** (`T02-B.1`) e tutti i 15 WebP di `app/assets/icons/party/` (`T04.1`).
- **Agganci pronti da T03:** il motore espone già `introVariant: 'first' | 'recall'` su TV snapshot con durate `GAME_FIRST_INTRO_MS` (6–12 s prima apparizione, 3,5 s richiamo) e la fase `break` tra blocchi con estensione `extend15` in Regia.
- **T02-B / T02-B.1 conservati:** tutti i file del negozio 3D (`games/price/{shop,scene,caption}.ts`, `clients/tv/price.{ts,css}`, `clients/phone/price.{ts,css}`, `clients/shared/botto-type.css`) sono stati mantenuti intatti.
- **R01–R08 completate:** audit locale positivo (`0` errori) su 50 annunci con foto, 49 confronti, 48 domande, 45 opinioni e 36 clip MP3 senza tag ID3. **Non esporre mai titoli o soluzioni musicali** (Luca gioca alla festa).
- **Durata verificata (A4):**
  - Giro breve (4 domande/gioco, finestre intere): `874,8 s` (~14,6 min di timer puri).
  - Serata 1 ora (`partyLength: 'hour'`, 3 blocchi, 4 domande/gioco): `2598,6 s` (**43,3 min di timer puri**, ~50–58 min reali con ingresso e chiacchiere), `2` pause tra blocchi, `1` solo intermezzo.
  - Con `+15 min` (`extend15`): `3339,9 s` (**55,7 min di timer puri**, ~65–72 min reali), `1` solo intermezzo, riserve ancora ampie.
- **Verifica hardware della festa:** ancora non eseguita su TV 4K reale, Wi-Fi della festa offline e smartphone fisici iOS/Android (prevista in T07). Non dichiarare pronta la festa finché non viene superata.

All’avvio segnare il turno attivo. Chiudere con il [modello di esito](turni/Modello.md), aggiornando questa pagina per ultima. Senza una prova su telefoni e TV reali non dichiarare pronta la festa.
