# BOTTO! · Esito T07 (Copia autonoma protetta dei 7 giochi per il 31 dicembre)

**Data congelamento:** 29 dicembre 2026  
**Cartella protetta:** `BOTTO/BOTTO-Portable-Win64-T07-7giochi/`  
**Dimensione pacchetto:** `149.13 MB` (`2.341` file, runtime Node.js `v24.18.0` incluso)  
**Stato:** CONGELATA E VERIFICATA IN SIMULAZIONE · In attesa delle sole prove fisiche reali con Luca  
**Salvaguardia:** `BOTTO-Portable-Win64-T05-riserva/` e eventuali salvataggi in `BOTTO-Portable-Win64/app/data/` **non toccati**; `BOTTO-Portable-Win64-T07-7giochi/app/data/` è 100% pulita.

---

## 1. Contenuto della copia protetta (`BOTTO-Portable-Win64-T07-7giochi/`)

- `runtime/node.exe` (`88.25 MB`, Node `v24.18.0` standalone, zero dipendenze esterne sul PC festa)
- `app/dist/` (`145` file, `10.86 MB`, build completa TV + Telefono + Regia + Server, font offline `Nunito` e `Fredoka` inclusi)
- `app/assets/` (`34` file, `2.52 MB`, inclusi tutti i `16/16` WebP di `assets/icons/party/` e Logo A)
- `app/content/` (`208` file, `34.61 MB`, ZERO file spoiler `.md`/`.txt`)
- `contenuti-personali/` (cartella esterna pronta con `LEGGIMI.txt`, `media/`, modelli vuoti e `esempi/` sempre isolata)
- Script Windows pronti al doppio clic: `Avvia-BOTTO.bat`, `Configura-Firewall-BOTTO.bat`, `Controlla-Contenuti.bat`, `LEGGIMI-PORTATILE.txt`, `GUIDA-SERATA.md`

---

## 2. Verifiche automatiche e simulate eseguite (distinte dalle prove fisiche)

### A. Suite completa prima del congelamento (`BOTTO/app`)
- `npm.cmd run check:all`: **PASS**
  - `tsc --noEmit`: 0 errori
  - `audit:content`: 0 errori (`price` 54 sorgenti = 1 tutorial + 3 finale + 50 ordinarie = 53 giocabili; `higher` 36; `herd` 48; `takes` 45; `song` 36/36 clip; `hues`/`cups` procedurali)
  - `check:songs`: `36/36` clip pronte, canale attivo
  - `vite build` + `tsc -p tsconfig.server.json`: PASS
  - `vitest run`: **28 file / 109/109 test PASS**
- `npm.cmd run simulate -- --players 18`: **PASS** (Serata multi-gioco completa con 18 giocatori, classifica finale coerente con ex aequo)
- `BOTTO_PORTABLE_OUT=BOTTO-Portable-Win64-T07-7giochi node tools/build-portable.mjs`: **PASS**

### B. Collaudo autonomo dal runtime embedded `BOTTO-Portable-Win64-T07-7giochi/runtime/node.exe`
Eseguito da directory isolata con DB temporaneo (lasciando `app/data/` vuota):
- `runtime/node.exe tools/check-custom-content.mjs`: **PASS** (`0 errori`, `esempi/` ignorata)
- `/api/health`: `ok: true`, tutti i **7 giochi attivi** (`higher`, `price`, `takes`, `herd`, `hues`, `cups`, `song`)
- `/api/host-info`: `priceQuestions: 53`, `higherQuestions: 36`, `takesQuestions: 45`, `herdQuestions: 48`, `songClips: 36`
- `/api/room-profiles`: attivo, zero `resumeToken` esposti
- `/tv`, `/`, `/admin`: HTTP `200`
- Font offline: `nunito-latin-wght-normal-*.woff2` e `fredoka-latin-wght-normal-*.woff2` presenti e serviti HTTP `200`
- Seconda partita pulita dopo prima sessione: **PASS** (`sessionId` distinto, stato azzerato)

### C. Verifiche visive Edge CDP già chiuse prima del congelamento
- T06.6-B (*Alto o basso* TV + Telefono 390×844 / 360×640 / 1024×768): **24/24 PASS**
- T06.6-C (7 giochi, B6 «Chi gioca?», classifica finale ex aequo, 2 intermezzi): **12/12 PASS**
- T06.7 (tutorial 7 giochi + pausa + `reducedMotion`): **8/8 PASS**

### D. Stima tempi Serata 1 ora con ritmi B8 (`7s` ordinario / `11s` speciale / `8s` classifica + tutorial)
- Configurazione Serata standard (`3 blocchi` × ~`4–5` giochi × `4` quesiti + `1` intermezzo + `Gran Finale` da `3` stime + `Pagelle`):
  - **Durata attesa del solo timer server** (con primo tutorial `6–15s` al primo incontro e richiamo `3.5s` nei blocchi successivi): **~50–58 minuti**, lasciando margine naturale per risate, discussioni e pause senza sforare l'ora.
  - **Estensioni `+15 min`:** fino a `+6` blocchi garantiti su tutti i 7 giochi (collo di bottiglia `higher`/`song` con 36 quesiti = 12 base + 24 extra), oltre a riserve maggiori su `price` (+9), `herd` (+9), `takes` (+8) e illimitate su `hues`/`cups`.

---

## 3. Prove fisiche reali ancora da eseguire con Luca (NON simulate)

Prima della serata del 31 dicembre restano da verificare sul setup fisico reale:
- [ ] **PC della festa + TV 4K dal divano:** avvio da `BOTTO-Portable-Win64-T07-7giochi\Avvia-BOTTO.bat`, leggibilità caratteri/valori da 3–4 metri, proporzioni Piazza e giochi.
- [ ] **Wi-Fi locale senza Internet:** `Configura-Firewall-BOTTO.bat` eseguito come Amministratore, scansione QR reale da **iPhone (Safari)** e **Android (Chrome)**.
- [ ] **Rientro, pausa e recupero:** chiusura browser e rientro 1-tap da «Chi gioca?» (B6), pausa durante `reveal` e ripresa, riavvio del server durante una partita.
- [ ] **Audio reale:** volume voce B (tutorial Prezzo), musica di sottofondo e isolamento clip di *Indovina la canzone* sugli speaker della TV.
- [ ] **Cronometraggio reale:** 1 giro breve + «Finisci qui» / `+15 min` / rivincita / seconda serata pulita cronometrati con persone reali.

---

## 4. Comandi per riprodurre

```powershell
# Dalla cartella BOTTO\app
npm.cmd run check:all
npm.cmd run simulate -- --players 18
$env:BOTTO_PORTABLE_OUT = "BOTTO-Portable-Win64-T07-7giochi"
node tools/build-portable.mjs
```
