# QA T02-C · Rapporto di collaudo d'uso

- **Responsabile e data**: Neon (coordinamento) con **Helium Medium** (esecuzione collaudo) · 28 dicembre 2026
- **Stato del turno**: completato (solo collaudo, zero modifiche al gioco e zero nuove ricerche)
- **Revisione del progetto / cartella locale verificata**: `Desktop/The game/BOTTO` · build **T02-C** ([esito T02-C](T02-C-esito.md), base [T03](T03-esito.md))
- **Prossimo responsabile e singolo obiettivo prioritario**: **Codex · T04** — correggere il difetto di interfaccia **D2** (`Torna alla Home` da partita singola), chiudere **A3** sui risultati di *Mente alveare* con molti gruppi e proseguire con scene di gioco, intermezzi e classifica (raccogliendo il riscontro di Luca sulle schermate comuni). Il difetto di motore **D1** (`extend15`) resta in carico a **Neon**.

---

## Sintesi esecutiva (blocchi, input e difetti riproducibili)

- **Blocchi di partita osservati**: **nessuno** nei percorsi eseguiti.
- **Perdita di input osservata**: **nessuna** sui controlli verificati sotto invii concorrenti (`takes` 390/320 px, `herd` 390/320 px, `price` 320 px, `higher`, `hues`).
- **Isolamento e oscuramento prove**: tutte le prove sono state eseguite su server loopback (`127.0.0.1`, `port: 0`), DB in memoria (`:memory:`), cartelle temporanee per selfie e impostazioni in `os.tmpdir()`. QR e URL di rete sono stati sostituiti con placeholder (`QR omesso · QA T02-C`, `http://botto.test:3000`). Nessun codice di abbinamento Regia, nessun IP reale, nessun selfie vero e **nessun titolo, soluzione o screenshot della fase musicale (`song`)**. Nessun file sotto `app/` è stato modificato.

### Difetti riproducibili (in ordine di gravità)

#### D1 · `extend15` (`+15 min`) resta attivo e accumula più blocchi nella stessa pausa — **Alto** · **Motore (Neon)**
- **Caso**: `Q3` · **Frequenza**: sistematico (`2/2`, confermato sia via browser `/admin` che via chiamata diretta `handleAdminControl` in `prove-QA-T02-C/qa-results-part3.json` e `qa-results-part4.json`).
- **Passi per riprodurre**:
  1. Avvia una `Serata` (`partyLength: 'hour'`, `questionCount: 1`, `partyGames: ['takes', 'herd']`, 4–6 giocatori fittizi).
  2. Avanza fino alla pausa tra blocchi (`phase === 'break'`, `blockInfo: { currentBlock: 1, totalBlocks: 3, canExtend15: true }`).
  3. Premi `+15 min` da Regia (o invoca `handleAdminControl({ action: 'extend15', commandId: 'qa4-ext-1', ... })`).
  4. Premi di nuovo `+15 min` nella stessa pausa (con nuovo `commandId`, esattamente come fa il pulsante UI a ogni tocco).
- **Atteso**: una sola estensione applicata nella stessa pausa (`totalBlocks: 3 → 4`), disattivazione/rimozione di `extend15` dalle azioni disponibili finché non si riprende o a riserva esaurita, rifiuto di una seconda richiesta nella stessa pausa.
- **Osservato**:
  - Dopo `r1`: `{ ok: true }`, `phase: 'break'`, `totalBlocks: 4`, **`canExtend15: true`**, `'extend15'` ancora presente in `actions` e pulsante visibile su `/admin`.
  - Dopo `r2`: **`{ ok: true }`**, `phase: 'break'`, **`totalBlocks: 5`**, **`canExtend15: true`**, `'extend15'` ancora presente in `actions`.
- **Nota diagnostica (sola lettura)**: in `app/server/engine.ts` (`control.action === 'extend15'`), il controllo `remainingQuestionsForGame(session, gid) > 0` guarda solo i quesiti già consumati e non sottrae i blocchi futuri già accodati, né blocca una seconda estensione nella stessa pausa.
- **Prove**: [qa-results-part3.json](prove-QA-T02-C/qa-results-part3.json) · [qa-results-part4.json](prove-QA-T02-C/qa-results-part4.json).

#### D2 · "Torna alla Home" da `/admin` lascia la TV su *La Piazza* dopo una partita singola — **Medio** · **Interfaccia (Codex)**
- **Caso**: `Q5` · **Frequenza**: sistematico (`2/2`, riprodotto in `collaudo-qa.mjs` e `collaudo-qa-part2.mjs`).
- **Passi per riprodurre**:
  1. Da `/tv` entra in **Un gioco solo** (*La Piazza*) e avvia una partita singola (es. *Il prezzo giusto*).
  2. Da `/admin` abbinato premi **Torna alla Home** (`data-sess-action="return-home"`) e conferma.
- **Atteso**: la sessione si chiude e la TV torna alla schermata **Home** (`Come giochiamo?`, con bottone `start-party` visibile).
- **Osservato**: la sessione viene chiusa correttamente (`snap === null`), ma sulla TV `localScreen` non torna a `'home'` quando `liveSnapshot` passa a `null`; la TV riapre **`La Piazza`** (`BOTTO! · La Piazza · 7 giochi`, `.shelf` visibile, `[data-action="start-party"]` assente).
- **Nota diagnostica (sola lettura)**: in `app/clients/tv/main.ts` (`socket.on('snapshot', ...)`), al passaggio `snap === null` non viene reimpostato `localScreen = 'home'`.
- **Prova oscurata**: [q5-defect-return-home-piazza.png](prove-QA-T02-C/q5-defect-return-home-piazza.png).

### Osservazioni minori (non bloccanti)

1. **O1 · Nomi duplicati in sala (`Q2` · Motore / UX, Neon + Luca)**: l'ingresso di un secondo giocatore fittizio con lo stesso nome `"Marta"` senza `resumeToken` restituisce `{ ok: true, name: 'Marta' }` e crea due profili distinti entrambi etichettati `Marta` sulla TV (visibile in [q2-sala-18-fhd.png](prove-QA-T02-C/q2-sala-18-fhd.png)). Da decidere con Luca se tollerarlo o disambiguare/avvisare in ingresso.
2. **O2 · `blockInfo` solo su snapshot Regia (`Q3` · Motore, Neon)**: `asnap().blockInfo` è valorizzato (`{ currentBlock: 1, totalBlocks: 3, ... }`), mentre `TvSnapshot` e `PlayerSnapshot` non espongono un oggetto `blockInfo` strutturato (la TV mostra comunque correttamente `"Blocco 1 di 3 completato!"` via testo della board in [q3-break-tv.png](prove-QA-T02-C/q3-break-tv.png)).

---

## Cosa funziona

Percorsi effettivamente verificati sulla build locale T02-C in **ambiente emulato** (Microsoft Edge headless + `playwright-core`, timer di fase pilotati tramite hook `schedulePhaseTimeout`, rete di loopback `127.0.0.1`):

- **Comando di verifica base dalla radice BOTTO**: `node turni/prove-T02-C/verifica.mjs` → exit code `0`, output `T02-C OK`, zero `pageerror`.
- **Stabilità controlli mobili (Q1 / A2)**: cursore *Hot Take* (`390×372` con 14 invii concorrenti e `320×334` con 3 invii), campo testo *Mente alveare* con selezione in mezzo alla parola (`390×372` con 9 invii e `320×334` con 8 invii, `"Albicocca"` → `"AlbXZocca"`), prezzo in cifre *Il prezzo giusto* (`320×334` con 14 invii concorrenti). Apertura/chiusura del drawer Regia conserva le bozze; doppio click rapido conferma una sola volta; al passo successivo la bozza viene azzerata.
- **Sala 15 e 18 profili a 1920×1080 + Regia scorrevole (Q2 / A3)**: nomi lunghi (`Alessandro Della Montagna`), accenti (`Niccolò`, `Élodie`, `Giusèppina`), selfie PNG sintetico geometrico (`512×512` ricodificato correttamente e visibile sulla TV senza overflow, fallback alla faccina funzionante in caso di file non decodificabile). Zero tagli, zero sovrapposizioni col QR, zero comandi privati sulla TV. Rientro del giocatore tramite `reload` senza duplicazioni. Lista Regia (17→18 giocatori) su `/admin` (`scrollY: 1009 → 1009`, `+5 pt`: `1073 → 1073`) e sul drawer telefono (`scrollTop: 934 → 934`) mantiene posizione e profilo espanso.
- **Resilienza rete breve, pausa intro e pausa tra blocchi (Q3)**: pausa/ripresa durante `intro` congela correttamente `remainingMs` e avvia `open` solo al termine dell'intro; disconnessione simulata `setOffline(true)` per ~1,2–1,5 s + `page.reload()` recupera il profilo senza duplicare giocatori o punti (`100 → 100`); schermata `break` tiene il QR separato dal testo; richiamo breve `recall` verificato dopo `break`.
- **Giochi, ruoli e intermezzo Casse (Q4)**: verificati *Il prezzo giusto*, *Alto o basso* (tocchi concorrenti OK), *Hot Take*, *Mente alveare*, *Sfumature* (ruolo privato solo al suggeritore `cueGiver` + tocchi concorrenti sulla griglia colori OK) e *Casse* (`1` solo giocatore attivo vs `5` in attesa, seconda scelta respinta con `already_answered`).
- **Impostazioni da Piazza e tastiera (Q5)**: *Annulla* non salva (`35→77→35`, `false→true→false`, `short→hour→short`); *Applica* persiste anche dopo reload `/tv`; *Ripristina predefiniti* aggiorna valori e controlli; navigazione tastiera (`ArrowRight`, `Tab`, `Esc`) con indicatore di focus visibile (`3px solid rgb(0, 185, 215)` + `boxShadow`); l'avvio di una partita singola non altera le impostazioni salvate della Serata.

---

## Modifiche

**Nessuna modifica** a codice sorgente, configurazioni, dipendenze, pacchetti di contenuto, salvataggi o file sotto `app/`. Sono stati creati esclusivamente il presente rapporto e gli script/prove oscurate in `turni/prove-QA-T02-C/`:

- `turni/QA-T02-C-esito.md` (questo rapporto)
- `turni/prove-QA-T02-C/collaudo-qa.mjs`, `collaudo-qa-part2.mjs`, `collaudo-qa-part3.mjs`, `collaudo-qa-part4.mjs` (copie/estensioni isolate della sonda)
- `turni/prove-QA-T02-C/qa-results.json`, `qa-results-part2.json`, `qa-results-part3.json`, `qa-results-part4.json` (log strutturati privi di segreti/spoiler)
- Prove visive oscurate: `q1-takes-320.png`, `q1-herd-320.png`, `q1-price-320.png`, `q2-sala-15-fhd.png`, `q2-sala-18-fhd.png`, `q2-selfie-fhd.png`, `q3-break-tv.png`, `q3-recall-tv.png`, `q5-settings-party.png`, `q5-defect-return-home-piazza.png`.
- `STATO.md` aggiornato per ultimo con passaggio a **Codex · T04**.

---

## Verifiche

| Prova | Dispositivo o simulazione | Atteso | Osservato | Esito e prova collegata |
| --- | --- | --- | --- | --- |
| Sonda `node turni/prove-T02-C/verifica.mjs` | Emulato · Edge headless + `playwright-core` (loopback, DB `:memory:`, timer pilotati) | `T02-C OK`, zero `pageerror` | Exit code `0`, `T02-C OK`, zero `pageerror` | **eseguito con successo** (output console) |
| **Q1** · Stabilità input e bozze (`takes`, `herd`, `price`, drawer Regia, doppio invio) | Emulato · Edge mobile `390×372` e `320×334` (ingombro tastiera simulato) | Focus, selezione e gesto stabili sotto >=14 invii; bozza conservata attraverso Regia; invio singolo; pulizia passo successivo | Tutto confermato su `takes` (14+3 invii), `herd` (9+8 invii, `"AlbXZocca"`), `price` (14 invii, `"42,50"`). *Nota: input testo `song` non raggiunto (vedi Casi non eseguiti).* | **eseguito con successo** (parziale su `song`) · [q1-takes-320.png](prove-QA-T02-C/q1-takes-320.png), [q1-herd-320.png](prove-QA-T02-C/q1-herd-320.png), [q1-price-320.png](prove-QA-T02-C/q1-price-320.png) |
| **Q2** · Sala 15/18 a 1920×1080, accenti, nome lungo, selfie fittizio, rientro, scroll Regia | Emulato · TV `1920×1080` + `/admin` e drawer `320×568` | Tutti i volti e nomi senza tagli, QR separato, zero comandi privati su TV, lista Regia scorrevole e stabile su ingresso/azioni | 0 tagli, 0 overlap QR, 0 comandi privati, selfie PNG `512×512` visibile, scroll Regia invariato (`1009→1009` su `/admin`, `934→934` su drawer), rientro senza duplicati. *Osservazione O1: nome duplicato `"Marta"` accettato due volte.* | **eseguito con successo** · [q2-sala-15-fhd.png](prove-QA-T02-C/q2-sala-15-fhd.png), [q2-sala-18-fhd.png](prove-QA-T02-C/q2-sala-18-fhd.png), [q2-selfie-fhd.png](prove-QA-T02-C/q2-selfie-fhd.png) |
| **Q3** · Regia telefono + `/admin`, rete breve + reload, pausa intro, `break` + un solo `+15` | Emulato · Edge TV + mobile + `/admin` (`setOffline` 1,5 s + `reload`) | Nessun duplicato/punto doppio; tempo risposta dopo intro; QR non copre testo `break`; `extend15` applicabile una volta sola | Rete/reload (`100→100`, 6 giocatori), pausa in `intro` e QR `break` superati. **`extend15` fallito (D1)**: accetta `r1` e `r2` nella stessa pausa (`totalBlocks: 3→4→5`, `canExtend15: true`). | **fallito** (difetto **D1**) · [q3-break-tv.png](prove-QA-T02-C/q3-break-tv.png), [q3-recall-tv.png](prove-QA-T02-C/q3-recall-tv.png), [qa-results-part4.json](prove-QA-T02-C/qa-results-part4.json) |
| **Q4** · 7 giochi, richiamo breve, tocchi concorrenti (`higher`, `hues`, `cups`), `chests` e `bandSlot` | Emulato · Edge TV + mobile (sessioni separate) | Regole coerenti, `recall` breve, azioni private solo al ruolo, tocchi stabili sotto invii altrui, leva/cassa singola | Verificati `price`, `higher` (tocchi OK), `takes`, `herd`, `hues` (ruolo privato + tocchi griglia OK), `recall` (in Q3) e `chests` (1 picker vs 5 waiter, 2° tentativo `already_answered`). *Parziale: `cups` (scelta post-mescolamento), `bandSlot` e passo testo `song` non raggiunti dal driver automatico.* | **eseguito con successo** (copertura parziale, vedi sotto) · [qa-results-part2.json](prove-QA-T02-C/qa-results-part2.json), [qa-results-part4.json](prove-QA-T02-C/qa-results-part4.json) |
| **Q5** · Impostazioni da Piazza, Annulla/Applica/Ripristina/Esc, tastiera/focus, partita singola → Home | Emulato · Edge TV `1280×720` + `/admin` | Annulla non salva, Applica persiste, Ripristina resetta, tastiera/focus utilizzabili, partita singola torna alla Home senza toccare la Serata | Impostazioni, persistenza reload, Ripristina, `ArrowRight`/`Tab`/`Esc`, focus visibile e conservazione impostazioni Serata superati. **Fallito ritorno alla Home (D2, `2/2`)**: la TV resta su *La Piazza*. | **fallito** (difetto **D2**) · [q5-settings-party.png](prove-QA-T02-C/q5-settings-party.png), [q5-defect-return-home-piazza.png](prove-QA-T02-C/q5-defect-return-home-piazza.png) |

---

## Casi non eseguiti

### 1. Sotto-casi non raggiunti dal driver automatico (nessun errore applicativo osservato)
- **Q1 (`song` — input testo del quiz musicale)**: raggiunta la fase `open` allo step iniziale `prepare`, senza avanzare allo step di digitazione; da verificare senza esporre titoli/soluzioni.
- **Q4 (`cups` — tocchi sui bicchieri sotto invii altrui)**: raggiunta la fase `open` sullo stato iniziale `wait` (mescolamento) prima dell'apertura dei pulsanti di scelta.
- **Q4 (`bandSlot` — leva privata singola)**: la sequenza di test con `partyLength: 'short'` non ha raggiunto l'intermezzo entro i tick previsti.

### 2. Prove fisiche e umane fuori perimetro dell'emulazione (da eseguire dal vivo / T07)
- **Tastiere native su smartphone fisici iOS e Android** (Safari iOS / Chrome Android): gestione reale viewport, zoom automatico input, tastierino numerico, fotocamera nativa per selfie reali.
- **TV 4K fisica dal divano** (leggibilità a distanza, resa colori/contrasto e audio reale dalle casse della TV).
- **Rete Wi-Fi della festa offline** con dispositivi fisici multipli (tempi reali di riconnessione e latenza LAN).
- **Prova di comprensione delle istruzioni con persone reali** senza suggerimenti esterni (prevista in T04/dal vivo).

---

## Per il turno successivo

- **Percorsi da leggere**: [STATO.md](../STATO.md), questo rapporto (`turni/QA-T02-C-esito.md`), [T02-C-esito.md](T02-C-esito.md) e [T03-esito.md](T03-esito.md).
- **Cosa va preservato**:
  - Stabilità input/bozze mobile A2 (`clients/phone/interaction.ts`), sala 15/18 profili A3 e impostazioni/tastiera di T02-C.
  - Negozio 3D e **Logo A · Cartellino** approvato da Luca (`games/price/{shop,scene,caption}.ts`, `clients/tv/price.{ts,css}`, `clients/phone/price.{ts,css}`).
  - Pacchetti contenuti R01–R08 e regola **zero-spoiler** sulle 36 clip musicali.
- **Azioni in ordine di importanza**:
  1. **Motore (Neon, prima di T07 / nel prossimo intervento motore)**: correggere **D1** (`extend15` in `app/server/engine.ts` affinché una pausa accetti al massimo una estensione `+15 min` e tenga conto dei blocchi già programmati rispetto alle riserve), più eventuale decisione su **O1** (nomi duplicati) e **O2** (`blockInfo` su TV/Phone).
  2. **Interfaccia (Codex · T04)**: correggere **D2** in `app/clients/tv/main.ts` (riportare `localScreen = 'home'` quando una sessione termina via `return-home` / `snap === null`), chiudere **A3** sui risultati di *Mente alveare* con 15 risposte distinte, procedere con scene di gioco, intermezzi e classifica, e verificare i 3 sotto-casi automatici residui (`song` input, `cups` pick, `bandSlot`).
- **Scelte ancora richieste a Luca**:
  - Riscontro visivo sulle schermate comuni di T02-C ([galleria T02-C](prove-T02-C/index.html)) e sulle sei espressioni TV di fallback per chi salta il selfie.
  - Preferenza su **O1**: se due ospiti digitano lo stesso nome (es. due `"Marta"`), lasciare due profili identici oppure disambiguare/avvisare automaticamente?
- **Campioni**: **Logo A · Cartellino** approvato da Luca; schermate comuni T02-C e sei faccine TV proposte e verificate in emulazione, in attesa di conferma di Luca.
