# T08 · Fonti, licenze e note di verifica (BOTTO!)

**Target pubblico:** ragazzi italiani 20–25 anni, anche in gruppi misti (massima inclusività, zero inside joke privati).  
**Politica media:** tutti i file sono scaricati e validati **in locale** dentro `BOTTO/ricerca/T08/` — zero richieste di rete a runtime durante la festa.  
**Regola spoiler:** questo documento riassume solo **conteggi, categorie, licenze, scarti e criteri di verifica** (nessuna risposta, anno esatto, età reale o titolo rivelato nel riepilogo).

---

## 1. Tabella riepilogativa conteggi

| Espansione | File dati | Media locali | Voci valide | Demo separate | Scarti | Stato |
|---|---|---|---:|---:|---:|---|
| **T08-A · Indovina l’anno (`year`)** | `year-pack.json` | — (solo testo) | **36** | 2 (`isDemo: true`) | 0 | ✅ Completo (`>= 32`) |
| **T08-B · Sfida Rullino (`roll`)** | `roll-prompts.json` | — (foto utenti in LAN) | **38** | 2 (`isDemo: true`) | 0 | ✅ Completo (`>= 32`) |
| **T08-C · Un tratto di troppo (`sketch`)** | `sketch-words.json` | — (lavagna condivisa) | **128** (8 × 16) | 1 coppia | 0 | ✅ Completo (`>= 112`) |
| **T08-D · Indovina l’età (`age`)** | `age-pack.json` | `age-media/age-01.jpg`..`age-20.jpg` + `age-demo-01.svg` | **20** | 1 (SVG fittizio) | 2 | ✅ Completo (`16–20`) |
| **T08-E · Fotogrammi (`frames`)** | `frames-pack.json` | `frames-media/fr-01-a..c.jpg`..`fr-04-a..c.jpg` + `fr-demo-a..c.svg` | **4** (12 JPG reali) | 1 (3 SVG originali) | 10 | ⚠️ Parziale (fonti CC/PD libere limitate) |

---

## 2. Dettaglio verifica per pacchetto

### T08-A · `year-pack.json`
- **36 eventi** nel range 1995–2024, distribuiti su: `Cinema & Animazione` (8), `Gaming & Console` (10), `Tech & Internet` (6), `Anime & Serie TV` (4), `Musica & Meme` (4), `Sport` (3), `Storia Pop & Società` (1).
- Ogni voce specifica Paese o prima uscita quando la data cambia fra territori (es. uscita USA vs Italia vs Giappone/Europa).
- Campi presenti: `id`, `event`, `year` (intero), `category`, `sourceLabel`, `verificationNote`, `isDemo`.

### T08-B · `roll-prompts.json`
- **38 temi** inclusivi pensati per foto realmente presenti nella galleria di ventenni: `Cibo` (6), `Paesaggi` (5), `Viaggi` (4), `Ricordi` (4), `Assurdità` (4), `Vita quotidiana` (4), `Fail` (3), `Oggetti` (3), `Screenshot` (2), `Animali` (2), `Musica & Feste` (1).
- Zero duplicati; **2 temi demo** separati (`isDemo: true`).

### T08-C · `sketch-words.json`
- **8 categorie × 16 soggetti = 128 parole** disegnabili in pochi secondi con linee semplici, sufficientemente vicine dentro ciascuna categoria per rendere divertente il ruolo dell'infiltrato:
  - `Spiaggia & Estate`, `Cucina & Cibo`, `Gaming & Nerd`, `Animali`, `Scuola & Uni`, `Feste & Capodanno`, `Città & Trasporti`, `Sport & Tempo libero`.
- Zero duplicati globali tra categorie; **1 coppia demo** separata.

### T08-D · `age-pack.json` + `age-media/`
- **20 ritratti** di personalità adulte molto riconoscibili dai 20–25enni scaricati esclusivamente da **Wikimedia Commons** (lead portrait di Wikipedia).
- Per ogni voce:
  - `birthDate` (`YYYY-MM-DD`) estratta da **Wikidata** (`P569`, precisione giorno `>= 11`).
  - `photoDate` (`YYYY-MM-DD`) estratta dai metadati EXIF/Commons (`DateTimeOriginal`), verificando che sia completa (giorno, mese e anno).
  - `ageAtPhoto` calcolata controllando esattamente se il compleanno nell'anno dello scatto era già passato o meno (`(p.month, p.day) < (b.month, b.day)`).
  - Un solo indizio testuale (`clue`) che non rivela la cifra esatta.
  - Nomi file neutri (`age-01.jpg`..`age-20.jpg`), tutti decodificabili con Pillow, larghezza `>= 372 px`, peso `40–136 KB` (`<= 600 KB`).
- **Licenze verificate (`age`):** `CC BY-SA 4.0` (11), `CC BY 4.0` (5), `CC BY-SA 3.0` (2), `CC BY 3.0` (1), `CC BY 2.0` (1).
- **Scarti (`2`):** 2 candidati scartati perché privi di `photoDate` esatta `YYYY-MM-DD` o ritratto conforme ai filtri automatici.

### T08-E · `frames-pack.json` + `frames-media/`
- **4 opere verificate** con **3 fotogrammi locali ciascuna** (`12` JPG reali + `3` SVG originali per la demo tutorial):
  - Categorie: `Cinema classico (PD)` (3), `Animazione 3D (CC)` (1).
  - Nomi file strettamente neutri (`fr-01-a.jpg`, `fr-01-b.jpg`, `fr-01-c.jpg`, zero titoli nei nomi file).
  - Tutte le immagini verificate via Pillow (`>= 300×200 px`, `<= 600 KB`).
- **Licenze verificate (`frames`, per singolo frame):** `Public domain` (9), `CC BY 3.0` (3).
- **Scarti (`10`):**
  - 9 opere scartate perché la ricerca automatica su Wikimedia Commons non ha restituito 3 frame CC/PD distinti con i filtri anti-poster/anti-logo attivi.
  - 1 opera scartata per download incompleto (`1/3`).
  - **Nota operativa per T08-E:** per arrivare a `10–12` opere moderne/pop sarà opportuno o integrare manualmente screenshot autorizzati da Luca in `contenuti-personali/` oppure ampliare le query mirate su categorie specifiche di Wikimedia Commons (es. film Open Movie / Blender Foundation e videogiochi open-source). Nessun placeholder o immagine rotta è stato inserito.

---

## 3. Verifica tecnica eseguita
- Script di validazione automatica eseguito su tutti e 5 i JSON e su tutti i file media in `age-media/` e `frames-media/`:
  - **Esito:** `ERRORS: []` (0 errori su schema, duplicati, esistenza file, decodifica immagini, dimensioni minime, peso massimo, nomi file neutri e calcolo esatto `ageAtPhoto`).
- **Integrità repository:** nessun file modificato dentro `BOTTO/app/`.
