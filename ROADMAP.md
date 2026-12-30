# BOTTO! · Roadmap operativa · revisione 0.6

**Aggiornamento dopo T09.** Proseguire con la [roadmap T10–T11](ROADMAP-T10.md). La [revisione indipendente T10.0](turni/T10.0-esito.md) distingue ciò che è verificato dalle stime della consegna. Le assegnazioni e le previsioni temporali qui sotto documentano il piano precedente.

**Decisione di Luca · 29 dicembre 2026.** Antigravity (Neon) ha in carico l’intera realizzazione funzionale da T06.6-B a T09. Codex interviene in T10, una volta che i percorsi sono giocabili e documentati. Il budget momentaneo della chat non riduce il piano. I turni sono tappe di verifica e ripresa del lavoro. Neon può passare alla tappa successiva appena ha verificato la precedente.

**Obiettivo** · Una serata per circa 15 persone, amici anche di gruppi diversi. La TV presenta e crea occasioni per parlare. Il telefono permette di agire in pochi tocchi. Luca gioca insieme agli altri. Chi esce o rientra non blocca il gruppo. Una prima ora completa e blocchi aggiuntivi con finale sempre disponibile. Le cinque ore sono un obiettivo da misurare.

[Stato reale](STATO.md) · [Consegna da copiare](PIANO.md) · [Regole e prove dei nuovi giochi](docs/Espansioni.md) · [Esito fase 1](turni/T06.6-A-esito.md)

| Tappa | Responsabile | Condizione per avanzare |
|---|---|---|
| T06.6-A · chiusa | Neon + Helium Medium | 82 test, 20 prove simulate. Voto, pausa, Regia e dati di esito disponibili. |
| T06.6-B · chiusa | Neon + QA | Alto o basso completo su TV e telefono, 24/24 PASS Edge CDP. |
| T06.6-C · chiusa | Neon + QA | Sette giochi, due intermezzi, B6 «Chi gioca?», classifica ex aequo e pagelle (12/12 PASS Edge). |
| T06.6-D · chiusa | Neon | `contenuti-personali/` fuori build, `check:custom`, contabilizzazione 54 schede Prezzo, alternanza blocchi. |
| T06.7 · chiusa | Neon + QA | Tutorial funzionanti per tutti i 7 giochi + 2 intermezzi (8/8 PASS Edge). |
| T07 · congelata (sim.) | Neon | Copia autonoma `BOTTO-Portable-Win64-T07-7giochi/` verificata (149.13 MB). Prove fisiche con Luca da eseguire. |
| T08-A → E · chiusa | Neon + QA | Tutte e 5 le espansioni (`year`, `roll`, `sketch`, `age`, `frames`) integrate in Singola, Serata, Piazza 12 canali e tutorial. |
| T09 · chiusa (sim.) | Neon + QA | `111/111` test, `simulate --players 18`, durate misurate, candidato `BOTTO-Portable-Win64-T09-12giochi/` verificato, galleria `prove-T09/index.html`. |
| **T10 · partire qui** | **Codex, ragionamento alto** | Regia, identità visiva, icone, 3D, movimento, suono, scrittura, leggibilità e tempi finali. Nuova verifica prima del rilascio. |

**Due versioni recuperabili.** Per il 31 dicembre proteggere il nucleo collaudato. Lo sviluppo dei dodici giochi continua su una copia di lavoro. Se il tempo stringe, si può giocare con la versione più recente effettivamente verificata. Ogni novità incompleta resta fuori dalla scaletta pubblica. Il piano continua anche dopo la festa.

### Come lavorare senza dipendenze inutili

- Neon sviluppa anche TV, telefono, impostazioni, contenuti, tutorial e schermate finali. Deve essere possibile completare una serata senza strumenti di sviluppo. Rispettare la grafica esistente già adesso. Ridurre parole, evitare sovrapposizioni e dare un riscontro chiaro a ogni tocco.
- Helium Medium, coordinato da Neon, raccoglie contenuti, verifica fonti e ripete le prove. Un solo autore sui contratti condivisi alla volta. Nessuna comunicazione esterna necessaria. Registrare esito e prossimo passo nei file del progetto.
- Se mancano dispositivi fisici o materiali, indicare precisamente cosa resta da verificare. Usare dati di prova separati, proseguire le parti indipendenti e impedire che dimostrazioni o giochi privi di contenuti appaiano nella serata reale. Le prove con persone nuove si raccolgono appena disponibili.
- Evitare dipendenze dal mio passaggio finale. Usare testi brevi già leggibili, icone temporanee originali riconoscibili e scene semplici. Rendere sostituibili in un punto solo immagine, suono, testo e durata di ogni fase. Lasciare alla TV la presentazione e al server il tempo di gioco.
- A ogni tappa rileggere il solo esito precedente e la sezione necessaria. Se la sessione si interrompe, registrare in STATO cosa è stato provato, il primo test da ripetere e i file in modifica. Non ripartire dall’inizio.

### Riferimenti e prove per il passaggio a Codex

- **Durante lo sviluppo.** Affiancare ogni nuova vista alla schermata equivalente della Piazza e alla [guida visiva](docs/Stile.md). Per profondità, gerarchia e gesti usare il [negozio](turni/prove-T06.4.1/tv-09-price-open.png) e il [tutorial approvato](turni/prove-T06.5-B2/Esempio.mp4). Riprendere dai componenti esistenti caratteri, proporzioni, rilievi, colori, stati dei pulsanti e movimenti brevi. Sul telefono ridurre il testo. Conservare il gesto distintivo di ogni gioco.
- **A ogni consegna.** Salvare in `turni/prove-<turno>/` coppie TV e telefono della stessa azione prima del tocco, alla conferma e al verdetto. Per le modifiche a viste esistenti mantenere un confronto prima/dopo nello stesso formato. Per ritmo, animazioni o audio registrare un breve passaggio continuo a velocità reale con suono, includendo la transizione successiva. Annotare i secondi in cui si nota un problema.
- **Per riprodurre le prove.** Indicare versione, percorso di avvio, dimensioni dello schermo, numero e ruolo dei giocatori, prova reale o simulata, file interessati e difetti residui. Usare dati dimostrativi. Collegare i materiali all’indice T09 e aggiornare solo le prove superate da modifiche successive.

### Criterio di spesa e stile

- Conservare la Piazza e i giochi in primo piano, le icone rotonde e profonde, la mascotte TV e i fondali locali. Prima correggere lettura, dimensioni e contrasto. Un nuovo oggetto o gesto distintivo per gioco è sufficiente nella prima versione.
- Riutilizzare tastierino, scelta binaria, ricevuta, ritratti con alternativa senza foto, classifica, telefono dimostrativo e mano. Nessuna nuova scena 3D se basta cambiare contenuto. Produrre prima tre scatti, domanda, gesto ed esito. Registrare un video solo quando serve a giudicare il tempo.
- Mantenere l’ordine concordato dietro il sorteggio animato. Interventi del presentatore solo per tutorial e veri colpi di scena. Richiami brevi, ironia sulla giocata, nessun obbligo di riempire il silenzio. Solo gloria, niente portafoglio o acquisti da gestire. Recupero automatico e intermezzi semplici.
- Se il tempo stringe, salvare la versione funzionante, poi provare i nuovi giochi singolarmente. Non sostituire il portatile verificato con una prova. Tenere eventuali aggiunte tecniche più ampie fuori dal percorso critico della festa.

[Stato](STATO.md) · [Registro B1–B8](BUG-E-MIGLIORAMENTI-LIVE.md) · [Tutorial approvato](turni/prove-T06.5-B2/Esempio.mp4) · [Bozza telefono da semplificare](turni/prove-T06.5-B2/telefono.png) · [Copioni](turni/T06.5-A-regia-tutorial.md)

## 1 · T06.6-A · Chiudere i problemi di partita · Neon → Helium Medium

**Prima consegna, 29 dicembre · COMPLETATA.** [Esito T06.6-A](turni/T06.6-A-esito.md) (`82/82` test + `20/20` verifiche simulate Helium Medium su 2, 6 e 15 profili).

- [x] **B1.** Prima domanda su due telefoni. Provare chi è già in sala, chi rientra e chi arriva tardi. Ogni avente diritto può votare una volta. Chi deve aspettare capisce quando entrerà. Nessuna risposta accettata a tempo scaduto.
- [x] **B2–B3.** Mettere in pausa appena appare un valore. Il risultato deve essere già leggibile, il titolo libero e la pausa indicata una sola volta. QR richiamabile con Q. Alla ripresa nessun doppio punteggio o audio.
- [x] **B8.** Collegare i tempi al server e predisporre in Regia «Avanti» e «Altri 10 s» a risultato acquisito. Provare 7 s per l’esito ordinario, 10–12 s quando la sala si divide, uno solo indovina o tutti sbagliano, 8 s per la classifica. Risultato leggibile entro il primo secondo. Avanzamento automatico anche senza Luca.
- [x] Concordare i dati disponibili sul telefono dopo la chiusura. Servono scelta personale, soluzione, punti e compagni con la stessa risposta quando il voto è pubblico. Nessuna anticipazione o associazione dei voti anonimi ai nomi.

**Consegna** · Completata in [turni/T06.6-A-esito.md](turni/T06.6-A-esito.md) con prove Helium su 2, 6 e 15 profili simulati in [turni/prove-T06.6-A/](turni/prove-T06.6-A/risultati.json). Prove su dispositivi fisici reali distinte per T07. Neon prosegue con **T06.6-B**.

## 2 · T06.6-B · Un giro completo di Alto o basso · Neon (COMPLETATA · [Esito](turni/T06.6-B-esito.md))

- [x] **B4.** Sulla TV domanda in lingua naturale, due immagini grandi e confrontabili, unità accanto ai valori. Conservare il periodo se cambia il senso del confronto. Spostare i dettagli editoriali in Regia.
- [x] **B5.** Sul telefono riprendere la Piazza con forme morbide, bordi profondi, icone e colori della scena. Un titolo, due tasti e un solo timer. All’esito «Era più basso!» con le due cifre, i punti e i volti. Eliminare etichette generiche e ripetizioni. Niente emoji di prova nella versione finale.
- [x] **B7.** Dopo il voto schierare i volti per scelta e dare rilievo all’unica persona che ci ha preso. Distinguere le astensioni. Con 15 persone preferire un protagonista e conteggi leggibili a una fila di miniature.
- [ ] Provare con due persone nuove (prova fisica con Luca). Registrare un giro dal voto alla classifica con TV e telefono affiancati.

**Integrazione** · Usare il contratto di T06.6-A, in particolare `lastOutcome.comparison`, `peers` e `peersTotal`. Nessun dato di esito prima della chiusura. Verificare anche la riapertura del telefono dopo il verdetto. Conservare B8 a 7/11/8 s con Avanti e Altri 10 s. Neon effettua una revisione funzionale e passa a C. Se la risposta è già chiara, lasciare il tempo restante alle persone senza aggiungere una battuta.

## 3 · T06.6-C · Chiudere i sette giochi · Neon su tutte le superfici

| Ordine | Gioco | Cosa deve funzionare e vedersi |
|---|---|---|
| 1 | Alto o basso | Ripetere il campione su parità, risposta mancata, scelta unanime e vincitore unico. |
| 2 | Il prezzo giusto | Foto autentica, stima confermata, differenza leggibile. Evidenziare chi si avvicina e la stima più sorprendente. Verificare finale e parità. |
| 3 | Hot Take | Voto anonimo distinto dalla previsione. Dare il volto solo alla previsione migliore e tempo per discutere la divisione della sala. |
| 4 | Mente alveare | Raggruppare le risposte e i volti, rendere chiara la Mucca Rosa. Provare testi lunghi e gruppi a pari merito. |
| 5 | Bicchieri matti | Verificare scelta, rivelazione e pausa durante lo scambio. Mostrare chi ha puntato su ciascun bicchiere solo al verdetto. |
| 6 | Sfumature | Evidenziare chi suggerisce. Far capire chi attende e chi deve toccare. Separare le pedine sovrapposte. |
| 7 | Indovina la canzone | Verificare primo titolo valido, canto facoltativo, voto del pubblico, timeout e isolamento della musica del quiz. |

- [x] **B6 e classifica.** Ingresso «Chi gioca?» con profilo riconoscibile e alternativa senza foto. In finale valorizzare il vincitore o tutti gli ex aequo, poi mostrare la lista completa. Controllare nomi lunghi, foto mancanti e pagelle.
- [x] **Intermezzi.** Provare bauli e gratta e vinci/slot, inclusi esito vuoto, bonus applicato una sola volta e ritorno alla partita.
- [x] Per ogni gioco segnare prova singola e Serata, esito con risposta, senza risposta e dopo riconnessione. Verificare che chi lascia la partita non blocchi gli altri. Riesaminare i vecchi P3 solo se ancora riproducibili. ([Esito T06.6-C](turni/T06.6-C-esito.md))

## 3 bis · T06.6-D · Aggiungere contenuti senza una nuova build

**Cosa esiste.** Il [caricatore](app/server/content-loader.ts) legge pacchetti locali in `app/content`. Ci sono già [importazione](app/tools/import-content.mjs) e [controlli](app/tools/audit-content.mjs). Le domande di un tipo già supportato sono dati. Un nuovo tipo di gioco richiede ancora regole, interfaccia e test. Evitare una riscrittura generale.

**Prima consegna proposta.** Affiancare ai pacchetti una cartella personale esterna alla build e un modello per gioco. Un file di testo, una voce per riga, per soggetti e temi. Tabella UTF-8 con intestazioni per anno, titolo, risposta, fonte e nome foto. Per immagini o audio usare file locali forniti e autorizzati. Niente editor grafico necessario per partire.

| Cosa vuole aggiungere Luca | Operazione da rendere possibile |
|---|---|
| Una parola per il disegno | Scrivere «ombrellone» nel file della categoria Spiaggia. |
| Un tema per Rullino | Aggiungere «La cena che non rifaresti» su una riga. |
| Un evento | Compilare evento, anno e fonte. Foto facoltativa. |
| Un annuncio | Copiare la foto in media e indicarne il nome, il titolo, il prezzo e la fonte. Nessuna modifica a TypeScript. |
| Un completamento per Gemello | Aggiungere il testo e, se utili, le varianti ortografiche accettate. |

- [x] Neon prepara prima un modello testuale e uno con immagine, con un comando unico «Controlla contenuti». Mostrare file, riga, errore e conteggio effettivo. Gli esempi non devono mescolarsi alle domande. Conservare il pacchetto valido se un’aggiunta è difettosa. Riprovare dopo correzione senza duplicati.
- [x] Limitare i percorsi alle cartelle previste, controllare tipo, file mancante, doppioni, intervalli e campi obbligatori. Tenere risposte e fonti private fino al verdetto. Identificatori stabili anche se si riordinano le righe. Applicare gli aggiornamenti alla prossima partita, preservando la sessione salvata.
- [x] Usare per il conteggio gli stessi criteri del gioco. Prezzo ha 54 schede sorgente, una riservata alla dimostrazione, quindi 53 giocabili e 50 ordinarie se si accantonano le tre del finale. L’audit attuale sottrae solo le tre finali dalle immagini valide. Rendere esplicita la destinazione delle schede, evitando altre eccezioni legate a singoli nomi di file.
- [x] In [resilience-and-content.test.ts](app/tests/resilience-and-content.test.ts) separare il controllo del pacchetto base dai test di espansione. Mantenere i controlli di integrità, verificare che una voce valida aggiunga esattamente un elemento e che una errata non cancelli il resto. Conservare la cartella personale durante gli aggiornamenti del portatile.
- [x] Prova finale su una copia locale. Aggiungere un testo e una foto, riavviare, provarli, rimuoverli e ritrovare il catalogo precedente. Nessuna ricompilazione. ([Esito T06.6-D](turni/T06.6-D-esito.md))

### Durata e alternanza

- Il comando `extend15` oggi aggiunge i giochi estendibili della selezione iniziale che hanno ancora domande e partecipanti sufficienti. Aggiungendo canali può cambiare durata. Separare catalogo, selezione per la serata e dimensione del blocco.
- Per un blocco breve scegliere dal tempo misurato una prova rapida e una sociale, oppure una sola prova lunga. Evitare due attese lunghe consecutive e alternare input numerico, scelta, conversazione e creatività. Evitare repliche di contenuti già usati anche dopo la ripresa. Escludere giochi senza materiale o con troppo pochi attivi.
- Aprire con una scelta immediata, passare a una stima e poi a un gioco che faccia parlare. Risultato ordinario 7 s, momento speciale 10–12 s. Nei giochi di discussione dare una finestra dedicata prima del voto. La Regia può abbreviare o prolungare senza diventare obbligatoria.
- Verificare 60 min + fino a 16 estensioni da circa 15 min. Helium simula 15 giocatori, uscite e rientri, zero duplicati, interruzione a ogni blocco, finale ancora disponibile e carenza di contenuti. Cronometrare poi un blocco vero con Luca. Se il materiale finisce, offrire una scelta più breve o il finale. Non promettere cinque ore finché la simulazione e i tempi reali non lo sostengono.

## 4 · T06.7 · Tutorial funzionali · Neon + Helium Medium

Fissare prima i comandi veri. Poi produrre in serie le sei dimostrazioni mancanti. Una sequenza di gesti, testi e stati per gioco basata sul [copione](turni/T06.5-A-regia-tutorial.md). Il tempo di risposta non parte durante la dimostrazione. Niente richieste esterne a runtime. Mantieni la voce B di Prezzo, prepara agganci audio facoltativi per gli altri e una versione completa anche in silenzio. Codex seguirà le registrazioni definitive in T10.

- [x] Il prezzo giusto approvato in app. Conservare foto riservata, manina, voce B e lieve abbassamento musicale. Verificare nuovamente nel portatile.
- [x] Prima serie, Alto o basso e Bicchieri matti. Rendere evidente il momento del tocco.
- [x] Seconda serie, Hot Take e Mente alveare. Mostrare come si passa dal voto alla previsione e come si forma una maggioranza.
- [x] Terza serie, Sfumature e Indovina la canzone. Mostrare i cambi di ruolo sul telefono di chi è di turno e di chi aspetta.
- [x] Per i due intermezzi usare un gesto e una frase nel momento della scelta. Evitare di interrompere la sorpresa.
- [x] Riutilizzare presentatore, telefono, manina e pose del campione. Primo incontro 6–15 s secondo la complessità, richiami brevi e silenziosi. Il tempo di risposta parte dopo. Nessuna soluzione del mazzo giocabile nella demo.
- [x] Provare senza audio, con movimento ridotto, in pausa, al secondo incontro e in modalità singola. ([Esito T06.7](turni/T06.7-esito.md))

## 5 · T07 · Prima versione stabile e prova generale · Neon

**Prima delle espansioni.** Helium verifica la build integrata e i percorsi ripetitivi. Neon controlla il pacchetto aggiornato e conserva la precedente versione funzionante separata dai salvataggi. Eseguire il giro breve e cronometrare una Serata completa con i tempi nuovi, inclusi i tutorial. Se si supera l’ora ridurre il numero di domande prima di tagliare il tempo di discussione.

- [ ] PC della festa, TV 4K vista dal divano, Wi-Fi senza Internet, iPhone e Android. Leggibilità, QR, rientro, pausa, audio e recupero dopo riavvio. *(Prove fisiche reali con Luca ancora da fare)*
- [x] Verificare «Finisci qui», estensione di 15 minuti, classifica finale, rivincita e seconda serata pulita. Controllare il portatile da una cartella diversa.
- [x] Conservare questa versione in una cartella distinta (`BOTTO-Portable-Win64-T07-7giochi/`), registrare data, comandi e prove ([Esito T07](turni/T07-esito.md)). Proseguire T08 sulla copia di lavoro anche se la prova fisica è ancora da fare.

## 6 · T08 · Cinque espansioni dalla lista originale · Neon

Tutte e cinque fanno parte del lavoro affidato ad Antigravity. [Le schede esecutive](docs/Espansioni.md) specificano azioni, punteggi proposti, contenuti, casi limite e test. I primi tre titoli conservano la precedenza. Se uno è bloccato dai materiali, terminarne la parte verificabile e procedere agli altri.

| Ordine tecnico | Titolo | Cosa lo distingue |
|---|---|---|
| A | Indovina l’anno | Una stima aperta e una linea del tempo per confrontare i ricordi della sala. |
| B | Sfida Rullino | Il pubblico crea la galleria, vota in anonimato e scopre gli autori. |
| C | Un tratto di troppo | Disegno condiviso a turni, ruolo segreto, discussione e accusa. |
| D | Indovina l’età | Fasce e indizio facoltativo. Decidere quando bloccare la risposta. |
| E | Fotogrammi, dalla voce Framed | Tre immagini e tre occasioni di riconoscere un’opera. |

Separare riuso tecnico e varietà della partita. Condividere trasporto, timer, comandi, ricevute e salvataggi. Cambiare il gesto centrale e il modo in cui si scopre il risultato. Non mettere tre stime di fila. Preparare una mini dimostrazione per ogni espansione con lo stesso sistema dei sette.

## 7 · T09 · Integrazione e passaggio a Codex (CONSEGNATA · [Esito](turni/T09-esito.md))

- [x] Neon verifica ingresso dalla Home, gestione profilo, Piazza con tutti i canali, impostazioni, Serata, partita singola, uscita e ripresa. Nessun canale senza contenuti, nessuna schermata morta. Verificare che gli intermezzi non sostituiscano domande ancora dovute e che il finale riservato resti disponibile.
- [ ] Eseguire da app `npm run check:all` e `npm run simulate -- --players 18`. Controllare la copertura effettiva del simulatore e aggiungere percorsi mirati se salta una nuova modalità. Verificare 2, 6 e 15 profili, chi abbandona, chi rientra e una sessione salvata prima delle espansioni. Registrare risultati e regressioni rispetto alla fase 1.
- [ ] Con Helium misurare giro breve, prima ora, +15 e massimo raggiungibile. Riportare quanti contenuti vengono davvero usati, tempi di risposta, tempi di lettura e tempi morti. Distinguere il timer del server dalle pause decise dalla sala e dai tempi reali di caricamento.
- [x] Preparare una versione candidata autonoma separata dalla copia T07 (`BOTTO-Portable-Win64-T09-12giochi/`). Verificare avvio offline da una cartella diversa e seconda partita pulita. Lasciare intatti dati locali e salvataggi di Luca. Riportare le prove fisiche ancora mancanti senza simularne l’esito.
- [ ] Scrivere `turni/T09-esito.md` con una riga per gioco e intermezzo. Per ognuno indicare modalità attive, percorso di avvio, contenuti validi, tempi configurati, prove, problemi e file di riferimento. Allegare un indice locale di domanda, azione ed esito per TV e telefono (`turni/prove-T09/index.html`). Usare demo e profili sintetici. Nessuno spoiler su contenuti della serata o QR reale.
- [x] Elencare i punti di sostituzione per icone, 3D, gesti, testi, audio e durate. Aggiornare STATO con il prossimo incarico effettivo. Solo a questo punto passare il progetto a Codex.

## 8 · T10 · Regia e rifinitura finale · Codex in modalità alta

**Dettaglio operativo e criteri di uscita** · [T10-A → T11](ROADMAP-T10.md). Le tre verifiche riaperte in T09 passano a T10-A.

1. **Prima il divano.** Esaminare la galleria e una serata vera o registrata. Correggere gerarchia, contrasto, densità, dimensioni e ripetizioni. Verificare su telefono piccolo e TV 4K. Includere Home, Piazza, profili, impostazioni, Regia, pausa, errori, classifiche e pagelle.
2. **Identità.** Usare Piazza e negozio approvati come riferimento. Rifinire icone arrotondate e profonde, oggetti e materiali 3D, luce e ombre. Ogni gioco deve avere un segno riconoscibile anche in piccolo. Preservare i giochi in primo piano e gli avatar nei momenti sociali.
3. **Movimento.** Curare il sorteggio preparato, l’ingresso nel gioco, la mano, gli sguardi del televisore, il gesto decisivo, la sorpresa e il podio. Pochi movimenti fluidi e replicabili. Verificare pausa, ripresa, movimento ridotto e assenza di ingressi ripetuti.
4. **Ritmo e voce.** Ritarare il tempo di lettura e i silenzi in base alle prove. Lasciare spazio a risate e discussione, evitando attese automatiche inutili. Rifinire tutorial, frasi facoltative e richiami. Voce B come riferimento, musica appena più bassa durante il parlato, temi originali e transizioni coerenti. Nessuna sovrapposizione durante il quiz musicale.
5. **Verifica finale.** Prima/dopo per le modifiche importanti, controllo della durata dei blocchi, nuova regressione e riallineamento del candidato. La versione per la festa si sceglie dopo la prova fisica. Conservare una copia funzionante di riserva.

## Idee conservate fuori dal mandato T08

La lista originale rimane disponibile per il futuro. Nessun gioco extra sotto deve rallentare la consegna dei cinque.

| Aggiunta | Costo relativo | Prima versione e limite |
|---|---|---|
| Pacchetti per giochi esistenti | Minimo | Annunci surreali, case assurde, completamenti Gemello, confronti di popolarità con fonte e periodo. Nessun nuovo canale necessario. |
| Vero o falso estremo | Basso | Due pulsanti, notizia, verdetto e spiegazione di una riga. Il lavoro maggiore è verificare i fatti. Prima alternativa per un canale successivo. |
| Censimento | Basso–medio | Una domanda numerica facoltativa in sala, poi una stima pubblica della media o del totale. Usare solo risposte effettive, aggregate e senza nomi. Saltare con troppo pochi contributi. Ottimo come intermezzo. |
| Incassa o rischia | Medio | Tutti scelgono insieme se fermarsi o continuare. Un doppione azzera la manche solo per chi rischia. Nessun archivio da riempire, ma servono turni, stop e punteggi affidabili. |
| Torneo esterno e squadre miste | Da rivalutare | Pronostici semplici per gli spettatori. Asta, portafoglio attivo, scudi e scommesse restano fuori dalla versione della festa. |

### Memoria delle scelte

- Prezzo deve mostrare le stime sorprendenti prima del vincitore. In Mente alveare distinguere Gregge e Gemello con istruzioni diverse. Conservare il raggruppamento dei sinonimi, la Mucca Rosa come titolo comico senza penalità aggiuntiva e il momento della coppia esatta.
- Usare le opinioni anonime della sala per Hot Take. L’autore si rivela solo se vuole. In Sfumature le foto sono pedine. In Canzoni vince il primo titolo scritto valido, poi canto facoltativo e giudizio del pubblico. Nelle casse lasciare che tutti consiglino chi sta scegliendo. Nella slot far vedere le bande formate dai biglietti grattati.
- Presentatore sobrio, menzioni di eventi passati solo se sostenute dai dati della partita. Pagelle leggibili una persona alla volta. Nessun gioco deve richiedere amicizie pregresse. Idee escluse e varianti restano consultabili nel documento iniziale.
