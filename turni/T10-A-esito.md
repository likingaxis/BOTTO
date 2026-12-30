# BOTTO! · Esito T10-A (Importazione reale unificata, durate/duplicati reali, Rullino & copertura 12+2)

**Data:** 29 dicembre 2026  
**Stato:** COMPLETATO E VERIFICATO (`115/115` test + `14/14` PASS Edge CDP + `EXIT 0` su `controllo-personali.mjs`)  
**Regola anti-spoiler:** solo conteggi, tempi, percorsi e stato verifica (ZERO soluzioni, anni, età, titoli o nomi reali).

---

## 1. A1 · Importazione reale senza ricompilare (unica definizione di «valido»)

- **Difetto T10.0 riprodotto prima del fix:** `node ../turni/prove-T10.0/controllo-personali.mjs` usciva con `EXIT 1` (`Prima { year: 36, age: 20, frames: 4 }` → `Dopo { year: 37, age: 20, frames: 4 }`, incremento mancante `['age', 'frames']`).
- **Soluzione unificata:**
  - `app/server/content-loader.ts`: `loadCustomContentReport()` valida e carica ora anche `age.csv`/`age.tsv` (date rigorose `YYYY-MM-DD`, compleanno/29 febbraio, foto sicura in `media/`, ID stabili da contenuto, deduplica) e `frames.csv`/`frames.tsv` (3 foto ordinate in `media/`, varianti `;`, ID stabili da contenuto, scarto selettivo se manca una foto o c'è doppione). `loadRealAgePack()` e `loadRealFramesPack()` uniscono base + personali esattamente come `price`, `higher`, `herd`, `takes`, `year`, `roll`, `sketch`.
  - `app/tools/check-custom-content.mjs`: delega direttamente a `loadCustomContentReport()` quando `dist/server/` è presente (unica definizione di «valido», zero divergenze).
- **Verifica indipendente dopo il fix:**
  - `node ../turni/prove-T10.0/controllo-personali.mjs` (da `BOTTO/app`): **`EXIT 0 PASS`** (`{ year: 36, age: 20, frames: 4 }` → `{ year: 37, age: 21, frames: 5 }`).
  - `app/tests/t10a-custom-import.test.ts` (**PASS**): aggiunta `+1` su `age`, `frames`, `year`, `roll`, `sketch` con PNG sintetici, accesso HTTP `200` a `/media/age/:id` e `/media/frames/:id-1..3`, partita giocata con punteggio, scarto selettivo di righe difettose/doppioni/foto mancanti, rimozione → ritorno esatto ai conteggi base senza ricompilare.

---

## 2. A2 · Catalogo, tetti mani, estensioni 12–18 min e audit durate/duplicati reali

- **Separazione catalogo / selezione Serata:** `app/server/settings.ts` mantiene i **7 storici** come selezione predefinita della Serata (nessuna attivazione automatica dei 12). `getContentDiagnostics()` espone `unavailableReasons` per eventuali canali privi di materiale.
- **Tetti mani e `extend15` mirato (`app/server/engine.ts`):**
  - Tetti sani per gioco in Serata: `sketch: 1` mano (a 15p = ~120 s di soli tratti + discussione + voto), `roll: 1` mano, `frames: max 2`, giochi rapidi fino a `questionTotal`.
  - `selectDurationTargetedExtensionBlock()` compone l'estensione `extend15` mirando a **12–18 min** sui soli contenuti residui mai usati, escludendo `item-23` (tutorial) e riservando le 3 schede Finale.
  - Aggiunto `engine.getActiveContentId()` per leggere i veri ID contenuto del server (mai `roundId`).
- **Audit durate & rilevatore duplicati (`app/tools/measure-durations.mjs`, `app/tests/t10a-durations-and-dupes.test.ts`):**
  - `ContentDuplicateTracker` distingue chiaramente un secondo passo della stessa domanda (stesso `roundId` → **non** duplicato) da una ripetizione reale (diverso `roundId` → **intercettata**, dimostrato con duplicato volontariamente iniettato in test!).
  - Misure oneste su 15 profili (timer server separato da pause sala/discussione, con uscite/rientri e riavvio SQLite, **0 duplicati reali**, Finale sempre disponibile):
    - **Giro breve 7 giochi (veloce ~35%):** `timer = 8.5 min` (`previsto = 14.2 min`) · `23` ID unici · `7` canali.
    - **Prima ora 7 giochi (3 blocchi, ~90% timer):** `timer = 35.1 min` (`previsto = 37.5 min`) + `pause = 2.0 min` = `37.1 min` (+ discussioni libere di sala) · `63` ID unici · `7` canali.
    - **Prima ora + 1 estensione (`extend15`):** `timer = 44.2 min` + `pause = 3.0 min` = `47.2 min` (**`+9.1 min` timer puro** + pause/discussioni sala ≈ 12–15 min reali) · `79` ID unici.
    - **12 giochi + 16 estensioni (con riavvio + uscite/rientri):** `timer = 203.0 min` (`previsto = 226.2 min`) + `pause = 18.0 min` = `221.0 min` · `300` ID unici · **`0` duplicati** · `12` canali · `Finale = OK`.

---

## 3. A3 · Rullino, copertura `simulate.ts` (12+2) e prove Edge CDP (14/14 PASS)

- **Rullino (`app/server/module-dispatch.ts`, `app/tests/roll.test.ts` 4/4 PASS):**
  - Finestra di voto scalata automaticamente su `totalPages` (`Math.max(rollVoteMs, totalPages * 10s + 8s)`, es. `38 s` per 15 foto / 3 pagine da 5).
  - Verificati: `0` voti → `winnerPlayerIds: []` e `0` punti; parità al 1° posto → tutti i primi in `winnerPlayerIds` con frazione `1`; gallerie `2`, `5`, `6`, `15` foto con paginazione stabile da pagina 1; foto isolate dai selfie e HTTP `404` dopo purge.
- **`npm.cmd run simulate -- --players 18`:** **PASS** — copre separatamente **12/12 giochi** (`age, cups, frames, herd, higher, hues, price, roll, sketch, song, takes, year`, con `song` completo: ascolto → titolo → canto → voto) + **2/2 intermezzi** (`bandSlot`, `chests`) + caso `song` audio KO.
- **Prove Edge CDP (`BOTTO/turni/prove-T10-A/verifica-t10a.mjs`):** **14/14 PASS** (`0` errori console/HTTP, `0` overlap, `0` overflow):
  - `A1-CONTROLLO-PERSONALI`: `EXIT 0` indipendente.
  - `PIAZZA-11-EXACT` (`11 === 11`) e `PIAZZA-12-EXACT` (`12 === 12` in griglia 4×3 su `useRealContent: true`).
  - `ROLL-2/5/6/15-PAGES`, `ROLL-ZERO-VOTES`, `ROLL-TIE-WINNERS` (`winners=2`), `SENSOR-ROLL-6/15-PAUSED-TV`.
  - Galleria & video MP4 continui: [prove-T10-A/index.html](prove-T10-A/index.html), [prove-T10-A/risultati.json](prove-T10-A/risultati.json), [roll-rotation.mp4](prove-T10-A/roll-rotation.mp4), [sketch-draw.mp4](prove-T10-A/sketch-draw.mp4).

---

## 4. Confini rispettati e limiti rimasti

- **File modificati/creati (solo perimetro T10-A):**
  - `app/server/content-loader.ts`, `app/server/engine.ts`, `app/server/module-dispatch.ts`
  - `app/tools/check-custom-content.mjs`, `app/tools/measure-durations.mjs`, `app/tools/measure-durations.d.mts`, `app/tools/simulate.ts`
  - `app/tests/roll.test.ts`, `app/tests/t10a-custom-import.test.ts`, `app/tests/t10a-durations-and-dupes.test.ts`
  - `BOTTO/turni/prove-T10-A/*`, `BOTTO/turni/T10-A-esito.md`, `BOTTO/ROADMAP-T10.md`, `BOTTO/STATO.md`
- **NON toccati:** `app/clients/`, `app/assets/`, `app/shared/`, `BOTTO-Portable-Win64-T07-7giochi/`, `BOTTO-Portable-Win64-T09-12giochi/`.
- **Limiti rimasti:**
  - Le copie portatili `T07` e `T09` non sono state rigenerate in questo turno per salvaguardare gli snapshot storici; la terza copia aggiornata verrà impacchettata in **T11** dopo **T10-B/C/D/E** di Codex.
  - Le prove fisiche reali con Luca (PC festa, TV 4K dal divano, Wi-Fi offline, iPhone + Android, audio reale) restano aperte per T11.
