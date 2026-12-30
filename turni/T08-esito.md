# BOTTO! · Esito T08 (Cinque espansioni: Anno, Rullino, Disegno, Età, Fotogrammi)

**Data:** 29 dicembre 2026  
**Stato:** COMPLETATA E VERIFICATA (ZERO spoiler su anni, soluzioni, età, titoli o parole reali)

---

## 1. Riepilogo delle cinque espansioni integrate

| Espansione | ID | Min. attivi | Contenuti validi (giocabili) | Demo separati | Scarti in ricerca | Regole e test chiave |
|---|---|---:|---:|---:|---:|---|
| **T08-A · Indovina l’anno** | `year` | 2 | **36** eventi (1995–2024) | 2 | 0 | 12 s, `max(0, 1 - d/10)`, zero bonus velocità, linea del tempo TV + evidenza «Fuori epoca!», tastierino 4 cifre (`tests/year.test.ts` 3/3) |
| **T08-B · Sfida Rullino** | `roll` | 3 | **38** temi | 2 | 0 | 45 s upload (canvas JPEG `<= 1 MB`, EXIF rimossi via `RollMediaStore`, URL casuali di sessione, purge a fine partita) + galleria anonima a pagine da 5 + voto senza autovoto (`<2` foto annulla senza penalità) (`tests/roll.test.ts` 3/3) |
| **T08-C · Un tratto di troppo** | `sketch` | 4 | **128** parole (8 categorie × 16) | 1 | 0 | Categoria pubblica, parola privata tranne infiltrato, 1 linea continua `[0,1]` per turno (8 s), discussione 30 s, accusa + ballottaggio unico, infiltrato assente annulla senza punti (`tests/sketch.test.ts` 3/3) |
| **T08-D · Indovina l’età** | `age` | 2 | **20** ritratti Wikimedia CC | 1 SVG | 2 | Etichetta sempre visibile «Età nella foto», fasce 5 anni configurabili, passo 1 (8 s, 100%) vs passo 2 con indizio (6 s, `×0.8`), calcolo compleanno giorno prima/dopo + 29 febbraio (`tests/age.test.ts` 3/3) |
| **T08-E · Fotogrammi** | `frames` | 2 | **4** opere (**12** JPG neutri) | 1 (3 SVG) | 10 | 3 finestre progressive (7 s), frazioni `1`, `2/3`, `1/3`, normalizzazione accenti/punteggiatura con distinzione sequel/numeri, salto immediato se tutti indovinano, scarto tripletta se manca un file (`tests/frames.test.ts` 3/3) |

---

## 2. Moduli, media, UI, tutorial e contenuti personali

- **Moduli puri e pacchetti:** `app/games/{year,roll,sketch,age,frames}/{public,server,content}.ts`, `app/server/roll-media.ts`, `app/content/{year,roll,sketch,age,frames}/pack.json` (+ `media/` per `age` e `frames`).
- **Icone originali stile Wii/Piazza:** `app/assets/icons/{year,roll,sketch,age,frames}.svg`.
- **UI TV + Telefono + Piazza 12 canali:** `app/clients/tv/game-stages.ts`, `main.ts`, `deck.css`, `console.css`, `show.css`, `scenery.css`, `navigation.ts`; `app/clients/phone/main.ts`, `touch.css`.
- **Mini-tutorial animati + Guida 14 voci (`12` giochi + `2` intermezzi):** `app/clients/tv/copy.ts`, `lessons.ts`, `lesson.css` (zero spoiler verificato automaticamente su tutti i 9 `pack.json`).
- **Contenuti personali senza ricompilare:** aggiunti modelli e validazione `check:custom` per `year.csv`, `roll.txt`, `sketch/*.txt`, `age.csv`, `frames.csv` in `BOTTO/contenuti-personali/` (con `esempi/` sempre isolata).
- **Retrocompatibilità:** `hydrateSession` inizializza le nuove code mancanti permettendo la ripresa pulita delle sessioni SQLite salvate prima di T08 (`tests/t08.integration.test.ts` 2/2 PASS).

## 3. Verifiche eseguite

- Unit + integrazione T08: `tests/year.test.ts` (3/3), `tests/roll.test.ts` (3/3), `tests/sketch.test.ts` (3/3), `tests/age.test.ts` (3/3), `tests/frames.test.ts` (3/3), `tests/t08.integration.test.ts` (2/2) — **17/17 PASS**.
- Simulazione completa 18 giocatori su tutti i canali (`npm.cmd run simulate -- --players 18`): **PASS** (`12` canali completati).
- Collaudo visivo Edge CDP (`turni/prove-T09/verifica-t09.mjs`): **0 errori console/HTTP, 0 overlap, 0 overflow, 5/5 tutorial T08 PASS, 5/5 giochi TV+telefono PASS**.
