# BOTTO! · Esito T09 (Integrazione finale 12 giochi, candidato portatile e passaggio a Codex T10)

**Data:** 29 dicembre 2026  
**Stato:** COMPLETATO — PRONTO PER **T10 · Codex (ragionamento alto)**  
**Regola anti-spoiler:** questo documento riporta solo conteggi, tempi, percorsi e stato verifica (ZERO titoli, anni, età, prezzi o soluzioni reali).

---

## 1. Due pacchetti portatili autonomi separati e verificati

1. **Copia protetta 7 giochi per il 31 dicembre (T07):** `BOTTO/BOTTO-Portable-Win64-T07-7giochi/` (`149.13 MB`, `2.341` file, `app/data/` vuota). Vedi [T07-esito.md](T07-esito.md).
2. **Candidato completo 12 giochi (T09):** `BOTTO/BOTTO-Portable-Win64-T09-12giochi/` (`149.41 MB`, `2.381` file, Node `v24.18.0` embedded, `app/data/` vuota, `contenuti-personali/` + `Controlla-Contenuti.bat` inclusi).
   - Verificato da directory isolata con il proprio `runtime/node.exe`: `/api/health` (**12/12 giochi attivi**), `/api/host-info`, `/tv`, `/`, `/admin` HTTP `200`, font offline `Nunito` + `Fredoka` `.woff2` HTTP `200`, seconda partita pulita, `check-custom-content.mjs` 0 errori.
   - `BOTTO-Portable-Win64-T05-riserva/` e `BOTTO-Portable-Win64/app/data/` non toccati.

---

## 2. Tabella completa dei 12 giochi e 2 intermezzi

| Canale | ID | Modalità | Avvio | Contenuti validi | Tempi configurati (open / reveal / standings) | Prove | Limiti / Note | File di riferimento |
|---|---|---|---|---|---|---|---|---|
| **Alto o basso** | `higher` | Singola + Serata | Piazza / Serata | **36** coppie (`72` foto) | `12s` · `7s/11s` · `8s` · intro `6s` | Unit + Edge `24/24` (T06.6-B) + Sim 18p | 0 pareggi | `app/games/higher/*`, `clients/tv/game-stages.ts`, `clients/shared/higher-format.ts` |
| **Il prezzo giusto** | `price` | Singola + Serata + Finale | Piazza / Serata | **53** giocabili (`54` = `1` tut. + `3` fin. + `50` ord.) | `15s` · `7s/11s` · `8s` · intro `10s` (voce B) | Unit + Edge T06.6-C + Sim 18p | `item-23` riservato tutorial | `app/games/price/*`, `clients/tv/price.{ts,css}` |
| **Hot Take** | `takes` | Singola + Serata | Piazza / Serata | **45** affermazioni | `12s` voto + `12s` % · `7s/11s` · intro `12s` | Unit + Edge T06.6-C + Sim 18p | Voto Sì/No 100% anonimo | `app/games/takes/*`, `clients/tv/game-stages.ts` |
| **Mente alveare** | `herd` | Singola + Serata | Piazza / Serata | **48** domande (`24` gregge, `24` gemello) | `18s` + `12s` merge · `7s/11s` · intro `8s` | Unit + Edge T06.6-C + Sim 18p | Regia `merge` gruppi | `app/games/herd/*`, `clients/tv/game-stages.ts` |
| **Bicchieri matti** | `cups` | Singola + Serata | Piazza / Serata | Procedurale (illimitato) | peek `3.5s` + shuffle + pick `10s` · intro `6s` | Unit + Edge T06.6-C + Sim 18p | Volti solo al reveal | `app/games/cups/*`, `clients/tv/game-stages.ts` |
| **Sfumature** | `hues` | Singola + Serata | Piazza / Serata | Procedurale (illimitato) | indizio `18s` + scelta `15s` · intro `8s` | Unit + Edge T06.6-C + Sim 18p | Min. 3 attivi | `app/games/hues/*`, `clients/tv/game-stages.ts` |
| **Indovina la canzone** | `song` | Singola + Serata | Piazza / Serata | **36/36** clip MP3 locali | ascolto `25s` + canto `20s` + voto `10s` · intro `7s` | Unit + `check:songs` 36/36 + Edge T06.7 | Audio quiz isolato | `app/games/song/*`, `clients/tv/soundtrack.ts` |
| **Indovina l’anno** | `year` | Singola + Serata | Piazza / Serata | **36** eventi (+2 demo) | `12s` · `7s/11s` · `8s` · intro `7s` | Unit 3/3 + Int. + Edge T09 + Sim 18p | Min. 2 attivi | `app/games/year/*`, `content/year/pack.json` |
| **Sfida Rullino** | `roll` | Singola + Serata | Piazza / Serata | **38** temi (+2 demo) | upload `45s` + voto `20s` · intro `9s` | Unit 3/3 + Int. + Edge T09 + Sim 18p | Min. 3 attivi; foto purge a fine partita | `app/games/roll/*`, `server/roll-media.ts` |
| **Un tratto di troppo** | `sketch` | Singola + Serata | Piazza / Serata | **128** parole (8 cat. + 1 demo) | `8s`/turno + `30s` disc. + `18s` voto · intro `11s` | Unit 3/3 + Int. + Edge T09 + Sim 18p | Min. 4 attivi | `app/games/sketch/*`, `content/sketch/pack.json` |
| **Indovina l’età** | `age` | Singola + Serata | Piazza / Serata | **20** ritratti CC (+1 SVG demo) | `8s` passo 1 + `6s` indizio (`×0.8`) · intro `8s` | Unit 3/3 + Int. + Edge T09 + Sim 18p | 2 scarti in ricerca | `app/games/age/*`, `content/age/*` |
| **Fotogrammi** | `frames` | Singola + Serata | Piazza / Serata | **4** opere / `12` JPG (+1 demo) | `7s` × 3 frame · intro `8s` | Unit 3/3 + Int. + Edge T09 + Sim 18p | 4 opere libere (10 scarti CC/PD); ampliabile via `frames.csv` | `app/games/frames/*`, `content/frames/*` |
| **Le tre casse** *(intermezzo)* | `cards` (`chests`) | Solo Serata | Automatico tra manche | Procedurale | scelta `15s` · reveal `7s` | Unit + Edge T06.6-C/T06.7 | 1 volta a serata | `app/games/intermezzo/cards-server.ts` |
| **La slot delle bande** *(intermezzo)* | `cards` (`bandSlot`) | Solo Serata | Automatico tra manche | Procedurale | gratta `12s` + tira `10s` + gira `4s` | Unit + Edge T06.6-C/T06.7 + Sim 18p | 1 volta a serata | `app/games/intermezzo/band-slot-server.ts` |

---

## 3. Regressione integrata e misure di durata

- `npm.cmd run check:all` (`BOTTO/app`): **PASS** (`tsc` 0 errori, `audit:content` 0 errori, `check:songs` 36/36, `vite build` + server build OK, **29 file / 111/111 test PASS**).
- `npm.cmd run check:custom`: **PASS** (`0` errori, `esempi/` ignorata).
- `npm.cmd run simulate -- --players 18`: **PASS** (`18` giocatori, **12 canali completati**).
- `node tools/measure-durations.mjs` (15 profili, uscite/rientri, 0 duplicati, Finale sempre disponibile):
  - **Giro breve** (6 giochi × 2 quesiti): `~7.2 min` timer server puro (`~12–15 min` reali con pause sala) · `15` quesiti · `6` canali.
  - **Prima ora** (3 blocchi × 4 giochi × 3 quesiti): `~17.7 min` timer puro su 3 quesiti (`~43 min` timer puro / `~55–60 min` reali con 4 quesiti + pause e risate).
  - **Singola estensione `+15 min` (`extend15`):** `+4.6 min` timer puro su 4 giochi × 3 quesiti (`~12–15 min` reali con 4 quesiti e discussioni).
  - **Massimo sostenibile** (12 giochi × 2 quesiti + `16` estensioni): **`~246.4 min` (~4,1 ore di solo timer puro, >5 ore reali con pause e chiacchiere)** · `401` quesiti · `0` duplicati · `Finale` sempre disponibile.

---

## 4. Indice locale delle prove e galleria per Codex T10

- **Galleria master T09 (17 screenshot: Home, Piazza 12 canali, Guida 14 voci, 5 espansioni TV+Telefono, 5 tutorial T08):** [prove-T09/index.html](prove-T09/index.html) · [prove-T09/risultati.json](prove-T09/risultati.json)
- **Prove T06.6-A (B1/B2–B3/B8, 2/6/15 profili):** [T06.6-A-esito.md](T06.6-A-esito.md) · [prove-T06.6-A/risultati.json](prove-T06.6-A/risultati.json)
- **Prove T06.6-B (Alto o basso 24/24 PASS):** [T06.6-B-esito.md](T06.6-B-esito.md) · [prove-T06.6-B/report-raw.json](prove-T06.6-B/report-raw.json)
- **Prove T06.6-C + T06.7 (7 giochi, B6 «Chi gioca?», 7 tutorial):** [T06.6-C-esito.md](T06.6-C-esito.md) · [T06.7-esito.md](T06.7-esito.md) · [prove-T06.6-C/report-raw.json](prove-T06.6-C/report-raw.json)
- **Contenuti esterni e T07/T08:** [T06.6-D-esito.md](T06.6-D-esito.md) · [T07-esito.md](T07-esito.md) · [T08-esito.md](T08-esito.md)

---

## 5. Punti di sostituzione centralizzati per Codex T10

| Asset / Aspetto | Dove sostituire in un solo punto |
|---|---|
| **Icone 12 canali + Logo A** | `app/assets/icons/{higher,prezzo,prezzo-a,takes,herd,hues,cups,song,year,roll,sketch,age,frames}.svg` (mappate in `app/registry/index.ts`, `clients/tv/copy.ts`, `clients/phone/main.ts`) |
| **Fondali e oggetti 3D Piazza** | `app/assets/icons/party/*.webp` (`16` file) e negozio 3D `app/games/price/{shop,scene,caption}.ts` |
| **Stile TV / Telefono / Gesti** | TV: `app/clients/tv/{show,scenery,deck,console,price,lesson}.css` e `game-stages.ts`; Telefono: `app/clients/shared/styles/handset.css`, `app/clients/phone/{main.ts,touch.css}` |
| **Testi, titoli e copioni tutorial** | `app/clients/tv/copy.ts` (`GAME_TITLES`, `GAME_TUTORIAL_SLOTS`), `app/clients/tv/lessons.ts` |
| **Audio musica e agganci voce tutorial** | Musica/SFX: `app/clients/tv/soundtrack.ts`; agganci voce pronti per T10: campo `audioClip: 'tutorial/<gioco>.wav'` in `GAME_TUTORIAL_SLOTS` (`copy.ts`, voce B Prezzo già attiva) |
| **Durate fasi e ritmi B8** | `app/server/engine-types.ts` (`DEFAULT_TIMINGS`, `GAME_FIRST_INTRO_MS`) |
| **Contenuti personali senza rebuild** | `BOTTO/contenuti-personali/` + comando `npm run check:custom` (o `Controlla-Contenuti.bat` nel portatile) |

---

## 6. Prove fisiche reali ancora mancanti (NON simulate)

- [ ] **PC della festa + TV 4K dal divano (3–4 m):** verifica leggibilità, contrasto, proporzioni Piazza a 12 canali e audio su speaker TV.
- [ ] **Wi-Fi offline + iPhone (Safari) & Android (Chrome):** scansione QR reale, ingresso B6 «Chi gioca?», upload foto camera/galleria reale su *Sfida Rullino*, disegno dito su *Un tratto di troppo*, ghiera *Indovina l’età*.
- [ ] **Cronometraggio dal vivo con persone reali:** misurare giro breve, prima ora e un blocco `+15 min` con discussioni e pause reali.
