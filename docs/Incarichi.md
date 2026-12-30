# BOTTO! · Incarichi e integrazione

**Turni correnti.** Applicare [AGENTS.md](../AGENTS.md), la [Design Bible](../BOTTO-DESIGN-BIBLE.md) e la [ripartizione operativa](../PIANO.md). Includere il capitolo pertinente e le prove del §15 in ogni incarico delegato. Chi integra verifica il risultato con i criteri del §16. Le schede seguenti descrivono ruoli storici.

**Assegnazione 0.5.** Fino a T09 Neon implementa e integra tutte le superfici, compresi TV, comandi sul telefono e tutorial. Helium Medium segue ricerca e QA. Codex rifinisce a T10. [Roadmap vigente](../ROADMAP.md) e [mandato operativo](../PIANO.md). I ruoli storici più sotto valgono come descrizione tecnica, non come vincoli di assegnazione.

**Situazione dopo T02-A.** L’[ordine dei prossimi turni](../PIANO.md) prevale sulle fasi iniziali descritte qui sotto. Neon ha già creato i sette moduli e i due intermezzi. Le ricerche R01–R08 sono concluse. Consultare [difetti e verifiche](../turni/T02-A-esito.md) e [contratti operativi](../app/shared/contracts.ts).

Queste schede descrivono lavoro futuro. Il [piano dei turni](../PIANO.md) assegna i compiti. I percorsi di codice nella tabella sono relativi ad `app/`. Le righe descrivono responsabilità che uno stesso agente può ricoprire, senza richiedere una chiamata per ciascuna. L’integratore le assegna per fasi. Usare [documento tecnico](Documento-tecnico.md), [schede gioco](Minigiochi.md) e [contratti](contratti.ts) della stessa revisione. Cartelle, comandi e prove sotto sono da creare nel progetto di sviluppo, separato da queste bozze e da altri giochi di Luca.

Per la UI applicare la [mappa delle schermate](Schermate.md) secondo il turno. I tipi iniziali 0.2 sono conservati come base per la revisione documentale 0.4.

## Ordine di lavoro

**Prima fase.** L’integratore prepara un progetto minimo, pubblica i tipi, lo schema degli eventi, un set di dati fittizi, gli script comuni e un gioco di esempio. Definisce un punto di registrazione per ogni gioco. Nello stesso tempo si possono progettare il negozio, la mascotte, il copione e il formato dei contenuti.

**Seconda fase.** Con gli stessi dati fittizi si sviluppano in parallelo scena, controller, server e regole di `price`. Integrare una risposta completa prima di produrre le altre scene. Nell’ambiente di prova l’integratore deve poter passare da intro a risposta, rivelazione, riconnessione e classifica senza aspettare timer reali.

**Terza fase.** Approvata la sequenza campione, un agente per ciascun gioco attivo. Ordine di integrazione consigliato nel [piano per la festa](Documento-tecnico.md). Riutilizzare librerie di modelli, luce, timer e input. Se un gioco necessita di un nuovo tipo di comando, inviare prima un esempio e il test che lo richiede al responsabile dei contratti.

## Responsabilità sui file

Prima dell’integrazione, Helium lavora fuori da `app/` secondo [R01](../turni/R01.md). Neon integra in `content/<id>/` solo materiale verificato in un turno successivo. Codex scrive e revisiona le frasi, Neon ne implementa la riproduzione.

| Incarico | Scrive solo in | Consegna e prova decisiva |
| --- | --- | --- |
| Coordinamento e contratti | Radice, `shared/`, `registry/`, `tools/` | Versioni, lockfile, validatori, tipi, orologio fittizio, catalogo dei moduli e build offline. Un modulo assente non rompe il menu. |
| Server e salvataggi | `server/` | Stanza, ruoli, ID, orologio, coda delle domande, punteggi e SQLite. Ripetendo una risposta o riavviando dopo un premio, i totali coincidono. |
| Telefoni e regia | `clients/phone/`, `clients/admin/` | QR, rientro, selfie, input, ricevute, abbinamento regia e azioni rapide. Aprire il pannello non perde il testo di Luca. |
| Scena TV | `clients/tv/` | Unico renderer, caricamento, luci comuni, interfaccia TV, cambio scena, vista di emergenza. Demo in 4K con perdita simulata della scena. |
| Modellazione | `art/models/` | TV, mani, antenne, icone, avatar, modelli dei set concordati e sorgenti. Anteprime frontali e laterali con luci di prova. |
| Animazioni | `art/motion/` | Rig, sei espressioni, camminata, gesti, ingresso breve e lungo, classifica. Saltare e riprendere da un momento qualsiasi porta alla posa prevista. |
| Ogni singolo gioco | `games/<id>/` | Regole pure lato server, vista pubblica, input privato, logica della scena, dati fittizi e test della [scheda](Minigiochi.md). Non apre socket, non crea renderer, non cambia direttamente la classifica. |
| Ricerca e verifica · Helium Medium | `content/<id>/` per il singolo incarico | Proposte con provenienza, criteri di verifica e riserve. Per le canzoni solo catalogo e alias fino alla disponibilità del materiale locale. Zero fonti esterne richieste durante la serata. |
| Copione · Codex | `editorial/it/` | Frasi brevi, legate a fatti, alternative senza nomi e indicazioni sulle pause. Prova di lettura a voce alta su 10 eventi consecutivi. |
| Voce e sintesi locale | `audio/voice/` | Stessa voce per nomi e frasi, file fissi, coda e cache. Test con 15 nomi simultanei e sintetizzatore indisponibile. |
| Suono e musica | `audio/mix/`, `audio/music/` | Prima controlli di volume e segnali, poi OST per gioco. La clip da indovinare è isolata. La voce si capisce dal divano. |
| Collaudo | `qa/` | Simulazione di 15 client, prove di guasto, sessione completa, rapporto con hardware e difetti ripetibili. |

L’integratore gestisce i file condivisi e le dipendenze. Se lo stesso agente copre più ruoli, elencarli prima di lavorare. Usare rami separati se il progetto sarà in Git, altrimenti cartelle con proprietario unico. Importare i moduli nel registro centrale in sequenza. Non modificare la raccolta dei prototipi.

## Contratto fra i reparti

### Server, giochi e interfacce

Le modalità `party` e `single` sono gestite dal server, fuori dai moduli. Il bonus di rientro passa dal registro dei punti con un vincolo di unicità per sessione e giocatore. In modalità `single` non avviare `cards` né l’estrazione. Il file [contratti.ts](contratti.ts) è un punto di partenza tipizzato. L’integratore lo copia nel progetto e ne mantiene una sola versione operativa. I tipi non validano da soli il traffico. Ogni gioco deve dichiarare esplicitamente quali campi di stato sono pubblici in ogni fase.

- Un modulo crea lo stato privato serializzabile da contesto e contenuto. Non legge orologio, rete o generatore casuale direttamente. Il server fornisce tempi ed estrazioni persistite. Il metodo `board` produce soltanto la vista TV, `prompt` produce l’azione privata autorizzata.
- Canali minimi `answer`, `admin`, `receipt`, `snapshot`, `resync` e segnale di disponibilità audio riservato alla TV. Un comando di regia obsoleto chiede una vista aggiornata. Solo il server applica `nextStep`, `lock`, `resolve`. Gli eventi `left` e `deadline` hanno sempre un esito definito.
- Separare `games/<id>/server.ts` e `games/<id>/scene.ts`. Un eventuale `public.ts` contiene soltanto tipi, testo pubblico e definizioni dei comandi. I moduli della TV e del telefono non importano il codice server né le soluzioni.
- Salvare una prova JSON per stato di domanda, giocatore in attesa, giocatore che ha risposto, rivelazione, scadenza e pausa. Ogni caso contiene anche il risultato atteso. Includere il caso in cui nessuno risponde.

Esempio di una stima privata da 39,90 € e della relativa ricevuta. I campi sensibili restano nel server.

```json
{
  "kind": "answer", "game": "price", "sessionId": "demo",
  "roundId": "price-03", "stepId": "estimate-1",
  "commandId": "cmd-47", "payload": { "cents": 3990 }
}
```

```json
{ "commandId": "cmd-47", "ok": true, "revision": 24, "acceptedAtMs": 1800000000420 }
```

### Modelli, camera e movimento

**Convenzioni proposte.** Metri, Y verticale, pose neutre e scala applicata. Punto di origine ai piedi dei personaggi e alla base degli oggetti. Verificare l’orientamento con una scena campione. File GLB autosufficienti e sorgenti modificabili. Segnalare dimensioni, materiali, texture, licenza, clip e modalità di smaltimento. Per la mascotte concordare i nomi `root`, `case`, `screen`, `hand_L`, `hand_R`, `foot_L`, `foot_R`, `antenna_L`, `antenna_R`. Animazione e modellazione provano insieme una rotazione e un gesto prima di produrre le altre clip.

**Passaggio di scena.** Il proprietario della TV precarica il prossimo set, prepara la camera e chiama `prepare`. Al cambio invia la vista corrente con `sync`, aggiorna la scena con `render` e al termine chiama `dispose`. Un caricamento superato viene interrotto. Una risorsa condivisa si libera solo dopo l’ultimo uso. Se lo sfondo fallisce, conservare domanda e controlli. Se manca un dato necessario come la foto, saltare il quesito.

**Sincronizzazione.** Ogni gesto o suono ha ID, inizio e scadenza. La TV calcola il tempo trascorso dal momento indicato dal server, non dal numero di fotogrammi. Dopo una riconnessione ripristinare posa, punti e timer correnti. Scartare applausi e battute scadute. Il gesto non può decidere se la risposta è giusta o quando accreditarla.

### Redazione, voce e musica

Importare le [50 battute riviste](../riferimenti/prototipi/Battute.json). Conservare gli ID e aggiungere un filtro con evento, condizioni, personaggi, durata, pausa ed espressione. I campi di esempio del vecchio tabellone non sono dati di gioco. Per esempio `alto` nel vecchio JSON riguarda una lampada carissima, non il canale Alto o basso. L’agente editoriale lo associa a `price.overestimate` solo se l’oggetto è una lampada e la stima è almeno dieci volte il prezzo.

**Esempio di sorpasso.** Il server emette `rank.leadChanged` solo quando c’è un nuovo primo unico. La TV fa salire Giulia sopra Luca. Dopo la reazione della stanza, `sorpasso_1` ricompone «Giulia. Primo posto.» e, dopo la pausa, «Luca. Grazie per averglielo tenuto caldo». Se manca un nome scegliere una battuta generica o tacere. Mai commentare un sorpasso inventato dal solo ordine di visualizzazione. Per il recupero dopo tre errori si può usare «Mi permetta di controllare che il sistema stia funzionando correttamente». Controllare prima le varianti con `carte_zero` e `carte_max`. Riscrivere i riferimenti espliciti alla carta per le casse. Non modificare la raccolta storica.

- Prima le istruzioni, poi gli annunci, per ultime le battute. Mirare a 8–12 commenti facoltativi nella prima ora, senza quota minima. Almeno 90 s tra due interventi comici, una battuta per manche al massimo, nessun bersaglio ripetuto entro 10 minuti. Nessuna battuta che renda identificabile l’autore di un Hot Take.
- Preparare segmenti fissi e un indice con ID, trascrizione, durata effettiva, pausa in millisecondi, versione del testo e della voce. Generare all’ingresso al massimo una clip per combinazione di nome normalizzato, voce e versione. Un ID casuale lega il file alla sessione. Evitare nomi scelti dagli utenti nei percorsi. Cancellare la cache alla chiusura definitiva.
- Codex prepara la direzione vocale e valuta il risultato. Antigravity implementa coda e riproduzione. Puntare a un italiano chiaro e cortese, timbro maschile adulto leggermente sintetico, con cadenza giocosa e qualche verso elettronico breve. Il presentatore resta un personaggio discreto. Nessun doppiaggio continuo. Prima valutare un sintetizzatore italiano locale su CPU come Piper con modello di cui siano verificate disponibilità, licenza e qualità. Non vincolare il gioco a quella scelta. Confrontare 15 nomi e tre battute complete, misurare la coda, verificare gli stacchi. Fallback con clip fisse senza nomi e sottotitoli. Nessun servizio cloud obbligatorio in partita.
- Quattro gruppi di volume separati per voce, OST, effetti e quiz musicale. Abbassare l’OST sotto la voce. Durante il quiz musicale lasciare solo la clip, poi silenzio per chi canta. La [prova Pausa pranzo](../riferimenti/prototipi/Pausa-pranzo.mp3) guida la piazza. La produzione musicale definitiva arriva dopo la prova dei set.

## Modello di incarico da consegnare a un agente

> Realizza **[modulo]** nella cartella **[percorso]**. Leggi la revisione 0.4 e la tua scheda. Usa le interfacce concordate. Il caso principale da mostrare è **[sequenza]**. Riproduci anche **[anomalia]**. Se dipendi da codice in costruzione usa i dati fittizi comuni. Riporta prima ogni cambiamento richiesto alle interfacce. Consegna file modificati, istruzioni di prova, risultato atteso e osservato, limiti e dipendenze aperte. Per una scena includi un’inquadratura in movimento e una a domanda aperta. Per un gioco includi una prova con risposte doppie, una disconnessione e un round senza risposte.

**Comandi da predisporre** durante la prima integrazione. Gli script previsti sono `npm run dev`, `npm run check`, `npm test`, `npm run build`, `npm run simulate -- --players 15`, `npm run party`. Quest’ultimo avvia la build già pronta senza scaricare nulla. Accettare la consegna dopo verifica delle prove del modulo e del percorso completo sulla versione integrata.
