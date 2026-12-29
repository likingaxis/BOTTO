# QA T06–T06.3 · Rapporto di collaudo pre-T07

- **Responsabile e data**: Neon (orchestrazione, analisi e correzioni tecniche) con **5 subagenti Helium Medium** in parallelo · 29 dicembre 2026
- **Stato del turno**: **completato** (pronto per revisione Codex prima di T07; T07 non avviato)
- **Revisione / cartella verificata**: `Desktop/The game/BOTTO` (build T06–T06.3 + pacchetto portatile `BOTTO-Portable-Win64/`, riserva `BOTTO-Portable-Win64-T05-riserva/` preservata intatta)
- **Prossimo responsabile**: **Codex** (revisione dei 4 piccoli P3 estetici/UX segnalati) → poi **T07** con hardware reale, TV 4K, telefoni fisici e Luca.

> **Nota privacy & anti-spoiler**: tutte le prove hanno usato server loopback isolati (`127.0.0.1`), database `:memory:` o temporanei in `os.tmpdir()`, QR placeholder (`http://botto.test:3000`, `QR omesso QA T06`) e selfie PNG sintetici geometrici via `<canvas>`. Nessun titolo/artista/soluzione musicale, nessun `pairingCode` reale, nessun IP privato e nessun salvataggio reale è stato esposto o alterato.

---

## 1. Test effettivamente eseguiti e 2. Risultati (`PASS` / `FAIL` / `BLOCKED` / `NON TESTATO`)

### A. Batteria automatica e sonde storiche

| ID | Comando / Prova | Ambiente | Esito pre-fix | Esito post-fix | Note principali |
| --- | --- | --- | :---: | :---: | --- |
| AUTO-1 | `npm.cmd run check:all` (da `app/`) | Node `v24.18.0` | **PASS** | **PASS** | `tsc`, `audit:content` (16/16 WebP `assets/icons/party/` + Logo A + riserve +6..+9 blocchi), `check:songs` (36/36), build 0 warning (`tv` 90,26 kB, `admin` 6,53 kB), **76/76 test** (17 file). |
| AUTO-2 | `npm.cmd run simulate -- --players 18` | Node headless | **PASS** | **PASS** | 18 giocatori classificati fino a `end`. |
| AUTO-3 | `node turni/prove-T02-A/tempi.mjs` | Node loopback `:memory:` | **PASS** | **PASS** | A1 confermato (0 spettatori dopo 2 errori audio), giro breve `874,84 s`, delta `100`. |
| AUTO-4 | `node turni/prove-T03/durata-ora.mjs` | Node loopback `:memory:` | **PASS** | **PASS** | 3 blocchi `2598,6 s` (43,3 min); +1 estensione `3339,9 s` (55,7 min); 1 solo intermezzo. |
| AUTO-5 | `node turni/prove-T04.1/verifica.mjs` | Edge headless + `playwright-core` | **FAIL (P2)** | **PASS (2/2)** | Pre-fix timeout su `[data-sess-action=return-home]` per race su `/admin` pairing (**BUG-1**). Post-fix **2/2 PASS** consecutivi (`D2 ok`, `Colori e 15 gruppi OK`, `OK T04`). |
| AUTO-6 | `node turni/prove-T04.2/verifica.mjs` | Edge headless | **PASS** | **PASS** | `draw 0`, `intro 0`, `climb 0`, `podium 0`, `Motion OK`. |
| AUTO-7 | `node turni/prove-T06-C/verifica.mjs` | Edge headless su portatile | **PASS** | **PASS** | `decoded 10 loops 2`, muto, ripresa, FX off, movimento ridotto, asset offline. |
| AUTO-8 | `node turni/prove-T06.1/verifica.mjs` | Edge headless | **PASS** | **PASS** | Continuità dirigibile, pausa/ripresa, casse, movimento ridotto, 36 colori, margini 720p e 4K. |
| AUTO-9 | `node turni/prove-T05/verifica-portatile.mjs` | `BOTTO-Portable-Win64/runtime/node.exe` con `PATH=""` | — | **PASS** | 7/7 giochi su `/api/health`, `stderr=0`, 15/15+ WebP `200 OK`, `Marta 1 & Marta 2`, `0` file residui in `data/`. |

### B. Agente 1 — Stabilità e Multiplayer (`turni/prove-QA-T06/agente-1/`)

| ID | Test | Stato | Ambiente / Dettagli |
| --- | --- | :---: | --- |
| A1-01 | Sessioni Serata con 2, 6, 15 e 18 partecipanti + filtro minimo giocatori | **PASS** | 2p: 4 giochi compatibili (`higher, price, cups, song`); 6/15/18p: tutti e 7 i giochi completati fino a `end`. |
| A1-02 | Serata prolungata `hour` (3 blocchi + pause + `extend15` + Finale + Pagelle) con 18p | **PASS** | Completata in 142 step, 2 pause, estesa, finale + awards ok, 0 spettatori indebiti. |
| A1-03 | Disconnessioni `setOffline(1,5 s)` e `page.reload()` in lobby/intro/open/reveal | **PASS** | Edge headless: stesso `playerId`, selfie preservato dopo reload, `playerCount 3→3`, zero duplicati. |
| A1-04 | Spettatori volontari (`Faccio una pausa` / `Rientro in gioco`) su UI reale + motore | **PASS** | UI telefono (`T4-UI`): `isSpec=true → hasResumeBtn=true → isBack=true` PASS. *(Nota su `T4a` in `multiplayer-report.json`: l'esito `FAIL` dello script dipendeva dallo `skip` che aveva già aperto Q2 prima dell'invio di `spectator: false`; il rientro si attiva correttamente dal quesito successivo.)* |
| A1-05 | Bonus recupero (`+5`) una sola volta per ritardatario (>= 80% in manche ordinaria) | **PASS** | Q2 ritardatario `+105` vs ordinario `+100` (`+5`); Q3 bonus `0` (una tantum confermato). |
| A1-06 | Nomi duplicati (`Marta 1/2/3`), 28 caratteri, accenti, XSS e selfie `<canvas>` | **PASS** | Disambiguazione OK; nomi 28 car. distinti; `<b>Test</b>` e `<img onerror=...>` correttamente escapati (`dialogs=0`, `injectedImg=0`) su TV, telefono e `/admin`; selfie PNG caricato e visibile su TV. |
| A1-07 | `admin:renamePlayer` con nome lungo 28 caratteri | **FAIL → PASS (post-fix)** | Pre-fix troncava a 20 caratteri (**BUG-2**, P3). Corretto a 28 caratteri e coperto in `t05.engine.test.ts`. |
| A1-08 | 18 risposte simultanee + idempotenza stesso `commandId` + doppio invio | **PASS** | 17/17 invii paralleli OK, idempotenza ok, secondo invio con diverso `commandId` respinto (`already_answered`). |
| A1-09 | Crash/riavvio SQLite (`resumeSession` in pausa, backup) + codice recupero 4 cifre | **PASS** | `resumable=true`, riapertura in pausa con punti intatti (`110/0`), backup creato, rebind 4 cifre OK (replay respinto) sia su socket che via UI Edge. |
| A1-10 | Regia contemporanea da drawer telefono + PC `/admin` + doppia `extend15` simultanea | **PASS** | Estensione accettata `1/2` (`blocks 3→4`), rinomina/rimozione/`toggleQr` sincronizzati, 0 errori runtime su TV/admin/phone. |

### C. Agente 2 — Minigiochi, Punteggi ed Exploit (`turni/prove-QA-T06/agente-2/`)

| ID | Test | Stato | Dettagli |
| --- | --- | :---: | --- |
| A2-01 | Tutti e 7 i minigiochi (`price`, `higher`, `takes`, `herd`, `hues`, `song`, `cups`) + 2 intermezzi (`bandSlot`, `chests`) | **PASS** | Punteggi, pareggi esatti (incluso 18p ex aequo a 100 pt), cap 100 pt/manche, tutorial `first` (6–12 s) vs `recall` (3,5 s), `bandSlot` (+5/+10) e `chests` (`[0, 25, 50]`) coerenti tra TV, telefono e Regia. |
| A2-02 | Timeout, `<4` voti `takes`, `song` `audio: failed` e file audio mancante | **PASS** | Nessun giocatore marcato spettatore su annullamenti o `audio: failed`; file mancanti filtrati dal catalogo (3/4 in test isolato con finti brani). |
| A2-03 | Audit anti-leak pre-reveal (TV, Player, Admin) su tutti i giochi | **PASS** | Zero leak di `priceCents`, `valueB`/`correctPick`, `yesPercent`, target colore `hues` agli indovinatori, posizione jackpot `cups` in `pick`, titolo/artista `song`, `winningBand` in `bandSlot` e autori in `herd` fase `locked` (`merge`). |
| A2-04 | Audit exploit input e bilanciamento | **PASS** | Rifiutati: `cents` negativi/0/NaN/decimali/enormi, `percent <0/>100`, `hues` fuori griglia 6×6 o da `clueGiver`, `cups` in `peek`/`shuffle` o slot invalidi, non-spinner su `bandSlot`, non-picker su `chests`, invii in `paused: true` o con `roundId`/`stepId` vecchi, Hot Take `<6/>140` car. |
| A2-05 | Finale 3 annunci inediti, `awards` (2 e 18p), Recap HTML anti-XSS e isolamento Serata/Singola | **PASS** | Protezione 3 annunci Finale confermata (sia in `A2-T16` che in `t05.engine.test.ts`); `awards` 4 premi ok con 2 e 18p; `<script>x</script>` escapato in Recap HTML; Singola + Rivincita non intaccano Serata salvata. |

### D. Agente 3 — UI, Animazioni e Responsività (`turni/prove-QA-T06/agente-3/`)

| ID | Test | Stato | Dettagli |
| --- | --- | :---: | --- |
| A3-01 | Diagnosi timeout `/admin` pairing (`prove-T04.1/verifica.mjs:114`) | **FAIL (1/5) → PASS (post-fix)** | Race intermittente su `/admin` durante connessione socket (**BUG-1**, P2). Risolta e verificata con 2/2 esecuzioni complete di `prove-T04.1/verifica.mjs`. |
| A3-02 | Home, Piazza, Impostazioni (4 tab), Tutorial (9 schede), Sala con mouse/tastiera/touch | **PASS** | Focus visibile (`3px solid`), `Tab`/`Arrow`/`Enter`/`Escape` senza trappole, touch `tap` ok. |
| A3-03 | TV `720p`, `1080p`, `4K` + Sala 18p (corpi T06.2) e 20p compatta | **PASS** | Zero overflow/clipping con header/footer/QR; `Marta 1`/`Marta 2`, accenti, modalità compatta 20p attiva (`overlaps=0`). Nota estetica P3 su nome 28 car. a 3 righe (**CODEX-1**). |
| A3-04 | Telefoni `320×568`, `320×334`, `360×640`, `390×844` + bozze + scroll `/admin` | **PASS** | Zero overflow orizzontale; bozze `herd`/`takes` stabili; scroll `/admin` 18+ ok. *(Nota: input numerico `price` e drawer Regia già coperti da `QA-T02-C` e `Agente 1`.)* |
| A3-05 | Spettatori animati Piazza (`breeze` e `sunny`, T06.3) | **PASS** | Presenti solo in Piazza con 5–7 tessere (`pointer-events: none`, `aria-hidden="true"`), assenti altrove e con `<5` tessere; zero overlap 720p/1080p/4K; reazione sx/dx una alla volta con cooldown `>= 3,2 s` confermato. |
| A3-06 | Movimento ridotto (`prefers-reduced-motion` + `screen.reducedMotion`) | **PASS** | Spettatori, cheer, dirigibile e animazioni decorativi fermi (`data-motion="still"`). |
| A3-07 | Continuità animazioni T06.1 (`airship`, `lamb`) durante risposte e pausa | **PASS** | Nodo connesso e `currentTime` continuo (`250→618 ms`, `417→785 ms`) senza ripartenze; pausa congela (`[data-freeze="yes"]`, `632==632 ms`) e ripresa continua (`1070 ms`). |
| A3-08 | Apertura casse T06.1 e cassa scelta da `0 pt` | **PASS** | Casse positive con monete/stella (`delay=0s`), cassa scelta vuota evidenziata dorata `.winner` con apertura differita (`delay=0.12s`). Nota testo `+0 pt` (**CODEX-2**, P3). |

### E. Agente 4 — Audio (`turni/prove-QA-T06/agente-4/`)

| ID | Test | Stato | Dettagli |
| --- | --- | :---: | --- |
| A4-01 | Musica ed effetti separati a `100%`, `20%`, `0%` + tutto `0%` | **PASS** | Guadagni proporzionali (`0.950 / 0.190 / 0` musica, `0.530 / 0.106 / 0` FX); Musica `0%` zittisce anche in gioco; tutto `0%` blocca anche `Prova audio` (`muto`). |
| A4-02 | Attivazione iniziale (`Attiva musica` e gesto in Piazza) + `Pausa musica` menu | **PASS** | Sblocco Web Audio ok; *Pausa pranzo* avvia e rispetta `menuMuted` nei menu senza zittire la partita. Nota UX P3 aprendo Impostazioni dopo *Pausa musica* (**CODEX-3**). |
| A4-03 | Continuità loop *Pausa pranzo* (Home→Impostazioni→Piazza→Home→Sala) | **PASS** | `0` riavvii indebiti del loop lungo tutta la navigazione. |
| A4-04 | Transizioni temi (12/12 stati/giochi) + `rise` su cambio 1° posto (no parità) | **PASS** | 12/12 transizioni OK; `rise` scatta solo su cambio leader senza parità. |
| A4-05 | Pausa/ripresa da offset + ritorno Home + stress-test zero loop sovrapposti | **PASS** | Ripresa da `offset=0.901 s`; cambi rapidi ogni 35 ms + spam pausa/ripresa convergono sempre a `activeLoops=1` (fade-out 220 ms estinto pulitamente). |
| A4-06 | Quiz musicale (`song`): volume `100%/20%/0%` + isolamento assoluto su tutti i 5 step | **PASS** | In `prepare`, `listen`, `invite`, `perform` (canto) e `vote` `activeLoops=0`, `fx=0`, `osc=0` incluso `tv:testAudio` remoto; ripresa tema all'uscita da `song` OK. |
| A4-07 | Persistenza volumi dopo reload, 10/10 MP3 offline e assenza voci/battute | **PASS** | Volumi persistenti; 10/10 MP3 locali decodificati offline; `window.speechSynthesis` chiamato `0` volte; nessun controllo voce in Impostazioni. |

### F. Agente 5 — Prestazioni e Pacchetto Portatile (`turni/prove-QA-T06/agente-5/`)

| ID | Test | Stato | Dettagli |
| --- | --- | :---: | --- |
| A5-01 | Parità SHA-256 `app/dist/`, `app/assets/`, `app/content/` vs `BOTTO-Portable-Win64/` | **FAIL (P3) → PASS (post-fix)** | Pre-fix presenti **9 vecchi bundle orfani `tv-*`** (0,62 MB) in `BOTTO-Portable-Win64/app/dist/public/assets/` e `host.webp` non nell'assert di `build-portable.mjs` (**BUG-3**). Post-fix: `126/126` file identici, **`diffCount=0`**, `dataCount=0`, `138,23 MiB` totali, `0` file spoiler `.md`/`.txt`. |
| A5-02 | Avvio offline su copia temporanea con `PATH=""`, 36/36 risorse statiche `200 OK` | **PASS** | `runtime/node.exe` v24.18.0 avviato con `stderr=0`; 16 `icons/party/*.webp`, `prezzo-a.svg`, 10 MP3, 9 WebP scenery T06.1–T06.3 tutti `200 OK`; `pageerror=0`, `httpErrors=0`, `blockedExternal=0`. |
| A5-03 | Stress test 10 cicli (Home→Piazza→`price`/`cups`/2D→Reveal→Home) in Edge headless SwiftShader | **PASS** | Post-GC Heap stabile (`1,55 → 3,39 → 3,44 → 3,89 MB`), DOM Nodes (`237 → 360 → 642 → 416`), EventListeners (`19 → 24 → 26 → 26`), Server RSS (`69,38 → 73,58 → 75,83 → 76,34 MB`), WebGL riusati e stabili a `2/0/2` (`price` + `cups`). *(Misure headless SwiftShader: indicative di assenza leak, NON equivalgono agli FPS dell'hardware festa.)* |
| A5-04 | Verifica hardware reale festa (secondo PC, TV 4K fisica, Wi-Fi festa, telefoni iOS/Android) | **NON TESTATO** | Fuori perimetro dell'emulazione; riservato a **T07**. |

---

## 3. Difetti rilevati (severità P0–P3) e 4. Procedura di riproduzione

> **Nessun difetto P0 (bloccante) né P1 (critico) rilevato.**

| Codice | Sev. | Stato | Area | Sintesi e riproduzione |
| --- | :---: | :---: | --- | --- |
| **BUG-1** | **P2** | **Risolto (Neon)** | Client `/admin` | **Race intermittente sul pairing in `/admin` (`app/clients/admin/main.ts`)**. Riproduzione: aprire `/tv` → Piazza → `higher` → aprire `/admin`, compilare `#admin-code-input` e cliccare `#admin-pair-btn` mentre Socket.IO completa la connessione; in ~1/5 tentativi `render()` sostituiva `appRoot.innerHTML` staccando il pulsante o mostrando temporaneamente "Nessuna sala aperta" prima del primo snapshot (causa del timeout iniziale su `prove-T04.1/verifica.mjs:114`). |
| **BUG-2** | **P3** | **Risolto (Neon)** | Motore | **`renamePlayer` troncava a 20 caratteri invece di 28 (`app/server/engine.ts:328`)**. Riproduzione: entrare con nome 28 car. (accettato da `join`), poi rinominare da Regia con stringa di 28 car. → veniva troncata a 20. |
| **BUG-3** | **P3** | **Risolto (Neon)** | Packaging | **9 vecchi bundle orfani `tv-*` (0,62 MB) in `BOTTO-Portable-Win64/app/dist/public/assets/`** da sincronizzazioni incrementali precedenti + `host.webp` mancante nell'assert `REQUIRED_PARTY_ASSETS` di `build-portable.mjs` e `audit-content.mjs`. |
| **CODEX-1** | **P3** | **Aperto (Codex)** | UI TV | **Nome da 28 car. su 3 righe sfiora i piedi della figurina 3D in sala 18p (`app/clients/tv/console.css`)**. Riproduzione: entrare in sala 18p con `Alessandro Della Montagnola!` → vedi [02-sala-18p-4k.png](prove-QA-T06/agente-3/02-sala-18p-4k.png). Nessun overlap tra giocatori diversi. |
| **CODEX-2** | **P3** | **Aperto (Codex)** | UI TV | **Cassa scelta vuota mostra `+0 pt` (`app/clients/tv/game-stages.ts`)**. Riproduzione: rivelare Casse scegliendo la cassa da 0 punti → la card dorata `.winner` è ben distinguibile ma l'etichetta mostra `+0 pt` invece di `0 pt` / `Vuota` ([05-cassa-scelta-0pt.png](prove-QA-T06/agente-3/05-cassa-scelta-0pt.png)). |
| **CODEX-3** | **P3** | **Aperto (Codex)** | UX Audio TV | **Apertura Impostazioni riavvia *Pausa pranzo* anche dopo *Pausa musica* (`app/clients/tv/main.ts:346`)**. Riproduzione: Home → *Attiva musica* → *Pausa musica* → *Impostazioni* (anche su tab non-Audio) → musica riparte finché Impostazioni resta aperta. Da confermare se voluto come anteprima o da limitare alla sola tab Audio. |
| **CODEX-4** | **P3** | **Aperto (Codex)** | Specifica/Copy | **Verifica coerenza premi Casse (`[0, 25, 50]` nel server)** rispetto a eventuali testi/guide o mock di prova. |

---

## 5. Screenshot e prove salvate (`turni/prove-QA-T06/`)

Tutte le prove sono oscurate (nessun QR reale, nessun `pairingCode`, nessun selfie reale, nessuno screenshot della fase musicale):
- **Agente 1**: `agente-1/qa-multiplayer.mjs`, `agente-1/qa-browser-edge.mjs`, `agente-1/multiplayer-report.json`, `agente-1/browser-report.json`
- **Agente 2**: `agente-2/qa-suite.ts`, `agente-2/qa-extra.ts`, `agente-2/qa-suite.log`, `agente-2/qa-extra.log`
- **Agente 3**: `agente-3/qa_agente3.mjs`, `agente-3/qa_part2.mjs` e 6 screenshot oscurati:
  - [01-piazza-4k-spettatori.png](prove-QA-T06/agente-3/01-piazza-4k-spettatori.png) (Piazza 4K con spettatori T06.3 `breeze` e `sunny`)
  - [02-sala-18p-4k.png](prove-QA-T06/agente-3/02-sala-18p-4k.png) (Sala 18p 4K con corpi T06.2, `Marta 1`/`Marta 2` e nome 28 car.)
  - [03-sala-20p-1080p.png](prove-QA-T06/agente-3/03-sala-20p-1080p.png) (Sala 20p 1080p compatta)
  - [04-telefono-320x568.png](prove-QA-T06/agente-3/04-telefono-320x568.png) (Telefono piccolo `320×568`)
  - [05-cassa-scelta-0pt.png](prove-QA-T06/agente-3/05-cassa-scelta-0pt.png) (Cassa scelta da `0 pt` evidenziata `.winner`)
  - [06-piazza-720p-focus.png](prove-QA-T06/agente-3/06-piazza-720p-focus.png) (Piazza 720p con focus tastiera)
- **Agente 4**: `agente-4/qa-audio.mjs`, `agente-4/qa-audio-results.json`
- **Agente 5**: `agente-5/run-qa.mjs`, `agente-5/report.json`

---

## 6. Correzioni effettuate e file modificati (solo bug tecnici)

Nessuna modifica alla direzione artistica, alle scene, ai personaggi, alle animazioni, alle musiche o ai contenuti.

| File | Modifica |
| --- | --- |
| `app/clients/admin/main.ts` | Fix **BUG-1**: aggiornamento in-place di `#admin-pair-btn.disabled` alla connessione socket senza distruggere `appRoot.innerHTML`, lettura live del valore di `#admin-code-input` al clic, guardia anti-doppio invio `pairingInFlight` e stato transitorio `Sincronizzazione regia…` (`awaitingSnapshot`) fino al primo `snapshot`. |
| `app/server/engine.ts` | Fix **BUG-2**: allineato limite di `renamePlayer` da `20` a `28` caratteri (coerente con `join`). |
| `app/tests/t05.engine.test.ts` | Aggiunta asserzione di regressione su `renamePlayer` a 28 caratteri. |
| `app/tools/audit-content.mjs` & `app/tools/build-portable.mjs` | Fix **BUG-3**: aggiunto `host.webp` in `REQUIRED_PARTY_ASSETS` (`16/16` WebP verificati). |
| `BOTTO-Portable-Win64/` | Ricostruita pulita via `npm.cmd run package:win` dopo verifica `data/` vuota (`138,23 MiB`, `126/126` file `dist/` allineati, `0` orfani, `0` file in `data/`). |

---

## 7. Test di regressione dopo le correzioni

Tutti rieseguiti **dopo** le modifiche e la rigenerazione del pacchetto portatile (esito **100% PASS**):
- `npm.cmd run check:all` → **76/76 test** (17 file), `16/16 WebP (2,42 MB) + Logo A`, `36/36` clip, build `0` warning.
- `npm.cmd run simulate -- --players 18` → **PASS**.
- `node turni/prove-T02-A/tempi.mjs` → **PASS** (`0` spettatori dopo 2 errori audio).
- `node turni/prove-T03/durata-ora.mjs` → **PASS** (`43,3 min` / `55,7 min`).
- `node turni/prove-T04.1/verifica.mjs` × **2 esecuzioni consecutive** → **2/2 PASS** (`D2 ok`, `OK T04`).
- `node turni/prove-T04.2/verifica.mjs` → **PASS** (`Motion OK`).
- `node turni/prove-T06-C/verifica.mjs` (sulla portatile aggiornata) → **PASS** (`decoded 10 loops 2`).
- `node turni/prove-T06.1/verifica.mjs` → **PASS**.
- `node turni/prove-T05/verifica-portatile.mjs` (su `BOTTO-Portable-Win64/runtime/node.exe` con `PATH=""`) → **PASS** (`7/7` giochi su `/api/health`, `0` file residui in `data/`).
- Controllo parità `app/dist/` vs `BOTTO-Portable-Win64/app/dist/`: `distFiles=126`, `diffCount=0`, `dataCount=0`, `totalMiB=138.23`.

---

## 8. Problemi da affidare a Codex (tutti P3 opzionali, non bloccanti)

1. **CODEX-1 (`app/clients/tv/console.css`)**: margine inferiore della pillola nome su 3 righe (`28` caratteri) nella sala a 18 giocatori per evitare che tocchi i piedi della figurina 3D.
2. **CODEX-2 (`app/clients/tv/game-stages.ts`)**: cambiare `+0 pt` in `0 pt` (o `Vuota`) sulla cassa senza premio.
3. **CODEX-3 (`app/clients/tv/main.ts:346`)**: valutare se dopo *Pausa musica* l'anteprima in Impostazioni debba attivarsi solo aprendo la tab *Audio* invece di qualsiasi tab.
4. **CODEX-4**: confermare allineamento testi/regole sul valore effettivo dei premi delle tre casse (`[0, 25, 50]`).

---

## 9. Verifiche ancora necessarie con hardware reale (T07)

Nessuno dei seguenti punti è stato dichiarato superato dall'emulazione e va eseguito realmente in **T07**:
1. **Secondo PC Windows senza Node installato**: copia di `BOTTO-Portable-Win64/`, esecuzione di `Configura-Firewall-BOTTO.bat` e `Avvia-BOTTO.bat` senza connessione Internet.
2. **TV 4K fisica dal divano**: fluidità reale (GPU del PC festa, 2 contesti WebGL `price`/`cups`, sprite T06.1–T06.3), contrasto, leggibilità e bilanciamento volume reale delle casse TV (incluso *Indovina la canzone* dal vivo con canto e voto).
3. **Smartphone fisici iOS (Safari) e Android (Chrome)** sullo stesso Wi-Fi della festa offline: scansione QR reale, tastiere native e zoom input, scatto selfie reale da fotocamera, trascinamento touch della leva e del biglietto grattabile, rientro dopo blocco schermo / cambio app.
4. **Prova di comprensione umana con almeno 2 persone senza suggerimenti**: prima esitazione su ingresso, Hot Take voto vs stima, Scopri/leva, lettura punteggio e avanzamento.
5. **Prova operativa di emergenza sul PC festa**: chiusura improvvisa del terminale e riavvio con ripresa automatica in pausa, codice recupero 4 cifre e backup SQLite.

---

## 10. Valutazione complessiva della preparazione per T07

**PRONTO PER REVISIONE RAPIDA DI CODEX E AVVIO T07 (GO con riserva hardware T07).**
- **0 difetti P0/P1** su stabilità multiplayer (fino a 18 client), punteggi, anti-leak/anti-exploit, audio/isolamento quiz, animazioni T06.1–T06.3, memoria/WebGL e pacchetto portatile offline.
- L'unico difetto **P2** emerso (race su `/admin` pairing) e i due **P3** tecnici (`renamePlayer` 28 car. e pulizia orfani nella portatile) sono già stati risolti e verificati con regressione completa.
- Restano solo 4 minuzie **P3** di rifinitura estetica/UX per Codex (nessuna rischia di rovinare la serata del 31) e l'indispensabile prova fisica sul PC, TV 4K e telefoni reali in **T07**.
