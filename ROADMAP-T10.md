# BOTTO! · Dalla consegna Neon alla serata · T10–T11

[Audit T10.0 con prove](turni/T10.0-esito.md) · [Stato](STATO.md) · [Piano precedente](ROADMAP.md) · [Espansioni](docs/Espansioni.md)

**Direzione vigente** · [Design Bible](BOTTO-DESIGN-BIBLE.md). Il catalogo T10-A/B comprende dodici giochi e due intermezzi. Da T10-B.1 Bicchieri è un extra della Serata. Il dado è un comando della Piazza. Prima chiudere i difetti che rendono incerta la serata, poi spendere sulle scene che gli amici ricorderanno. Codex dirige T10. Neon può correggere motore e strumenti in parallelo se Luca lo avvia. Helium Medium raccoglie contenuti e ripete collaudi per Neon. Nessun agente esterno è partito con questa revisione.

| Ordine | Cosa si ottiene | Chi può lavorare |
|---|---|---|
| T10.0 · fatto | Misure, riscontri e difetto riproducibile | Codex |
| T10-A · fatto | Una scaletta affidabile e contenuti realmente aggiungibili ([Esito](turni/T10-A-esito.md), `115/115` test + `14/14` Edge) | Neon |
| [T10-B · fatto](turni/T10-B-esito.md) | **Un giro modello, dalla Piazza alla reazione degli amici** | **Codex** |
| **[T10-B.1 · fatto](#t10-b1)** | Domanda, controller, schieramenti, tempi e classifica rivisti | Codex coordina A–G secondo [PIANO](PIANO.md) |
| **T10-C · completato in app** | Estensione ai giochi e agli extra | Codex dopo B.1 |
| **T10-D · in app** | Tutorial, voce, musica e ritmo in partita | Codex, prove ripetitive a Helium |
| **T10-E · in app** | Classifica, pagelle, finale ed effetti mirati | Codex |
| **T11 · prossimo** | Prova generale, decisione sui canali da attivare e rilascio | Neon e Codex, prova fisica con Luca |

**Se manca tempo.** Salvaguardare T07 e T09 originali. Per il 31 dicembre distribuire una terza copia con i giochi che superano le prove. Risolvere prima casi bloccanti, voti, foto, leggibilità e comprensione. Rinviare nuovi modelli, tracce aggiuntive e varianti delle battute. Le voci mancanti non devono impedire di giocare con tutorial visivi.

## T10-A · Rendere affidabili i dati da cui dipende la regia

### A1 · Una riga aggiunta deve diventare giocabile

- [x] Riprodurre il fallimento di [controllo-personali.mjs](turni/prove-T10.0/controllo-personali.mjs). Portare age e frames nella stessa catena degli altri pacchetti, incluse cartella personale, convalida, date, alias, tre immagini nell’ordine corretto e ID stabili. Evitare due definizioni divergenti di «valido».
- [x] Provare con un ritratto e tre immagini distinte di prova. Dopo riavvio controllare il numero di voci, il caricamento effettivo in TV, le risposte e l’esito. Rimuovere la voce e ritrovare il totale iniziale. Ripetere anche con una foto mancante, doppione e riga non valida. Nessuna modifica alle sessioni in corso. *(Copia candidata portatile lasciata intatta fino a T11)*
- [x] Verificare anche la promessa più semplice di Luca. Una parola in sketch, un tema in roll, un evento in year. Documentare ciò che cambia davvero senza ricompilare.

### A2 · Separare catalogo, durata e contenuti residui

- [x] Mostrare esplicitamente in impostazioni i canali selezionati per la Serata. Conservare le scelte salvate. Rendere univoca la configurazione iniziale fra server e TV (7 storici predefiniti). Non attivare tutti i dodici in automatico. Se un canale manca, indicare il motivo in diagnostica/Regia.
- [x] Misurare il tempo di ogni passo a partire dagli eventi del server. Registrare durata prevista, effettiva, pausa, uscita anticipata e comandi di Regia. Distinguere il timer di gioco dalla discussione. Per ogni gioco conservare almeno una prova breve e una con persone che usano quasi tutto il tempo.
- [x] Sostituire il passaggio su tutti i canali disponibili con blocchi scelti per durata. Definire quante mani fare per ciascun gioco (`sketch: 1`, `roll: 1`, `frames: max 2`).
- [x] Generare l’estensione stimando la durata in base a numero di partecipanti, contenuti residui e ultime manche. Obiettivo iniziale 12–18 min prima delle pause volontarie. Niente ripetizioni silenziose.
- [x] Testare prima ora, +1, +4 e fino a +16 blocchi, con uscite, rientri, riavvio e finale a ogni confine. Verificare i veri ID contenuto sul server senza esporre soluzioni. Non contare come duplicato un nuovo passo della stessa domanda. Inserire un duplicato volontario in un test e verificare che sia rilevato. Escludere tutorial e riservare il finale.

**Esempio da cronometrare per 15 persone.** Il sorteggio resta scenografico. Le durate sotto sono budget di prova, da correggere, non misurazioni.

| Finestra | Scaletta proposta | Criterio |
|---|---|---|
| 0–5 | Piazza, ingresso, profili e comandi | Tutti pronti con un tocco |
| 5–15 | Alto o basso → Prezzo | Due giochi immediati e una stima da commentare |
| 15–27 | Hot Take → Gregge e Gemello | Scoprire il gruppo senza rivelare gli autori |
| 27–35 | Un extra tra Casse, slot e Bicchieri → Sfumature | Evento collettivo e gesto diverso |
| 35–48 | Rullino oppure Disegno, poi una prova rapida se c’è spazio | Una sola attività lunga. Variante senza foto e senza disegno se il telefono non collabora |
| 48–60 | Scelta se continuare, altrimenti finale, pagelle e podio | Preservare il tempo del finale. Se si prolunga, spostarlo in coda |

**Esempi di estensioni.** Una sequenza di Anno, Canzone e Sfumature per cambiare ritmo. Oppure Disegno, Età e una prova veloce. Fotogrammi entra solo con opere inedite sufficienti. Non sacrificare uno scambio riuscito per rispettare il minuto teorico.

### A3 · Verificare la logica sociale e la copertura

- [x] Rullino. Usare l’elenco dei vincitori calcolato dal server. Con zero voti nessuna vittoria, con parità mostrare tutti i primi. Galleria da 2, 5, 6 e 15 foto, ordine stabile e partenza da pagina uno. Verificare una sala silenziosa e una pausa a metà rotazione. Dare tempo per vedere tutte le pagine prima di chiudere il voto (`totalPages * 10s + 8s`). Separare le foto dalla galleria profili, controllare che non restino disponibili dopo la chiusura prevista (`404`).
- [x] Piazza. Confrontare gli ID visibili con gli ID effettivamente disponibili (`11 === 11` senza catalogo musicale, `12 === 12` con catalogo reale). Simulare separatamente i 12 giochi e i 2 intermezzi, compresi ascolto, titolo, canto, voto e audio mancante (`npm run simulate -- --players 18`). L’intermezzo cards non sostituisce song nel conteggio.
- [x] Helium. Completare le prove delle cinque espansioni con azione, ricevuta ed esito accoppiati su TV e telefono ([prove-T10-A/index.html](turni/prove-T10-A/index.html), `14/14` PASS). Aggiungere una breve ripresa per Rullino ([roll-rotation.mp4](turni/prove-T10-A/roll-rotation.mp4)) e Disegno ([sketch-draw.mp4](turni/prove-T10-A/sketch-draw.mp4)). Controllare ingressi tardivi e chi decide di non partecipare.

**Passaggio A → B/C.** Consegnare test mirati, conteggi prima/dopo, riepilogo delle durate e dati di esito disponibili. Se Neon prende A, lavora in server, games, tools e tests. Concordare prima le modifiche a shared. Codex gestisce clients e assets, inclusi i testi e la presentazione della galleria. Un solo autore sui file condivisi. In assenza di Neon, Codex può eseguire le tappe in ordine.

## T10-B · Primo giro completato, oggetto di revisione

La consegna e le prove restano nello [storico T10-B](turni/T10-B-esito.md). L’ordine del verdetto, il dettaglio sul telefono, la classifica e l'interfaccia del tutorial di quella versione sono superati dalle indicazioni seguenti.

<a id="t10-b1"></a>
## T10-B.1 · Revisione di Alto o basso prima di estendere lo stile

**Mandato di progetto.** Applicare la [Design Bible](BOTTO-DESIGN-BIBLE.md) al [giro T10-B](turni/T10-B-esito.md). Tenere come riferimento positivo le superfici della Piazza e della sala. Correggere i difetti annotati nel [registro di Luca](BOTTO-DESIGN-BIBLE.md#feedback). [Rapporto e limiti delle prove](turni/T10-B.1-esito.md) · [Due filmati e galleria](turni/prove-T10-B.1/index.html). Caselle riferite alla versione locale e ai controlli automatizzati. Prove fisiche da svolgere prima della festa.

### A · Catalogo, canali ed extra

- [x] Separare iscrizione al catalogo, disponibilità e visibilità. Spostare Bicchieri matti tra gli extra della Serata, mantenendo modulo, prove e vecchi salvataggi. Escluderlo dalla rotazione ordinaria, dai suggerimenti del dado e dai conteggi di titoli mancanti. Mantenere casse e slot. Niente bonus nuovi impliciti.
- [x] Verificare che un partecipante possa ancora giocare il contenuto come evento e che il recupero di una sessione precedente funzioni. Rieseguire misura di durata e copertura della scaletta. Registrare separatamente eventi e titoli. I risultati T10-A descrivono il catalogo precedente.
- [x] Comporre la Piazza secondo il §04. Con tutti i contenuti, undici giochi e il dado riempiono la griglia 4 × 3. Con dieci, valutare 5 × 2 e dado nel bordo inferiore. Provare anche meno titoli, assenza brani, requisiti di partecipazione, nessun titolo e doppio tocco. Non estrarre mai il dado stesso. Nessun cambiamento alla scaletta pilotata.

### B · Entrata, profilo e telefono

- [x] Scegliere il proprio colore, vederlo in sala e in classifica e ritrovarlo al rientro. Prevedere un valore iniziale per i profili già salvati. Verificare colori simili, selfie assente, nomi lunghi, omonimi e cambio di telefono. Nessun colore identificativo nei voti anonimi.
- [x] Ridisegnare ingresso, attesa, scelta, ricevuta ed esito come controller della Piazza. Tasti perlati, accenti azzurri e azioni secondarie discrete. Spiegare l'opinione anonima con esempio e gesto facoltativo, nasconderla se il gioco non è in programma.

### C · Estrazione e tutorial

- [x] Ruota con rallentamento e titolo finale, provare 4–4,5 s complessivi, inclusi i segnali sonori. Allineare scadenza del server, animazione e attesa sul telefono.
- [x] Un solo fondale, due esempi, manina sulla scelta e telefono reale in attesa. Preparare la voce B di Alto o basso, abbassare leggermente la musica e provare anche senza voce. Sincronizzare prima spiegazione, richiamo, pausa e ripresa. Esempio escluso dal mazzo e tempo di risposta integro.

### D · Domanda

- [x] Rendere protagonista la domanda esplicita, mantenere foto originali e unità leggibili. Semplificare leggermente il paesaggio. Confrontare fianco a fianco con la Piazza.
- [x] Provare acqua, velocità, anni e categoria sconosciuta. I pulsanti contestuali sono facoltativi. Se introdotti, verificare maggiore e minore nelle due direzioni, inclusi «Dopo» e «Prima», e allineare dimostrazione, telefono, esito e dati inviati.

### E · Verdetto

- [x] Prima il blocco e gli schieramenti pubblici, poi la soluzione, infine l'eventuale reazione. Concordare dati e istante comune di rivelazione con il motore. Fino a quel momento tenere soluzione, delta, nuovo rango e indicatori di vittoria fuori dai messaggi pubblici e personali. Verificare ritardo di rete, pausa, rientro a metà e accredito singolo.
- [x] Far leggere da lontano scelte e protagonista. Sul telefono solo titolo, punti reali e al massimo un dato sociale. Distinguere chi ha sbagliato da chi non ha risposto. Verificare casi ordinari, tutti, nessuno e successo isolato. Provare 4–5 s, 7–9 s e fino a 12 s di esito leggibile secondo il §08.

### F · Classifica di manche

- [x] Provare righe grandi con sei persone, due colonne con quindici. Rango, volto, nome colorato, totale e variazione. Verificare a parità multipla, con nomi lunghi, in finestra 4:3 e a movimento ridotto. La cerimonia finale completa resta in T10-E.

### G · Dimostrazione comparabile

- [x] Ripetere anguria e cavolfiore con sei profili inventati e un unico vincitore. Registrare una partita TV e telefono con audio e durate standard dalla Piazza alla classifica. Aggiungere una mano ordinaria per valutare la differenza di ritmo. Mostrare tempi osservati e possibili compromessi, anche per la voce.
- [x] Ripetere i controlli del §15 su 2, 6 e 15 persone, telefono 360 e 390 px, QR, rientro e rete. Rieseguire test e simulazioni dopo le modifiche al motore. Per le prove non fisiche dichiarare il limite. Confrontare T10-B e B.1 sugli stessi momenti del registro.
- [x] Consegnare in `turni/prove-T10-B.1/` con `turni/T10-B.1-esito.md`. Aprire T10-C quando le criticità risultano verificate e il campione è stato mostrato a Luca. Proseguire in autonomia sulle scelte ordinarie. Se una dipendenza è aperta, riportarla al responsabile e procedere sulle altre sezioni.

## T10-C · Una scena distintiva per ciascun gioco

| Gioco | Intervento principale | Controllo decisivo |
|---|---|---|
| Alto o basso | Schieramenti e unico vincitore in evidenza | Stato di chi non ha risposto, numeri in pausa |
| Prezzo | Stime più sorprendenti prima del prezzo, foto al centro | Pari merito, importi lunghi, foto verticale |
| Hot Take | Termometro del consenso e migliore previsione | Nessuna faccia associata a sì/no, tempo per discutere |
| Mente alveare | Gruppi di parole e incontro dei due gemelli | Gregge e Gemello distinguibili, correzioni e Mucca Rosa |
| Sfumature | Pedine con i volti, alone del bersaglio | Più tocchi sulla stessa casella e indizio privato |
| Bicchieri · extra | Movimento leggibile e tifosi sotto la scelta | Nessuna anticipazione, coerenza con movimento ridotto |
| Canzone | Palco del primo titolo valido e passaggio canto/voto | Silenzio delle altre tracce, passaggio se il vincitore rinuncia |
| Anno | Linea del tempo con due stime equidistanti | Far capire lo scarto in anni, senza copiare Prezzo |
| Rullino | Galleria da album e rivelazione degli autori | Voto anonimo, foto verticali, parità, passaggio e nessun voto |
| Disegno | Tela più grande sul telefono e gesto che si traccia sulla TV | Ruolo occultabile, tratto visibile al dito, riconnessione e ballottaggio |
| Età | Album con data dello scatto e scelta «Blocca / Aspetta» | Il telefono attuale usa pulsanti a fasce. Provare una ghiera solo se migliora precisione e velocità |
| Fotogrammi | Proiettore, tre fasi e riconoscimento progressivo | Quattro opere attuali. Ampliare con materiali forniti o autorizzati prima di riproporlo, evitare rivelazioni anticipate |

[Prezzo completato](turni/T10-C1-esito.md). [Rullino e Disegno completati](turni/T10-C2-esito.md). [C3 completato](turni/T10-C3-esito.md). [C4 completato](turni/T10-C4-esito.md). [C5 completato](turni/T10-C5-esito.md). Proseguire con T10-D, regia, audio e tutorial. Riutilizzare componenti, luce e materiali. Prima differenziare Rullino da Bicchieri, Disegno da Sfumature ed Età da Hot Take con un oggetto e un colore dedicati. Spendere su nuovi modelli solo dove aiutano il riconoscimento.

## T10-D · Regia, audio e tutorial

[Esito T10-D](turni/T10-D-esito.md) · Ritmo, audio, classifica, pagelle e podio aggiornati in app. Verificati Prezzo e Sfumature in partita simulata, richiamo silenzioso nei test. Restano da estendere le letture della voce B oltre Prezzo e Alto o basso e da collaudare la resa in sala.

- [ ] Verificare i tutorial nella partita reale oltre alla pagina «Come si gioca?». Prima volta 6–15 s secondo la complessità, richiamo breve silenzioso, nessun tempo sottratto alla risposta. Mostrare sul telefono vero che si è in dimostrazione. Esempi esclusi dai mazzi.
- [ ] Partire dal campione Prezzo. Una frase breve per gesto, una manina leggibile e un cambio d’espressione. Prima due provini, uno rapido e uno con ruoli, poi completare gli altri. Verificare silenzio, volume voce, pausa e ripresa sincronizzate.
- [ ] Voce B per spiegazioni e rari colpi di scena. Una battuta solo su un evento vero, nessuna sovrapposizione con conversazioni e quiz musicale. Conservare Pausa pranzo e abbassare la base di poco durante il parlato. Per le cinque espansioni ora con temi riutilizzati, partire da piccoli segnali originali e valutare temi dedicati dopo il montaggio. Nessuna musica protetta aggiunta.
- [ ] Estendere i tempi adattivi provati in B.1 alle situazioni pertinenti, misurando da quando il dato è leggibile. Rullino e Disegno hanno momenti sociali propri. Tenere Avanti e Altri 10 s disponibili solo dopo le scelte. Non richiedere un presentatore a tempo pieno.

## T10-E · Il finale che riguarda tutti

[T10-D](turni/T10-D-esito.md) copre pagelle e podio. [T10-E](turni/T10-E-esito.md) copre Casse e Slot, uscita e ripresa. Prove locali simulate. Prossimo passo T11.

- [x] Casse e slot. Mostrare chi sceglie, per chi fare il tifo e a chi arriva il bonus. Non coprire il gesto con la mascotte. Un intermezzo non introduce un portafoglio o nuove regole da studiare.
- [x] Pagelle una alla volta, frasi fondate su eventi reali. Con 15 persone evitare che il podio diventi un’attesa. Alternare riconoscimenti e premiazione, evitare sempre lo stesso protagonista.
- [x] Prova con quattro primi ex aequo e prova con un vincitore. Volti chiari, classifica stabile consultabile, nomi lunghi e ritorno alla Piazza senza perdita accidentale della serata. Provare anche un giocatore con foto mancante.
- [x] Controllo conclusivo di Home, profili, impostazioni, Regia e salvataggi. Cambiare solo ciò che ostacola il flusso.

## T11 · Decidere cosa portare alla festa

| Verifica | Criterio di uscita |
|---|---|
| Candidato separato | App, controlli dei contenuti, test e simulazioni verdi. Copia pulita con Node incluso, avvio da altra cartella senza rete esterna. Nessun dato di partita nel pacchetto. |
| Hardware vero | TV 4K da 3–4 m, PC della festa, volume dagli altoparlanti, iPhone e Android in Wi-Fi. Testare QR, tastiera, foto, gesto, schermo bloccato e rientro. |
| Sala | Almeno due persone nuove capiscono i giochi senza suggerimenti. Cronometrare giro breve, una Serata e un’estensione, annotando dove il gruppo commenta o si perde. |
| Recupero | Interruzione e ripristino senza doppi punti o foto esposte. Controllare finale, seconda partita e nuova sessione pulita. |
| Decisione | Ogni gioco è attivo, facoltativo o escluso con motivo. Un difetto isolato lascia fuori quel canale. Un problema di voto, punteggi o salvataggi condivisi richiede correzione o ripiego sulla copia già provata. |

**Ultima consegna** · Un indice con versione, canali selezionati, tempi osservati, istruzioni di avvio, percorso della riserva e difetti rimasti. Nessuna dichiarazione di cinque ore garantite sulla sola base del simulatore. Nelle prove condivise usare dati dimostrativi e nascondere QR reali, nomi privati e soluzioni.
