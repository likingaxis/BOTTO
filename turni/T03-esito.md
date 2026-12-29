# T03 · Correzioni motore (A1, A4, A5 lato server, A6)

- **Responsabile e data:** Neon (Antigravity) · 28 dicembre 2026
- **Stato del turno:** Completato (anticipato mentre i token di Codex erano in reset, senza toccare i campioni T02-B / T02-B.1)
- **Revisione verificata:** `BOTTO/app/` (`npm run check:all` = **54/54 test** su 14 suite, `npm run simulate -- --players 18`, `turni/prove-T02-A/tempi.mjs`, `turni/prove-T03/durata-ora.mjs`)
- **Prossimo responsabile e obiettivo prioritario:** **Codex · T02-C** — applicare la scelta di Luca sul **Logo A (Cartellino)**, completare A2/A3 sulle schermate condivise (Home, Piazza, Sala, Impostazioni, telefono, Regia) e integrare le istruzioni/tutorial dei 7 giochi e 2 intermezzi agganciandosi a `introVariant` (`first` / `recall`) e `clients/tv/copy.ts`.

---

## Cosa funziona

1. **A1 (Bloccante) risolto e dimostrato:**
   - Un quesito annullato (`song.cancelledAudioFailed`, `takes.cancelledInsufficientVotes`, `hues.cancelledNoClue`) non incrementa più `missedQuestions` e non trasforma nessuno in `spectator`. La quota annullata viene esclusa dal denominatore di manche (`cancelledInManche`).
   - Anche in *Indovina la canzone* (`song`), una vittoria rapida seguita da rinuncia al canto (`winnerId !== null && !performed`) o un telefono connesso che non conosce il titolo non vengono mai contati come assenza AFK.
   - Riprova sulla sonda di Codex `node turni/prove-T02-A/tempi.mjs`: dopo due errori audio consecutivi si registrano **0/15 spettatori**, *Bicchieri matti* parte normalmente con tutti i 15 attivi e il Gran Finale accetta le stime (`ok: true`).
2. **A4 (Ritmo, durata 1 ora ed estensioni +15 min):**
   - Conservato il **Giro breve** (`partyLength: 'short'`, ~14,6 min di timer puri con 4 quesiti/gioco) come opzione predefinita di riserva.
   - Aggiunta la **Serata 1 ora a blocchi** (`partyLength: 'hour'`, 3 blocchi con rotazione ordine giochi, pause `break` tra blocchi con QR visibile, **un solo intermezzo vicino alla metà**, code contenuti con cursori persistenti `gameQueueCursors` così i blocchi non ripetono domande, e riserva garantita di 3 annunci inediti per il Gran Finale).
   - Implementata l'azione Regia **`extend15`** (`+15 min`, aggiunge un blocco extra solo per i giochi con riserve disponibili, azzerando eventuale `finishAtBreakRequested` e senza mai duplicare l'intermezzo) + diagnostica `blockInfo` (`currentBlock`, `totalBlocks`, `canExtend15`, `lowReserveGames`) in Regia.
3. **A5 (Lato motore — durate intro e messaggi telefono):**
   - Rimossa la troncatura a 5 s in `enterIntroPhase`: la prima apparizione di ciascun gioco usa la durata tutorial dedicata (`GAME_FIRST_INTRO_MS`: `takes` 12 s, `herd`/`hues` 8 s, `song` 7 s, `higher`/`price`/`cups` 6 s) ed espone `introVariant: 'first'`; i richiami nei blocchi successivi usano `introRecallMs` (3,5 s) con `introVariant: 'recall'`. I test con override esplicito `timings.introMs` restano veloci.
   - Corretti i messaggi telefono nelle fasi `break`, `finale` (*"Gran Finale in arrivo: preparati per le ultime 3 stime!"*) e `awards` (*"Pagelle della serata sulla TV!"*): non compare più *"Partita conclusa"* prima del finale.
   - Ripulita l'intestazione TV nelle fasi `break`, `finale` e `awards` (non mostra più il contatore `3/3` del gioco precedente).
4. **A6 (Punteggi, idempotenza comandi live, audio pausa/muto, disconnessi):**
   - **Delta di manche in classifica:** `mancheEarnedPoints` accumula i punti della manche; in `reveal` `lastDelta` mostra il singolo quesito (es. `+25`), mentre in `standings` mostra l'intera manche (`points: 100, lastDelta: 100`).
   - **Idempotenza comandi live di Regia:** `renamePlayer`, `removePlayer`, `adjustPlayerPoints` e `discardPendingGuestTake` accettano `commandId` e deduplicano tramite SQLite `command_log` (stesso `commandId` due volte = una sola modifica; due `commandId` distinti = due modifiche).
   - **Delta effettivo:** `adjustPlayerPoints` restituisce `appliedDelta` (es. da 2 a 0 con `-5` riporta `-2 pt`) e `regia-ui.ts` mostra il valore realmente applicato.
   - **Audio TV (`clients/tv/audio.ts`):** pausa/ripresa coerente della clip in ascolto quando la partita va in pausa, riallineamento dopo ricarica TV in `listen`, e muto reale a volume `0%` senza più pavimento al 5%.
   - **Ruoli singoli e disconnessi:** `hues` (suggeritore), `bandSlot` (leva) e `chests` (casse) preferiscono sempre giocatori connessi quando disponibili, evitando che un telefono scollegato blocchi il turno.

---

## Modifiche

- `app/shared/contracts.ts` & `app/shared/schemas.ts`: aggiunti campi opzionali retrocompatibili (`PartyLength = 'short' | 'hour'`, `introVariant?: 'first' | 'recall'` su TV snapshot, `blockInfo` su Admin snapshot). Nessuna rottura sui salvataggi esistenti.
- `app/server/settings.ts`: aggiunto `party.partyLength` (default `'short'`).
- `app/server/engine-types.ts`: aggiunti `breakMs`, `introRecallMs`, `GAME_FIRST_INTRO_MS` e stato persistito opzionale per blocchi, cursori coda, `seenGameIntros`, `cancelledInManche`, `mancheEarnedPoints`.
- `app/server/module-dispatch.ts`: aggiunti `isCancelledModule` e `shouldCountUnansweredAsAbsence`.
- `app/server/engine.ts`: fix A1, A4 (blocchi + `break` + `extend15` + cursori), A5 (durate intro + prompt `break`/`finale`/`awards`), A6 (delta manche, idempotenza live con `commandId`, `appliedDelta`, ruoli connessi-first).
- `app/server/app.ts` & `app/clients/shared/regia-ui.ts`: passaggio `commandId`, visualizzazione `appliedDelta`, pulsante `+15 min (aggiungi blocco)` e stato blocchi/riserve.
- `app/clients/tv/audio.ts`: pausa/ripresa audio in ascolto e muto reale a `0%`.
- `app/clients/tv/game-stages.ts`, `app/clients/tv/main.ts`, `app/clients/admin/main.ts`: vista `break`, intestazione pulita `awards`/`finale`/`break`, selettore `Durata Serata` nelle Impostazioni (senza toccare i file T02-B/T02-B.1 del Prezzo).
- `app/tests/t03.engine.test.ts`: 4 nuovi test automatici dedicati a A1 (errori audio + vittoria rapida con passo), A4+A5 (Serata 1 ora, `break`, `extend15`, durate intro, prompt telefono) e A6 (delta manche, idempotenza, clamp `-2`, disconnessi).
- `turni/prove-T03/durata-ora.mjs`: sonda ripetibile per misurare Serata 1 ora ed estensione +15 min.

---

## Verifiche

| Prova | Dispositivo o simulazione | Atteso | Osservato | Esito |
| --- | --- | --- | --- | --- |
| `npm run check:all` | Windows, Node 24.18.0 | 0 errori TS/audit, 36/36 clip, build + 54/54 test | 0 errori TS, 0 errori audit, 36/36 clip, build 836 ms, **54/54 test su 14 suite** | Eseguito con successo |
| `npm run simulate -- --players 18` | 18 client Socket.IO in memoria | Serata multi-gioco fino a classifica finale | Classifica completa 18 giocatori con parità reale | Eseguito con successo |
| `node turni/prove-T02-A/tempi.mjs` | Sonda Codex sulla build compilata | A1: 0 spettatori dopo 2 errori audio, `cups` + `finale` giocati; A6: `lastDelta === 100` | `Audio KO 1/2 spettatori 0`, `seen: {song:2, cups:2, cards:1, price:3}`, `points: 100, lastDelta: 100`, giro breve `874,84 s` (4 domande) / `1204,04 s` (6 domande) | Eseguito con successo |
| `node turni/prove-T03/durata-ora.mjs` | Sonda T03 su build compilata (15 profili, contenuti reali) | Serata 1 ora a 3 blocchi senza ripetizioni + estensione +15 min, 1 solo intermezzo | 3 blocchi: **43,3 min di timer puri** (~50–58 min reali con ingresso/chiacchiere), `breaks: 2`, `intermezzi: 1`, `spectators: 0`. Con +1 `extend15`: **55,7 min di timer puri** (~65–72 min reali), `intermezzi: 1`, `spectators: 0`. | Eseguito con successo |
| Hardware fisico (TV 4K, Wi-Fi festa, telefoni reali iOS/Android) | Non disponibile in questo turno | Fluidità, tastiere, audio reale | Da eseguire in T07 | Non eseguito |

---

## Per il turno successivo (T02-C · Codex)

- **Preferenza di Luca registrata:** **Logo A (Cartellino)** approvato per *Il prezzo giusto*!
- **Conservare:** tutti i campioni di T02-B / T02-B.1 (`games/price/{shop,scene,caption}.ts`, `clients/tv/price.{ts,css}`, `clients/phone/price.{ts,css}`, `clients/shared/botto-type.css`), i 54 test e il motore T03.
- **Agganci pronti dal motore per T02-C:**
  - `TvSnapshot.introVariant` (`'first' | 'recall'`) distingue già la prima spiegazione completa (6–12 s) dal richiamo breve (3,5 s). Se in T02-C servono durate leggermente diverse per qualche gioco, basta aggiornare la tabella `GAME_FIRST_INTRO_MS` in `app/server/engine-types.ts`.
  - Le fasi `break`, `finale` e `awards` arrivano pulite sia su TV sia sul telefono.
- **Problemi residui fuori scope T03 (assegnati a T02-C / T04 / T07):** A2 sugli altri controller oltre il Prezzo, A3 su sala/Mente alveare, istruzioni/esempio Hot Take, test su hardware fisico reale.
