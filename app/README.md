# BOTTO! · Applicazione (`app/`)

Applicazione multiplayer locale offline per Capodanno 2026 (spec `0.3.1`, **7 minigiochi + 2 intermezzi + Gran Finale & Pagelle**).

## Requisiti verificati

- **Node.js:** `v24.18.0` (richiede Node >= 24 per `node:sqlite`)
- **npm:** `11.6.2`
- **Stack:** TypeScript 5.8, Vite 6, Express 5, Socket.IO 4, `node:sqlite`, Zod 3, QRCode, Vitest 3, Three.js (pronto per T02 di Codex)

## Comandi principali (dalla cartella `BOTTO/app/`)

```bash
npm install                        # Installa le dipendenze locali
npm run check:all                  # Verifica completa: TypeScript + audit contenuti + check canzoni + build + 40 test
npm run check                      # Solo verifica tipi TypeScript (tsc --noEmit)
npm run audit:content              # Audit integrità di tutti i pacchetti offline (100% anti-spoiler)
npm run check:songs                # Conteggio clip audio locali pronte (100% anti-spoiler)
npm run sanitize:songs             # Verifica tracce audio e rimuove eventuali tag ID3 / copertine
npm test                           # 40 test automatici su 12 suite
npm run build                      # Compila client (/tv, /, /admin) in dist/public e server in dist/server
npm run party                      # Avvia la build compilata OFFLINE (porta 3000)
npm run dev                        # Sviluppo con server + Vite HMR (TV su http://localhost:5173/tv)
npm run simulate -- --players 3    # Simulazione Il prezzo giusto con 3 client Socket.IO
npm run simulate -- --players 18   # Simulazione Serata multi-gioco completa (6 giochi + intermezzo) con 18 client
```

Su Windows:
- **Prima volta:** doppio clic su `BOTTO/Configura-Firewall-BOTTO.bat` (apre TCP `3000` sul Wi-Fi privato).
- **Avvio festa:** doppio clic su `BOTTO/Avvia-BOTTO.bat` (usa `tools/launcher.mjs` e apre `/tv`).
- **Guida rapida pre-serata:** `BOTTO/GUIDA-SERATA.md`.

## Percorsi e superfici

- `http://127.0.0.1:3000/tv` — Vista TV pubblica + Home/Piazza/Impostazioni sul PC host
- `http://<IP-LAN>:3000/` — Controller mobile + drawer Regia completo
- `http://<IP-LAN>:3000/admin` — Regia privata dedicata (richiede codice a 6 cifre stampato sul PC)
- `http://127.0.0.1:3000/tv?dev=1` — Modalità sviluppo TV per Codex (barra fasi + toggle `TvScene`)

## Struttura modulare delle cartelle

- `shared/` — Contratti operativi (`contracts.ts`) e validatori Zod (`schemas.ts`)
- `registry/` — Unico punto centrale di registrazione dei 7 giochi + intermezzi (`index.ts`)
- `games/` — Moduli puri e autonomi (`price`, `higher`, `takes`, `herd`, `hues`, `song`, `cups`, `intermezzo`)
- `content/` — Contenuti reali offline verificati (`price/` 50 foto, `higher/` 49 coppie, `herd/` 48 domande, `takes/` 45 frasi, `song/` 36 clip MP3 senza tag ID3)
- `server/` — Architettura server separata per responsabilità:
  - `engine.ts` (ciclo vita sessione, persistenza, timer, controlli live)
  - `engine-types.ts` (tipi e configurazione tempi)
  - `module-dispatch.ts` (dispatch centralizzato ai 7 giochi + intermezzi)
  - `awards.ts` (calcolo Pagelle fine Serata)
  - `db.ts` (SQLite WAL + ledger atomico + backup `VACUUM INTO`)
  - `recap.ts` (esportazione automatica HTML *Ricordo della Serata* in `data/storico/`)
  - `settings.ts`, `selfies.ts`, `content-loader.ts`, `network.ts`, `app.ts`, `index.ts`
- `clients/tv/` — Client TV modulare:
  - `main.ts` (shell Home/Piazza/Impostazioni/Lobby/Classifica + wiring Socket e DevBar)
  - `scene-host.ts` (unico canvas `#tv-scene-canvas` e ciclo `TvScene` per Codex)
  - `game-stages.ts` (renderer modulari dei 7 giochi + animazione 60fps `cups`)
  - `audio.ts` (sblocco autoplay, Test Audio TV, playback/fade-out `song`)
  - `copy.ts` (**punto centralizzato per Astra/Codex** su titoli e slot tutorial/testi)
- `clients/phone/` — Controller mobile + check-in selfie + codice recupero + drawer Regia
- `clients/admin/` — Regia privata dedicata (condivide UI e comandi live con il drawer del telefono tramite `clients/shared/regia-ui.ts`)
- `clients/shared/styles/` — Stili suddivisi in `tokens.css`, `tv.css`, `phone-admin.css`, `games.css` (importati da `clients/shared/styles.css`)
- `tools/` — `launcher.mjs`, `simulate.ts`, `audit-content.mjs`, `check-songs.mjs`, `sanitize-songs.mjs`, `import-content.mjs`
- `tests/` — 12 suite automatiche (40 test)

## Punto di montaggio `TvScene` per Codex (T02)

1. **Canvas unico:** `#tv-scene-canvas` dentro `#tv-scene-layer` gestito da `clients/tv/scene-host.ts`.
2. **Interfaccia:** `TvScene` definita in `shared/contracts.ts` (`prepare`, `sync`, `render`, `dispose`).
3. **Scena provvisoria attuale:** `games/price/scene.ts` (`ProvisionalPriceTvScene`, ora limitata al solo gioco `price`/Finale per non sporcare Piazza e gli altri giochi).
4. **Controlli dev in `/tv?dev=1`:** `window.__BOTTO_TV_DEV__` (`mountScene`, `setSceneEnabled`, `getFixtures`, `jumpToPhase`, `getCurrentSnapshot`).
