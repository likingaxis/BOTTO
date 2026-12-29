# T05 · D1, O1, riserve, ottimizzazione e pacchetto Windows offline

- **Responsabile e data**: Neon (sviluppo e impacchettamento) con **Helium Medium** (verifiche ripetitive e sonda portatile) · 29 dicembre 2026
- **Stato del turno**: completato (in locale; resta la prova fisica sul secondo PC Windows, TV 4K, Wi-Fi offline e smartphone in T07)
- **Revisione del progetto / cartella locale verificata**: `Desktop/The game/BOTTO` · base [T04.1](T04.1-esito.md) e [QA T02-C](QA-T02-C-esito.md)
- **Prossimo responsabile e singolo obiettivo prioritario**: **Codex · T06** — integrare l'eventuale riscontro visivo di Luca sulle schermate T02-C / T04.1 e realizzare battute legate ai fatti/nomi, voce, pause, effetti e musiche originali (tenendo rigorosamente separati gli annunci del presentatore e il quiz musicale).

---

## Cosa funziona

### Percorso utilizzabile e comandi dalla radice `BOTTO`
- **Pacchetto Windows portatile offline (nessun Node.js richiesto sul PC della festa)**:
  - Cartella autonoma pronta in `BOTTO/BOTTO-Portable-Win64/` (~130,77 MB totali, `runtime/node.exe` Node `v24.18.0` incluso).
  - Per rigenerarlo dopo nuove modifiche in `app/`: dalla cartella `BOTTO/app/` eseguire `npm.cmd run build` e poi `npm.cmd run package:win`.
  - Sul PC della festa: copiare l'intera cartella `BOTTO-Portable-Win64`, eseguire una volta `Configura-Firewall-BOTTO.bat` (apre TCP 3000 e autorizza `runtime\node.exe` solo sul profilo Wi-Fi Privato) e poi avviare `Avvia-BOTTO.bat`.
- **Avvio rapido dalla cartella di sviluppo**: `BOTTO/Avvia-BOTTO.bat` ora usa automaticamente `BOTTO-Portable-Win64\runtime\node.exe` se presente, con fallback su `node` nel `PATH`.
- **Correzioni motore e rifiniture**:
  - **D1 (`extend15`) risolto**: al massimo **una** estensione `+15 min` per pausa/blocco (`lastExtendedBlock` persistito in SQLite), anche con due Regie e `commandId` distinti, e resistente a pausa/ripresa o riavvio del server durante la pausa. Le riserve sono calcolate **al netto dei blocchi già accodati** e proteggono sempre i **3 annunci inediti del Gran Finale** di *Il prezzo giusto*; alla pausa del blocco successivo l'estensione torna disponibile se restano riserve libere.
  - **O1 (nomi duplicati, scelta approvata da Luca)**: quando un secondo giocatore entra con lo stesso nome di un partecipante già in sala (senza `resumeToken`), il primo viene rinominato automaticamente in `<Nome> 1` (aggiornato in SQLite e trasmesso a TV/telefoni/Regia) e il nuovo ottiene `<Nome> 2`, poi `<Nome> 3`, rispettando sempre il limite di 28 caratteri e senza toccare ingressi singoli o riconnessioni con `resumeToken`.
  - **O2 (`blockInfo` allineato)**: `TvSnapshot` e `PlayerSnapshot` espongono opzionalmente `blockInfo: { currentBlock, totalBlocks }` in modalità `Serata`, coerente con `AdminSnapshot`.
  - **Coerenza `/api/health`**: allineato a `/api/host-info` passando il catalogo clip `song` così da riportare tutti e **7** i giochi attivi.
- **Dimensionamento riserve e ottimizzazione carico**:
  - `audit:content` ora verifica anche i 15 asset WebP di `app/assets/icons/party/`, `prezzo-a.svg` (Logo A) e il dimensionamento rispetto alla Serata 1 ora (3 blocchi × 4 quesiti = 12/gioco + 3 Finale):
    - `price`: 50 annunci (50 foto; 3 Finale + 47 ordinari → copre 1 ora + **8** blocchi `+15 min`)
    - `higher`: 49 coppie (0 pareggi → copre 1 ora + **9** blocchi `+15 min`)
    - `herd`: 48 domande (24 gregge, 24 gemello → copre 1 ora + **9** blocchi `+15 min`)
    - `takes`: 45 affermazioni (copre 1 ora + **8** blocchi `+15 min`)
    - `song`: 36/36 clip audio senza tag ID3 (copre 1 ora + **6** blocchi `+15 min`)
    - `hues` e `cups`: generatori procedurali/circolari (riserva illimitata)
  - Code-splitting Vite: il bundle applicativo TV scende da >580 kB a **76,87 kB** (28,05 kB gzip), `phone` è **29,74 kB** (9,18 kB gzip), `admin` **6,05 kB** (2,55 kB gzip), `vendor-socket` **42,17 kB** (13,19 kB gzip) e `vendor-three` è isolato nel proprio chunk cacheabile da **511,32 kB** (130,53 kB gzip, caricato solo dalla TV); **zero warning di build**.

*(Distinzione reale vs simulato: tutte le verifiche di questa consegna sono state eseguite in ambiente locale/emulato sul PC di sviluppo, inclusa l'esecuzione del pacchetto portatile con `PATH` svuotato; la prova fisica su un secondo PC Windows, TV 4K reale, Wi-Fi della festa offline e smartphone iOS/Android resta `non eseguito` fino a T07.)*

---

## Modifiche

Nessuna modifica alle scene T04.1, al negozio 3D T02-B/T02-B.1, al **Logo A · Cartellino**, ai pacchetti di contenuto o ai salvataggi esistenti (nuovi campi tutti opzionali e retrocompatibili con SQLite).

| Percorso | Motivo e impatto |
| --- | --- |
| `app/shared/contracts.ts` | Aggiunto campo opzionale `blockInfo?: { currentBlock, totalBlocks }` su `TvSnapshot` e `PlayerSnapshot` (O2, retrocompatibile). |
| `app/server/engine-types.ts` | Aggiunto campo opzionale `lastExtendedBlock?: number \| null` in `PersistedSessionState` (D1, retrocompatibile con DB esistenti). |
| `app/server/engine.ts` | Fix **D1** (`currentBlockNumber`, `queuedQuestionsForGame`, `availableUnscheduledQuestionsForGame`, `getExtendableGames`, blocco doppia estensione nella stessa pausa, protezione 3 annunci Finale), implementazione **O1** (`resolveUniquePlayerName` → `Marta 1` / `Marta 2`), esposizione **O2** (`blockInfo` su TV/Player). |
| `app/server/app.ts` | `/api/health` ora passa `engine.getSongQuestionsCatalog()` a `listAvailablePlayableGames(...)` per coerenza sui 7 giochi attivi. |
| `app/vite.config.ts` | `manualChunks` per isolare `vendor-three` e `vendor-socket` e `chunkSizeWarningLimit: 550` (zero warning Vite, chunk TV ridotto a 76,87 kB). |
| `app/tools/audit-content.mjs` | Aggiunti controlli sui 15 WebP di `assets/icons/party/`, `prezzo-a.svg` e verifica riserve minime per Serata 1 ora + stima estensioni `+15 min` (zero spoiler). |
| `app/tools/build-portable.mjs` | Nuovo generatore del pacchetto Windows portatile offline `BOTTO/BOTTO-Portable-Win64/` (runtime `node.exe`, `dist/`, `assets/` ricorsiva inclusi i 15 WebP di `icons/party/`, `content/` senza file `.md`/`.txt` spoiler, sole dipendenze runtime server, launcher `.bat` autonomi e `data/` vuota). |
| `app/package.json` | Aggiunto script `"package:win": "node tools/build-portable.mjs"`. |
| `app/tests/t05.engine.test.ts` | 4 nuovi test di regressione su D1 (doppia estensione da 2 Regie, pausa/ripresa, reload DB, pausa successiva, riserve al netto dei blocchi in coda, protezione 3 oggetti Finale), O1 (`Marta 1`/`Marta 2`/`marta 3`, limite 28 car., `resumeToken`) e O2 (`blockInfo`). |
| `Avvia-BOTTO.bat` e `GUIDA-SERATA.md` | Supporto automatico al runtime portatile se presente e nota operativa aggiornata. |
| `BOTTO-Portable-Win64/` | Pacchetto Windows offline generato (2.160 file, 130,77 MB, `app/data/` vuota). |
| `turni/prove-T05/verifica-portatile.mjs` | Sonda ripetibile (Helium Medium) che avvia `BOTTO-Portable-Win64/runtime/node.exe` con `PATH` vuoto, verifica asset/API/O1/Edge offline e ripulisce `data/`. |

---

## Verifiche

| Prova | Dispositivo o simulazione | Atteso | Osservato | Esito e prova collegata |
| --- | --- | --- | --- | --- |
| `npm.cmd run check:all` (da `app/`) | PC sviluppo · Node 24.18.0 | Tipi, audit+riserve+15 WebP+Logo A, 36/36 clip, build senza warning, tutti i test verdi | 0 errori TS, 0 errori audit, 36/36 clip, build 0 warning (`tv` 76,87 kB, `vendor-three` 511,32 kB), **69/69 test** in 16 file | **eseguito con successo** |
| `npm.cmd run simulate -- --players 18` (da `app/`) | Simulazione headless 18 client | Serata completa fino a classifica | 18 profili classificati senza errori | **eseguito con successo** |
| `node turni/prove-T02-A/tempi.mjs` | Sonda Node (loopback, DB `:memory:`) | A1 conservato, 0 spettatori dopo 2 errori audio, delta 100 | 0 spettatori, delta 100, giro breve `874,84 s` | **eseguito con successo** |
| `node turni/prove-T03/durata-ora.mjs` | Sonda Node (loopback, DB `:memory:`) | 3 blocchi ~43 min, +1 estensione ~55 min, 1 intermezzo | `2598,6 s` (43,3 min) e `3339,9 s` (55,7 min), 1 intermezzo, 2 pause | **eseguito con successo** |
| `node turni/prove-T04/t04.mjs` e `quiz.mjs` | Emulato · Edge headless + `playwright-core` | D2, A3 15 gruppi, `cups` 3D, `bandSlot`, `song` input | `OK T04` e `Song input OK` | **eseguito con successo** |
| `node turni/prove-T04.1/verifica.mjs` | Emulato · Edge headless + `playwright-core` | Scene T04.1, 36 sRGB, 15 gruppi a 720p/1080p/4K, podio | `Colori e 15 gruppi OK`, `OK T04` | **eseguito con successo** |
| `npm.cmd run package:win` + `node turni/prove-T05/verifica-portatile.mjs` | Emulato · `runtime/node.exe` con **`PATH: ''`** + Edge headless con richieste esterne bloccate | Avvio offline senza Node di sistema, 7/7 giochi su `/api/health`, 15/15 WebP `icons/party/` + Logo A `200 OK`, zero spoiler in `song/`, `Marta 1`/`Marta 2` su TV, `app/data/` vuota al termine | `stderrBytes: 0`, `/api/health` 7 giochi, 15/15 WebP + Logo A `200 OK` e decodificati (`2560×1440`), `0` file `.md`/`.txt` in `song/`, `Marta 1 & Marta 2` su TV, `pageErrors: 0`, `httpErrors: 0`, `0` elementi residui in `data/` | **eseguito con successo** · [verifica-portatile.mjs](prove-T05/verifica-portatile.mjs) |
| Prova fisica sul **secondo PC Windows** (senza Node installato), TV 4K reale, Wi-Fi festa offline, smartphone fisici iOS/Android e prova comprensione con due persone | Hardware e persone reali | Avvio da cartella copiata, fluidità 4K, audio TV, tastiere native e comprensione senza spiegazioni | Rimandato a T07 / prova dal vivo | **non eseguito** |

---

## Per il turno successivo

- **Percorsi da leggere**: [STATO.md](../STATO.md), [PIANO.md](../PIANO.md), questo esito (`turni/T05-esito.md`) e [T04.1-esito.md](T04.1-esito.md).
- **Cosa va preservato**:
  - Fix **D1** (`extend15` 1 volta/pausa + riserve nette + protezione Finale), **O1** (`Marta 1`/`Marta 2`) e **O2** (`blockInfo` su TV/Player) coperti da `app/tests/t05.engine.test.ts`.
  - Tutte le scene **T04.1** (`app/assets/icons/party/`), il negozio 3D **T02-B** e il **Logo A · Cartellino**.
  - Regola **zero-spoiler** sulle 36 clip musicali e compatibilità con il pacchetto portatile (`npm run package:win` va rilanciato dopo gli asset audio/voci di T06!).
- **Obiettivo prioritario per Codex · T06**:
  - Integrare eventuale riscontro di Luca sulle gallerie [T04.1](prove-T04.1/index.html) e [T02-C](prove-T02-C/index.html) e sulle prove con due persone.
  - Realizzare battute legate ai fatti e ai nomi, voce/pause, effetti e musiche originali per i momenti stabilizzati, **senza mai sovrapporli al quiz musicale (`song`)** e con verifica audio acceso, spento, ridotto e assenza di sintesi vocale.
  - Nota per l'impacchettamento dopo T06: se T06 aggiunge nuovi asset locali sotto `app/assets/` (es. audio/effetti), saranno inclusi automaticamente dal copy ricorsivo di `build-portable.mjs` al rilancio di `npm run package:win` prima di T07.
- **Scelte ancora richieste a Luca**:
  - Riscontro estetico su [prove-T04.1/index.html](prove-T04.1/index.html) (confronto Prima/Adesso) e [prove-T02-C/index.html](prove-T02-C/index.html).
  - Prova sul secondo PC Windows con la cartella `BOTTO/BOTTO-Portable-Win64/` (per T07).
- **Scelte già approvate da Luca**:
  - **Logo A · Cartellino** per *Il prezzo giusto*.
  - **O1**: rinomina automatica dei nomi duplicati in `<Nome> 1` / `<Nome> 2` (implementata e verificata in T05).
