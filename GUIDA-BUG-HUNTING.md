# BOTTO! · Guida operativa al Bug Hunting multi-agente

> **Scopo:** replicare in modo sistematico e veloce il "bug hunting da giocatore reale" su tutti i 7 minigiochi, i 2 intermezzi, la TV e il telefono, usando **2–3 subagenti Helium Medium in parallelo** per raccogliere prove sporche e misure automatiche, lasciando a **Neon (o Codex)** la lettura visiva degli screenshot e il report finale.

---

## 1. Divisione dei ruoli (perché funziona e cosa evitare)

| Ruolo | Cosa fa benissimo | Cosa NON deve fare |
| --- | --- | --- |
| **Helium Medium (2–3 subagenti in parallelo)** | Avvia server isolati, guida TV + 2–3 telefoni veri via Edge/Chromium, esegue scenari "sporchi" (pause a metà animazione, entrate tardive, `Esci` + rientro, refresh, offline), esegue sensori DOM automatici e salva **coppie sincronizzate di screenshot TV + Telefono**. | Non modifica mai il codice del gioco. Non dà "voti estetici" al buio: consegna **prove oggettive, misure e screenshot**. |
| **Neon / Codex (revisore)** | Apre e guarda realmente gli screenshot raccolti, valuta gusto estetico Wii/Mii, leggibilità e chiarezza da divano, incrocia i bug trovati dai sensori e compila il report / piano di fix. | Non spreca turni a scrivere e lanciare manualmente tutti gli script ripetitivi. |

---

## 2. Divisione consigliata in 3 subagenti paralleli

Ogni subagente lavora in un **ambiente isolato** (porta casuale `port: 0`, database SQLite in cartella temporanea `tmpdir()`, `data/` originale mai toccata) e salva i propri output in `BOTTO/turni/prove-bughunt/<agente>/`.

### Cacciatore 1 · Giochi A (`higher`, `price`, `takes`)
- Simula **1 TV (`1280×720` o `1920×1080`) + 2 telefoni (`390×844`)** (più 4 telefoni su `takes` per superare la soglia anonimato).
- Per ogni gioco verifica e fotografa **TV + Telefono 1 (vince/risponde) + Telefono 2 (perde/non risponde)** nelle fasi:
  1. `intro` (prima apparizione + richiamo)
  2. `open` (appena aperto: verifica che TUTTI i telefoni possano votare al 1° secondo!)
  3. `open` **in pausa** (verifica che nulla si sovrapponga al titolo o spinga le carte fuori asse)
  4. Telefono subito dopo invio (`Ricevuta`)
  5. `reveal` normale + **`reveal` in pausa** (cattura eventuali animazioni congelate a `opacity < 0.8` o ruotate!)
  6. Telefono su `Esito` (+punti e +0 punti)
  7. `standings` (TV + Telefono)

### Cacciatore 2 · Giochi B (`herd`, `hues`, `cups`, `song`)
- Simula **1 TV + 3 telefoni (`390×844`)** (minimo 3 per `hues` e `herd` con gruppi).
- Scenari specifici da forzare:
  - **`herd`**: 2 risposte uguali + 1 diversa, fase `locked` (controllo sinonimi in Regia), `reveal` normale e in pausa.
  - **`hues`**: schermo del suggeritore vs schermo degli indovini (verifica leggibilità griglia su `360×640`!), `reveal` con bersaglio e pedine.
  - **`cups`**: `peek`, `shuffle` (anche mettendo in pausa a metà mescolamento!), `pick` su telefono, `reveal` jackpot/vuoto.
  - **`song`**: ascolto + 1 tentativo sbagliato (controlla messaggio *tentativi rimasti* e cooldown) + risposta esatta + invito canto + voto sala. **Mai scrivere titoli/artisti reali nel report.**

### Cacciatore 3 · Flussi Sporchi, Telefono, Intermezzi & Finale
- Simula **1 TV + 2 telefoni (`360×640` piccolo + `390×844` standard) + 1 finestra larga desktop (`1024×768`)** per beccare i bug di layout "fuori formato".
- Scenari "da utente vero" da rompere apposta:
  1. **Sala d’attesa**: 1 giocatore online, 1 `Offline`, 1 `In pausa`, 1 con `selfieUrl` inesistente (verifica fallback Mii), 1 con nome molto lungo (28 caratteri).
  2. **Entrata/rientro tardivo**: avvia `open` e unisci/rientra con un telefono 2 secondi dopo → documenta se resta bloccato o può votare.
  3. **`Esci` e rientro**: premi `Esci` in lobby e in partita (verifica card conferma inline), poi riapri `/` sullo stesso browser.
  4. **Refresh duro (`F5`)** del telefono durante `open` (con bozza scritta!) e della TV durante `reveal`.
  5. **Partite salvate & riavvio server**: 2 serate salvate → `Rinomina` inline, `Elimina`, riavvio server da `lobby` (deve aprire Home) e da `open`/`reveal` (deve recuperare in pausa).
  6. **Intermezzi & Finale**: `cards` (Casse + Slot delle bande), `break`, `awards` (Pagelle), `end` (Podio TV + schermata finale Telefono).

---

## 3. I 5 sensori automatici obbligatori (quelli che trovano bug in 2 secondi)

Ogni script di bug hunting deve eseguire automaticamente questi 5 controlli su **ogni schermata** (TV e Telefono) e registrare ogni anomalia in `report-raw.json`:

1. **Sensore “Animazione congelata / Elemento invisibile”** *(avrebbe beccato subito il `30` schiacciato su Elden Ring!)*:
   - Su `reveal`, `open`, `standings`, `awards` (soprattutto quando `paused = true`), ispeziona i testi principali (`.result`, `.verdict`, `.tv-higher-val`, `.tv-award-card`, `.phone-card h2`, `.btn`): segnala qualsiasi elemento visibile con `getComputedStyle(el).opacity < 0.75` oppure bounding box schiacciato (`rect.height < 12` o `rect.width < 12`).
2. **Sensore “Sovrapposizioni DOM”** *(avrebbe beccato subito `PARTITA IN PAUSA` sopra il titolo!)*:
   - Confronta `getBoundingClientRect()` tra: `.tv-pause-banner`, `.game-name`, `.tv-brand`, `.tv-timer-ring`, `.tv-qr-overlay`, `.tv-game-stage` / carte principali e `.tv-footer`. Qualsiasi intersezione reale (> 4 px) viene marcata **FAIL OVERLAP**.
3. **Sensore “Overflow & Tagli”**:
   - Controlla `document.documentElement.scrollWidth > window.innerWidth + 2` (overflow orizzontale su TV e telefono) e, per gli elementi testuali/card, verifica se `rect.right > viewportW + 2` o `rect.left < -2` o `el.scrollWidth > el.clientWidth + 4` con `overflow: hidden`.
4. **Sensore “Voto bloccato & Coerenza contatori”** *(avrebbe beccato subito `0 / 1 risposte`!)*:
   - Appena parte `open`, controlla che **ogni** giocatore attivo (non spettatore) veda pulsanti/input abilitati (`!disabled`) e che cliccare produca una ricevuta `ok: true` e aggiorni il contatore `X / Y risposte` sulla TV in modo coerente con `Y = giocatori attivi`.
5. **Sensore “Errori & Asset rotti”**:
   - Zero `pageerror`, zero `console.error`, zero risposte HTTP `>= 400`, e per ogni `<img>` visibile `img.complete && img.naturalWidth > 0`.

---

## 4. Formato di consegna dei subagenti

Ogni subagente produce nella propria cartella `BOTTO/turni/prove-bughunt/<agente>/`:
- `report-raw.json` con elenco di ogni step eseguito, esito dei 5 sensori (`PASS` / `FAIL` con dettagli numerici) e percorsi degli screenshot.
- Screenshot PNG nominati in modo ordinato:
  - `01-higher-open-tv.png` + `01-higher-open-p1.png` + `01-higher-open-p2.png`
  - `02-higher-reveal-paused-tv.png` + `02-higher-esito-p1-win.png` + `02-higher-esito-p2-loss.png`
  - ecc.
- Un breve riassunto testuale (max 30 righe) con **solo i FAIL oggettivi** e la lista file screenshot per la revisione visiva di Neon.

---

## 5. Prompt pronto per lanciare la battuta di bug hunting

Quando Luca dice di partire (es. dopo i fix o prima del congelamento finale T07), si può incollare questo prompt a Neon:

> *"Avvia una battuta di bug hunting completa seguendo `BOTTO/GUIDA-BUG-HUNTING.md`: delega in parallelo a 3 subagenti Helium Medium (Cacciatore 1, 2 e 3) su server/DB temporanei isolati per raccogliere i 5 sensori automatici e le coppie sincronizzate di screenshot TV + Telefono (incluse pause a metà reveal, telefoni piccoli, finestre larghe, disconnessioni ed entrate tardive). Quando tutti e 3 finiscono, apri TU (Neon) gli screenshot, aggiungi il giudizio visivo/UX da giocatore reale (stile Wii/Mii, leggibilità, chiarezza) e consegna SOLO il report unificato senza modificare il codice. Zero spoiler."*
