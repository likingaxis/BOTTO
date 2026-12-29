# T01 · Rapporto di consegna

- **Responsabile e data:** Neon (Antigravity) · 28 dicembre 2026 (12:58 → 13:14, ~16 min)
- **Stato del turno:** completato (build compilata, 7 prove automatiche/simulate e verifica browser superate; prove su telefoni fisici, Wi-Fi della festa e TV 4K marcate come `non eseguito`)
- **Cartella locale verificata:** `BOTTO/app/` (spec `0.3.1`, Node `v24.18.0`, npm `11.6.2`)
- **Prossimo responsabile e singolo obiettivo prioritario:** **T02 · Codex** — revisionare T01 e costruire il primo riferimento 3D giocabile per *Il prezzo giusto* montando la scena Three.js su `TvScene` (`app/games/price/scene.ts` / `app/clients/tv/scene-host.ts`).

---

## Cosa funziona

È disponibile la prima versione realmente giocabile end-to-end di **Il prezzo giusto (`price`)** in `BOTTO/app/`, completa di server locale autorevole, SQLite transazionale, generazione QR offline su IP LAN, tre superfici (`/tv`, `/`, `/admin`), modalità **Serata** e **Un gioco solo** con rivincita e ripresa in pausa dopo riavvio.

- **Reale (funzionante nella build compilata):**
  - Avvio server locale Express + Socket.IO 4 + `node:sqlite` (`DatabaseSync` in WAL mode) senza servizi esterni né CDN.
  - Home sul PC (`/tv`) con *Serata*, *Un gioco solo* (Piazza con il solo canale pronto *Il prezzo giusto* e icona `Prezzo.svg`) e *Riprendi Serata* visibile solo se esiste una sessione salvata.
  - Sala d'attesa con QR SVG generato offline sull'IP LAN rilevato, elenco presenti e soglia minima di 2 giocatori.
  - Controller telefono (`/`) con check-in (nome, slot primario riservato per il selfie futuro + 6 faccine provvisorie), input euro con virgola o punto convertito in centesimi interi, ricevuta idempotente su `commandId`, riprova senza duplicati, riconnessione automatica con `resumeToken` e pannello Regia integrato che **non azzera la bozza digitata**.
  - Regia privata (`/admin` e pannello sul telefono) abbinata tramite codice a 6 cifre stampato **solo** nella console del PC (mai esposto sulla TV o nel QR): `Avvia`, `Pausa`, `Riprendi`, `Salta`.
  - Punteggio `max(0, 1 − |S − P| / P)` con accredito differenziale `round(100 × somma_frazioni / N)` registrato in `point_ledger` con chiave univoca (zero doppi accrediti dopo riavvio) e gestione parità reali.
  - Separazione netta fra renderer (`TvSceneHost` su `#tv-scene-canvas`) e UI HTML/CSS, con modalità fallback giocabile se `TvScene` è assente o va in errore.
- **Provvisorio / dimostrativo (da rifinire in T02+):**
  - Dataset locale di test in `app/games/price/demo-content.ts` (3 disegni SVG locali marcati `DEMO LOCALE`: lampada orizzontale a `50,00 €`, vaso verticale a `39,90 €`, poltrona orizzontale a `120,00 €`).
  - Scena TV provvisoria 2D su canvas (`app/games/price/scene.ts`) al posto della scena Three.js 3D definitiva di Codex.
  - Faccine provvisorie al posto del selfie upload (slot già riservato in evidenza). Nessun audio/voce/battute/impostazioni complete/eseguibile `.exe`.

### Comandi esatti dalla cartella `BOTTO/app/`

```bash
npm install                        # Dipendenze locali (solo la prima volta)
npm run check                      # Typecheck TypeScript (0 errori)
npm run build                      # Compila client in dist/public e server in dist/server
npm test                           # 14 test (dominio + 7 criteri T01 + navigazione)
npm run simulate -- --players 3    # Simulazione ripetibile end-to-end con 3 client
npm run party                      # Avvia la build compilata OFFLINE su http://127.0.0.1:3000
```

Dopo `npm run party` (in console compare il codice regia privato a 6 cifre):
- **TV / PC Home:** `http://127.0.0.1:3000/tv`
- **TV modalità dev per Codex (salta fase / fallback):** `http://127.0.0.1:3000/tv?dev=1`
- **Telefono (via QR in sala):** `http://<IP-LAN>:3000/`
- **Regia dedicata:** `http://<IP-LAN>:3000/admin`

---

## Modifiche

### File creati in `BOTTO/app/`

- **Configurazione e documentazione:** `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`, `vitest.config.ts`, `README.md`, `index.html`, `tv.html`, `admin.html`.
- **Contratti e registro:** `shared/contracts.ts`, `shared/schemas.ts`, `shared/index.ts`, `registry/index.ts`.
- **Modulo `price`:** `games/price/public.ts` (tipi pubblici, parser euro, fixture `createPriceDevFixtures`), `games/price/types-helper.ts`, `games/price/server.ts` (modulo puro), `games/price/demo-content.ts` (solo server, mai importato dal client), `games/price/scene.ts` (`ProvisionalPriceTvScene`).
- **Asset locali:** `assets/icons/prezzo.svg` (copiato dal campione `riferimenti/prototipi/Prezzo.svg`), `assets/demo/price/lamp-demo.svg`, `vase-tall-demo.svg`, `chair-wide-demo.svg`.
- **Server e SQLite:** `server/db.ts`, `server/network.ts`, `server/engine.ts`, `server/app.ts`, `server/index.ts`.
- **Client:** `clients/shared/styles.css`, `clients/shared/avatars.ts`, `clients/shared/socket.ts`, `clients/tv/scene-host.ts`, `clients/tv/main.ts`, `clients/phone/main.ts`, `clients/admin/main.ts`.
- **Strumenti e test:** `tools/simulate.ts`, `tests/price.unit.test.ts`, `tests/t01.integration.test.ts`.
- **Prove visive archiviate:** `BOTTO/turni/prove-T01/tv-home.png`, `tv-sala-qr.png`, `tv-gioco-open.png`, `tv-gioco-reveal.png`, `telefono-domanda.png`.

### Estensioni al contratto operativo (`app/shared/contracts.ts`)

I tipi di `docs/contratti.ts` (v0.2) sono stati conservati integralmente come base retrocompatibile. Come richiesto da `docs/Schermate.md §1`, nella copia operativa sono state aggiunte e validate con Zod (`app/shared/schemas.ts`) le estensioni di trasporto/sessione mancanti:
- Azione admin `'startRound'` su `Control` per avviare la partita dalla `lobby` (`lobby → draw` in Serata, `lobby → intro` in Singola).
- Opzione facoltativa `questionCount?: number` su `SessionRequest` (`action: 'start'`).
- Messaggi di trasporto `JoinRequest`/`JoinResponse`, `PairRequest`/`PairResponse`, `ResyncRequest`, `HostInfoResponse`, `SavedSessionSummary`.
- Campi pubblici di supporto su `Snapshot` (`players`, `minimumPlayers`, `questionIndex`, `questionTotal`, `lanUrl`, `qrSvg` per TV; `playerName`, `avatarId`, `spectator`, `rank`, `tied`, `lastOutcome`, `isAdminPaired` per player; `canStart`, `players` per admin).
- Campo opzionale preparatorio `groupBonuses` su `Outcome` e tabella `point_ledger` generica con chiave univoca `(session_id, event_id, player_id, reason)` per supportare senza migrazioni distruttive sia gli accrediti ordinari sia il futuro intermezzo multi-beneficiario *La slot delle bande* (T05).

---

## Esito della ricerca parallela R01 (Helium Medium)

- **Modello effettivo utilizzato:** `Gemini Helium (Medium)` (subagente dedicato, eseguito in parallelo a T01).
- **Stato:** **completata** senza bloccare né alterare `app/` o `STATO.md`.
- **File consegnati:** [ricerca/price/R01.json](../ricerca/price/R01.json) e [turni/R01-esito.md](R01-esito.md).
- **Sintesi:**
  - **8 candidati EUR verificati** direttamente su pagine annuncio Subito.it (metadati Schema.org `Product`), fascia da `5,00 €` a `499,00 €` (macchina popcorn `5 €`, statua gatto Sphynx `40 €`, telefono SIP Bigrigio `45 €`, Olivetti Lettera 32 `50 €`, lampada lava Mathmos Astro `70 €`, mappamondo bar anni '70 `210 €`, Tamagotchi Meets `299 €`, Furby 2005 sigillato `499 €`).
  - **0 riserve USD:** Reddit (`r/delusionalcraigslist`, `r/crackheadcraigslist`, `r/WTFgaragesale`) ha restituito HTTP `403` / pagina accesso-CAPTCHA (nessun aggiramento tentato).
  - **Stato foto:** `fotoUtilizzabile: null` per tutti gli 8 record (servono verifica visiva assenza prezzi/watermark/dati personali, verifica diritti e download locale con nomi neutri prima di integrarle nella build). **Non inclusa nella build di T01.**

---

## Verifiche

### Prove automatiche, simulazione e browser (T01 criteri 01–07 + navigazione sezione 1)

| Prova | Dispositivo o simulazione | Atteso | Osservato | Esito e prova collegata |
| --- | --- | --- | --- | --- |
| 01 · Punteggio 50 € (50,00 / 40 / 60) | Vitest + 3 client Socket.IO reali (`t01.integration.test.ts`) + `simulate.ts --players 3` | Punti `100`, `80`, `80`, parità reale `1° / 2° / 2°`, nessun bonus automatico | Verificato `100, 80, 80`, `rank: 1, 2, 2` e parità reale sia in `npm test` sia in `npm run simulate -- --players 3` | **eseguito con successo** · `app/tests/t01.integration.test.ts` |
| 02 · Riservatezza prima del reveal | Vitest (`price.unit.test.ts`, `t01.integration.test.ts`) + ispezione `dist/public` | Nessun prezzo corretto (`5000`), fonte rivelatrice, PIN regia o stima altrui prima di `reveal` | Assenti da snapshot TV/player/admin, `/media/price/demo-01` e bundle statico compilato | **eseguito con successo** · `app/tests/price.unit.test.ts` |
| 03 · Idempotenza e seconda risposta | Vitest + SQLite (`t01.integration.test.ts`) | Ritrasmissione stesso `commandId` → ricevuta identica; ID distinto → `already_answered`; 1 accredito | Ricevuta identica al replay, secondo ID respinto con `already_answered`, 1 sola riga in `point_ledger` | **eseguito con successo** · `app/tests/t01.integration.test.ts` |
| 04 · Disconnessione, rientro e assenza | Vitest (`t01.integration.test.ts`) | Chi rientra conserva nome/stato/risposta; assente non blocca scadenza timer | `Luca` rientrato con `resumeToken` vede `answered: true`; `Giulia` assente → scadenza regolare e `0 pt` | **eseguito con successo** · `app/tests/t01.integration.test.ts` |
| 05 · Pausa, ripresa e riavvio server | Vitest con chiusura e riavvio processo server sullo stesso file SQLite | Tempo conservato in pausa; riapertura in `paused: true`; zero doppi accrediti | Tempo preservato, riapertura in `reveal` con `paused: true`, punti invariati (`100`, `80`, 2 righe ledger) | **eseguito con successo** · `app/tests/t01.integration.test.ts` |
| 06 · Singola, rivincita e Serata salvata | Vitest (`t01.integration.test.ts`) | ID distinti, rivincita azzera punti conservando profili, Serata ripristinata intatta | `partyId !== singleId !== rematchId`, rivincita a `0 pt`, `resumeSession` riapre Serata in pausa con punti intatti (`50`, `40`) | **eseguito con successo** · `app/tests/t01.integration.test.ts` |
| 07a · Build offline e QR locale (simulato) | Build `npm run party` su `:3099` + browser desktop/mobile + scan bundle | Risorse locali senza CDN esterne, QR punta a URL LAN senza token/PIN | Bundle `dist/public` privo di CDN esterne, QR SVG su `http://192.168.1.99:3099`, 22/22 richieste OK, 0 errori console | **eseguito con successo** · [TV Sala QR](prove-T01/tv-sala-qr.png) |
| 07b · Telefoni fisici iOS/Android su Wi-Fi festa senza Internet e TV 4K | Dispositivi fisici reali (non disponibili in questo turno) | Apertura QR da smartphone reali, resa 4K 60Hz dal divano, Internet fisicamente scollegato | Non verificabile da ambiente PC senza dispositivi fisici abbinati | **non eseguito** (richiede prova fisica di Luca) |
| Nav · Flussi UI sezione 1 + bozza + fallback | Browser su build `npm run party` (`1280×720` TV, `390×844` telefono) | Home senza Riprendi al 1° avvio, Indietro da Piazza, 1 giocatore bloccato, doppio Avvia idempotente, bozza `39,90` intatta aprendo Regia, fallback senza canvas | Tutti verificati; durante la verifica è stato individuato e corretto un ritardo di aggiornamento di `admin:snapshot` su telefono-regia, poi ricompilato e ritestato | **eseguito con successo** · [TV Open](prove-T01/tv-gioco-open.png) · [TV Reveal](prove-T01/tv-gioco-reveal.png) · [Telefono + Regia](prove-T01/telefono-domanda.png) |

---

## Per il turno successivo (T02 · Codex)

### Percorsi da leggere e agganci per T02
1. **Punto di montaggio `TvScene`:** `BOTTO/app/clients/tv/scene-host.ts` (gestisce `#tv-scene-canvas` e il ciclo `prepare → sync → render → dispose` con fallback automatico).
2. **Scena provvisoria da sostituire in 3D:** `BOTTO/app/games/price/scene.ts` (`ProvisionalPriceTvScene`). `three` (`0.174.0`) e `@types/three` sono già installati in `app/package.json`.
3. **Vista TV e controlli dev:** `BOTTO/app/clients/tv/main.ts`. Aprendo `http://127.0.0.1:3000/tv?dev=1` si può saltare istantaneamente a `lobby`, `draw`, `intro`, `open`, `locked`, `reveal`, `standings`, `end` (fixture in `BOTTO/app/games/price/public.ts` → `createPriceDevFixtures()`) e usare `window.__BOTTO_TV_DEV__.mountScene(...)`.
4. **Dati di test locali (solo server):** `BOTTO/app/games/price/demo-content.ts` e SVG in `BOTTO/app/assets/demo/price/`.

### Cosa va preservato
- Contratto e validazione in `app/shared/`, motore autorevole `app/server/engine.ts`, persistenza transazionale `app/server/db.ts` e suite di test `npm test` (tutti e 14 i test devono restare verdi).
- Separazione tra `games/price/server.ts` (privato) e `games/price/public.ts` + `scene.ts` (pubblici): nessuna importazione di `demo-content.ts` o `server.ts` dai client.
- Persistenza della bozza euro sul telefono quando si apre/chiude il pannello Regia.

### Problemi aperti e scelte per Luca
- **Bloccanti per la serata (da collaudare prima del 31/12):**
  1. Prova fisica del Wi-Fi della festa con smartphone reali iOS e Android a Internet scollegato (non ancora eseguita: **non dichiarare pronto il Wi-Fi della festa**).
  2. Prova su TV 4K reale (leggibilità testi e frame pacing 3D dopo T02).
  3. Verifica visiva, diritti d'uso e salvataggio offline delle foto dei candidati [R01.json](../ricerca/price/R01.json) (attualmente `fotoUtilizzabile: null`; la build usa solo i 3 disegni SVG dimostrativi).
- **Miglioramenti non bloccanti per T02/T03:**
  - Nota multi-tab sullo stesso browser PC: due schede sullo stesso origin (`127.0.0.1:3000`) condividono `localStorage` e riconnettono lo stesso profilo (comportamento voluto per il recupero del telefono dopo chiusura del browser; per testare più giocatori sullo stesso PC usare finestre incognito o profili distinti).
  - Stato dei campioni: UI, scena 2D e faccine di T01 sono **provvisori**; i campioni 3D (televisore, espositore, luce, icona 3D, controllo mobile rifinito) sono in carico a **T02 · Codex** per approvazione di Luca.
