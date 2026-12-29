# BOTTO! · Stato condiviso

| Campo | Valore |
| --- | --- |
| Specifica | 0.5 · 29 dicembre 2026 |
| Ultimo turno completato | [T06.6-A · B1, B2–B3, B8 e contratto telefono](turni/T06.6-A-esito.md) · Neon + Helium Medium (`82/82` test + `20/20` verifiche su 2/6/15 profili simulati) |
| Turno attivo | **T06.6-B · Neon (Antigravity)**. [Roadmap](ROADMAP.md) dal giro completo di Alto o basso fino a T09. Codex interviene a T10. |
| Storico portatile | **T06.4 (Codex) + R09/R10 + T06.4.1 (Neon) completati e verificati.** Tutti i 12 punti estetici/UX del piano [T06.4.1-piano-rifiniture.md](turni/T06.4.1-piano-rifiniture.md) implementati e controllati visivamente in [prove-T06.4.1/index.html](turni/prove-T06.4.1/index.html) + [Cerimonia-T06.4.1.mp4](turni/prove-T06.4.1/Cerimonia-T06.4.1.mp4). Nuovi contenuti R09 (`36` coppie, `72/72` foto reali `/media/higher/` verificate HTTP 200) e R10 (`54` annunci con foto HD) integrati. Pacchetto portatile `BOTTO-Portable-Win64` rigenerato pulito con font offline `Nunito` + `Fredoka` e relative licenze. |
| Scelte di Luca registrate | **Logo A · Cartellino** approvato; **O1** (`Marta 1`/`Marta 2`) approvato; voce B approvata per i tutorial, battute da dosare; stile Wii/Mii e rifiniture di [T06.4.1-piano-rifiniture.md](turni/T06.4.1-piano-rifiniture.md) approvati e applicati. |
| Base portatile T06.4.1 | 7 giochi, 2 intermezzi, Giro breve (~15 min) + Serata 1 ora a 3 blocchi (~43 min timer puri / ~55–60 min reali) + estensioni `+15 min`. **77/77 test** (18 file, incluse 12 Pagelle creative reali), `0` errori console/HTTP, `72/72` foto `/media/higher/` HTTP 200, 3 bauli 3D distinti, 93 evidenziazioni curate, pacchetto portatile pulito (`146.18 MB`, `data/` vuota). Mancano secondo PC, telefoni e TV reali. |
| Avvio | Pacchetto autonomo offline in `BOTTO-Portable-Win64/Avvia-BOTTO.bat` (Node 24 incluso) oppure `Avvia-BOTTO.bat` nella radice. [Guida operativa](GUIDA-SERATA.md). |
| Prossima consegna | Neon integra B4/B5/B7 e verifica il giro campione. Poi continua senza attendere Codex, seguendo [PIANO](PIANO.md). |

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
