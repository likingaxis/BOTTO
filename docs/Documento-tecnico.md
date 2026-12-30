# BOTTO! · Documento tecnico e direzione artistica

> Per la direzione attuale prevale la [Design Bible](../BOTTO-DESIGN-BIBLE.md). Per i dati effettivi resta valido il contratto operativo del progetto. Il [piano T10-B.1](../ROADMAP-T10.md#t10-b1) descrive il lavoro previsto.

**Revisione 0.4 · 28 dicembre 2026 · Festa del 31 dicembre 2026**  
Per Luca, per chi cura l’integrazione e per gli agenti incaricati dei singoli moduli. Il documento descrive il gioco da costruire. La [revisione T02-A](../turni/T02-A-esito.md) distingue le funzioni provate dalle specifiche ancora da realizzare.

**Come orientarsi.** Le sezioni 1 e 2 fissano l’esperienza attesa. La sezione 3 propone le tecnologie. Le sezioni 4 e 5 spiegano chi controlla la partita. La sezione 6 stabilisce cosa provare prima di estendere il lavoro. Per assegnare un incarico usare le [schede operative](Incarichi.md), i [contratti TypeScript](contratti.ts) e le [regole dei sette giochi](Minigiochi.md).

La [mappa delle schermate](Schermate.md) completa i flussi PC, TV, telefono e regia. I [tipi iniziali](contratti.ts) restano alla versione 0.2. La [copia operativa](../app/shared/contracts.ts) prevale per i tipi effettivi.

## 1. Decisioni e prima scena da validare

| Stato | Decisione |
| --- | --- |
| Confermato da Luca | PC Windows con Ryzen 7 7700 e RTX 3060 Ti, uscita su TV 4K. Circa 15 giocatori. Telefoni via QR sul Wi-Fi locale. Luca partecipa alla partita. |
| Confermato da Luca | Griglia chiara in stile console, icone, espositore e televisore n. 1 **in vero 3D**, movimento della camera dalla piazza al gioco. Tutti i minigiochi condividono la stessa estetica da console, semplice e luminosa. Cambiano gli oggetti e il gesto di rivelazione. |
| Confermato da Luca | Prima presentazione di 6–8 s oppure 12–15 s secondo la complessità. Ritorni più rapidi. Regole intuitive. Partita individuale, classifica recuperabile e premi ironici. |
| Confermato da Luca | Presentatore calmo, quasi istituzionale. Battute brevi e sporadiche. Una colonna sonora per gioco e musica per i sorpassi da produrre dopo averne provato il ritmo. |
| Obiettivo della festa | Prima ora completa, uscita e rientro senza bloccare gli altri. Estensioni facoltative da 15 minuti fino a cinque ore, vincolate ai contenuti disponibili. |
| Proposta tecnica | Un server locale, telefoni web, un solo renderer 3D sul PC, testi nitidi sovrapposti. La prima verifica copre un giro completo di *Il prezzo giusto*. |
| Aperto al collaudo | Qualità massima sostenibile a 4K, voce italiana offline, regole di punteggio e tempi delle risposte. Torneo e squadre restano nel catalogo futuro. Economia semplificata a eventi automatici. |

### Il prezzo giusto visto dal divano

![Fotogramma di riferimento del negozio con il televisore azzurro e una lampada a forma di papera](../riferimenti/prototipi/Espositore.png)

*Bozzetto di riferimento realizzato con ImageGen integrato in una fase precedente. Vale come composizione. La [guida visiva](Stile.md) aggiorna materiali e densità di dettaglio. La lampada è un esempio inventato. Il fotogramma illustra composizione, materiali e gerarchia. Per la prova si costruisce una scena tridimensionale con camera mobile.*

Il riquadro del prezzo viene avanti. Il bordo si trasforma nell’arco del negozio. Si vedono prima gli scaffali, poi il piedistallo e infine la foto incorniciata dell’annuncio. La mascotte fa un passo di lato, indica il prezzo nascosto e guarda in camera. Quando si legge «Quanto chiede il venditore?», la camera si ferma. Se disponibile e abilitata, una vibrazione breve segnala l’apertura. Il flusso resta comprensibile senza vibrazione. Una stima confermata fa salire il contatore, senza svelare né importo né concorrente. Dopo lo stop si scoprono prezzo e distanze. Se cambia la testa della classifica, prima si vede il sorpasso e poi, forse, arriva la battuta.

**Prova di profondità.** Congelare l’ingresso a metà strada. Deve essere visibile il fianco del televisore, il piedistallo deve coprire parte dello sfondo e i riflessi devono cambiare al variare della camera. Il cartello dell’oggetto deve restare leggibile. Una semplice immagine ingrandita non supera questa prova.

**Decisione di Luca.** Negozio, mascotte e supporto sono modelli 3D. Per tutti gli oggetti si usa la vera fotografia di un annuncio su quel supporto. La foto di esempio nella figura è sintetica e va sostituita nel gioco. L’espositore si adatta a foto sia orizzontali sia verticali. Nessun modello 3D ricostruito dell’oggetto in vendita.

## 2. Regia visiva e movimento

**Identità comune.** Usare la [Piazza 04](../riferimenti/prototipi/Piazza-04.png) per le proporzioni e la leggibilità. Usare il [personaggio 1](../riferimenti/prototipi/Mascotte.png) per forma e materiali. La [prova SVG](../riferimenti/prototipi/Televisore.svg) resta un riferimento per le espressioni e una risorsa di emergenza.

- **Piazza.** Sette canali in due righe 4+3 nella build da valutare, fondo bianco perla, selezione ciano, caratteri arrotondati scuri. Ogni icona è un piccolo oggetto con bordi smussati, ombre di contatto e materiali distinti. Al passaggio dell’estrazione si muove il canale attivo, gli altri restano calmi. Il catalogo comprende sette giochi e due intermezzi alternativi. Mostrare solo i giochi in scaletta con contenuti pronti. Presentare l’intermezzo scelto fuori griglia. Il pulsante di estrazione del prototipo passa alla regia.
- **Set coordinati.** Una luce comune, proporzioni da giocattolo, icone fisiche e una sola grammatica di movimento. Per le differenze consentite vedere le [schede gioco](Minigiochi.md).
- **TV.** Comporre a 16:9 su griglia logica 1920 × 1080 e verificare a 3840 × 2160. Lasciare un margine interno del 5% per le informazioni. Partire da 48 px logici per la domanda e 32 per le informazioni secondarie. Provare nomi lunghi, accenti e sottotitoli dal divano. Evitare sovrapposizioni fra battuta e istruzione.
- **Telefono.** Una domanda, un’azione dominante, pulsanti da almeno 48 px CSS. Invio bloccato durante la conferma, ricevuta visibile anche senza audio, pulsante di riprova dopo errore. Verificare a 320 px di larghezza con tastiera aperta. Etichette e forme affiancano il colore.
- **Mascotte.** Corpo in plastica turchese satinata, schermo scuro convesso, antenne cromate, mani bianche. Preparare nodi separati per scocca, schermo, mani, piedi e antenne. Faccia su superficie emissiva con texture a pixel, sei stati `smile / wink / flat / joy / think / wow`. Il gesto segue la frase. A domanda aperta rimane a lato. Nessun movimento continuo che suggerisca la risposta.
- **Avatar.** Per ora compaiono solo in classifica, sul podio e in brevi intermezzi facoltativi. Evitare una folla fissa nella scena. Selfie ritagliato in evidenza oppure faccina scelta dal catalogo, su corpo stilizzato. Una reazione breve quando il proprietario recupera una posizione.
- **Accessibilità.** In modalità movimento ridotto sostituire i viaggi della camera con una breve dissolvenza. Durante la lettura tenere fermi testo, risposta e timer. Le informazioni importanti compaiono anche senza suono.

### Tempi proposti per la prova

La presentazione si misura dalla fine dell’estrazione all’abilitazione delle risposte. Il tempo per rispondere è separato. Gli intervalli concordati sono linee guida, il dettaglio sotto è una prima taratura.

| Momento | Durata | Cosa vede il gruppo |
| --- | --- | --- |
| Estrazione | 2–3 s | Illuminazione dei canali in sequenza, rallentamento e arresto sul gioco deciso dal server. |
| Prima volta semplice | 6–8 s | Ingresso e presentazione avvengono insieme. A 2 s si vede l’oggetto, a 4 s la regola e un esempio, alla fine si abilita l’input. |
| Prima volta complessa | 12–15 s | Esempio dei ruoli o delle due azioni. Prima di *Mente alveare* mostrare anche la differenza tra maggioranza e coppia. |
| Ritorno nella stessa sessione | 2–3 s | Ingresso corto. Chi è appena arrivato trova l’istruzione sul telefono. La regia può ripetere l’esempio. |
| Domanda successiva | 0,5–1,2 s | Cambia il contenuto, si resta sul set. L’esempio non riparte. |
| Rivelazione | 2–4 s | Prima il dato corretto, poi i risultati personali. Dopo 0,9–1,5 s di respiro può entrare una battuta se c’è spazio. |
| Classifica | 4–7 s | Si leggono i punti guadagnati, quindi si muovono i nomi. Solo un cambio di testa importante merita la sospensione musicale. |

### Qualità sulla TV 4K

L’uscita 4K è la destinazione. La risoluzione della scena è un parametro regolabile indipendentemente da testi e timer. **Obiettivo di prova** di 60 fotogrammi al secondo se lo schermo è impostato a 60 Hz. Il 95% dei fotogrammi deve stare entro 16,7 ms come budget indicativo. Nessuna promessa di 4K nativo a 60 fps prima delle misure.

1. Partire da 3840 × 2160 per la scena con materiali, luce e ombre curate. Usare un unico canvas, una regia della camera e un solo ciclo di rendering. Dimensionare il buffer una volta dai pixel effettivi ed evitare di moltiplicare due volte per la densità dello schermo.
2. Sulla macchina della festa registrare tempi per 60 s per scena, ingressi e classifica con 15 avatar. Ripetere dopo 20 cambi di scena. Verificare scatti, risorse non liberate, nitidezza dei testi e sincronismo. Nessun limite arbitrario di pochi kilobyte.
3. Se necessario, ridurre riflessi dinamici e ombre secondarie, poi provare la sola scena a 2560 × 1440 e 1920 × 1080. Mantenere il testo alla risoluzione della TV. Preferire cambi di profilo tra due manche. In caso di perdita del contesto 3D, usare la rappresentazione semplificata con lo stato corrente.

## 3. Tecnologie proposte

| Ambito | Scelta per la prima versione | Motivazione e limite |
| --- | --- | --- |
| Progetto | Un repository TypeScript, npm con file di blocco condiviso, Vite per compilare le pagine | Un unico linguaggio tra server, TV e controller. Solo l’integratore cambia dipendenze condivise. Il server di sviluppo non serve durante la festa. |
| PC | Node.js 24, un processo HTTP locale, Socket.IO 4, SQLite con [node:sqlite](https://nodejs.org/api/sqlite.html) | Un processo gestisce una sola stanza, permette ripristino e non richiede un database esterno. Sul PC attuale sono stati rilevati Node 24.18.0 e npm 11.16.0 ed è riuscita una query SQLite in memoria. Ripetere la verifica sul fisso. |
| TV | Three.js con [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) su WebGL 2, HTML/CSS per testo e comandi | Il mondo ha profondità e luce reali, il testo resta nitido. Rilevare WebGL 2 prima della partita e provare il ripiego. |
| Asset | Scene e modelli originali in Blender o geometrie create in codice, esportazione GLB con [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | Conservare i sorgenti modificabili. L’agente può iniziare da volumi semplici senza dipendere da un’installazione di Blender. |
| Telefono e admin | TypeScript, HTML e CSS, moduli di input condivisi, schemi Zod per messaggi e contenuti | Si riusano conferma, tastiera, slider, griglia e gestione disconnessioni. Niente 3D necessario sui telefoni. |
| Audio | Web Audio sulla TV, file locali, sintetizzatore dei nomi facoltativo in un processo distinto | Bilanciare voce, musica ed effetti separatamente. La sintesi non entra mai nel calcolo della partita. |
| Test | Vitest per regole e contratto, client Socket.IO simulati e Playwright per i flussi visivi, prova su telefoni reali | Simulare tempi e cadute in modo ripetibile, poi verificare rete e browser della festa. |

**Perché questo impianto.** Il gruppo deve aprire un link dai telefoni, mentre il carico grafico ricade su un solo PC. Con Three.js il PC può muovere la camera in uno spazio reale mantenendo la stessa distribuzione web. Un’app nativa in Unity o Godot richiederebbe anche la distribuzione separata del client TV. L’opzione nativa torna in discussione se la prima scena misurata sul fisso non raggiunge la qualità richiesta neppure dopo aver ottimizzato la parte 3D. Per le emergenze resta disponibile una vista HTML di base con i dati indispensabili. Il launcher va provato senza terminale, installazioni o download sul PC della festa. Un eseguibile con cartella di risorse accanto è sufficiente. Una seconda apertura riporta alla sessione attiva.

## 4. Una partita, tre schermi

Il PC di Luca ospita la sessione. I telefoni aprono una pagina dal QR e non scaricano i modelli 3D. Si installano e si provano dipendenze, voci, font e contenuti **prima** della festa. Durante la serata nessun servizio esterno è nel percorso necessario per giocare.

```text
PC Windows
  server di partita ─── archivio SQLite locale
       │                pacchetti di domande e risposte privati
       │                generatore di nomi facoltativo, in coda separata
       │
       ├── /tv      vista pubblica, scena, classifica, voce e musica
       ├── /        input e ricevute del singolo giocatore
       └── /admin   regia privata abbinata al telefono di Luca
```

**Avvio previsto.** Doppio clic su `BOTTO.exe` nella cartella della distribuzione Windows. Il launcher avvia il server compilato con runtime e asset locali, apre il browser sul PC, controlla contenuti e porta, mostra gli indirizzi locali e offre la scelta della modalità. Sulla TV premere «Avvia e prova audio» per abilitare il suono. La [riproduzione automatica](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) può essere bloccata dal browser. Il QR pubblico contiene soltanto l’indirizzo LAN e il riferimento alla stanza. Mostrare anche un indirizzo leggibile. Assicurarsi che la rete della festa permetta ai telefoni di raggiungere il PC. Se manca Internet, deve funzionare ugualmente.

| Vista | Cosa vede e cosa può fare | Se si interrompe |
| --- | --- | --- |
| TV | Regola, esempio, timer, conteggio, risultato previsto dalla fase. Nessuna soluzione nel pacchetto della domanda. | Ricarica lo stato attuale. Se la TV manca per oltre 5 s, sospendere una volta l’orologio e offrire Riprendi sul PC o in regia. |
| Giocatore | Nome, selfie facoltativo, stato della sua risposta, comando autorizzato per quel turno. Dopo l’invio «Ricevuta. Guarda la TV». | Rientra con identità e punti invariati. In caso di perdita del browser, la regia può riassociare il profilo senza duplicarlo. |
| Regia | Pannello sul controller e pagina dedicata. Pausa, riprendi, ripeti esempio, silenzia battute, salta, +15 minuti, finale con conferma. | La sequenza automatica continua. La regia non vede risposte giuste in anticipo. |

**Abbinamento.** Mostrare il codice temporaneo sulla console privata del PC, mai nell’immagine proiettata. Abilitare la regia per quella sessione. Il server verifica il ruolo a ogni comando. Condividere il telefono fra gioco e regia non deve azzerare il campo che Luca sta compilando. Accesso previsto su rete locale fidata, senza esposizione Internet. HTTP sulla LAN non cifra i dati.

**Selfie.** Offrire «Scatta», «Scegli foto» e «Salta». Su indirizzo LAN HTTP non basare il check-in su [getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). Usare il selettore file, con [capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture) come suggerimento facoltativo. Ritaglio ovale sul telefono, invio HTTP separato, limite proposto di 1 MB, verifica del formato e ricodifica in miniatura 512 × 512 senza metadati. Se fallisce, iniziali su fondo colorato. Evitare gli originali, cancellare miniature e voci dei nomi alla chiusura definitiva. Distinguere chiusura e pausa per consentire il ripristino.

## 5. Chi decide cosa succede

**Solo il server** stabilisce estrazione, ruoli, apertura e chiusura, risposte valide, premi e classifica. I moduli di gioco calcolano l’esito secondo le proprie regole. La TV mette in scena il risultato già deciso. Saltare un’animazione ha lo stesso esito che guardarla fino in fondo.

```text
lobby → draw → intro → open → locked → reveal → standings → break
                         ↑                 │                  │
                         └─ altro quesito ─┘                  ├─ draw
                                                              └─ finale → awards → end
```

- **draw** legge la prossima voce della scaletta. L’animazione simula il caso. Le casse hanno un vero mescolamento salvato prima della scelta.
- **intro** mostra una regola, un esempio la prima volta e i controlli in anteprima. Concedere una prova senza punti al primo gioco. Avviare il tempo di risposta solo in **open**.
- **open** può avere più passi con scadenze separate. Un passaggio intermedio come voto → previsione congela il voto ma non pubblica il risultato. **locked** chiude gli input e consente l’eventuale fusione di sinonimi a tempo.
- **reveal** pubblica soltanto l’esito previsto. Se ci sono altri quesiti, ripartire da open. Dopo l’ultimo, **standings** mostra il totale e gli eventuali sorpassi. Il server rende definitiva ogni assegnazione una volta sola. L’ordine degli avatar in una parità è puramente grafico.
- **break** non richiede un clic. Se è stato prenotato un blocco aggiuntivo, inserirlo prima del finale. Altrimenti seguire la scaletta. **finale** avvia tre stime con lo stesso ciclo di gioco, poi pagelle e podio.
- **Pausa** conserva fase e millisecondi residui. Alla ripresa, nuova scadenza e stessa domanda. **Salta** prima della chiusura annulla il quesito senza punti. Dopo il calcolo salta solo la presentazione. **Finale** entra alla prossima pausa utile.

### Comunicazione e recupero

Ogni connessione riceve una vista completa filtrata per ruolo al collegamento, alla ripresa e su richiesta. Il server mantiene una revisione crescente e identifica ogni nuova apertura di input con un nuovo `stepId`. L’orologio in UI deriva da `serverNowMs` e `closesAtMs`, compensando lo scarto con il server. Il telefono visualizza il conto alla rovescia localmente. Vale il momento di arrivo al server, con eventuali tolleranze uguali per tutti. Nessun premio per la velocità nei giochi ordinari. Per *Indovina la canzone* vince il primo titolo corretto ricevuto dal server.

[Socket.IO documenta la consegna di base](https://socket.io/docs/v4/delivery-guarantees/) e i [limiti del ripristino automatico](https://socket.io/docs/v4/connection-state-recovery/). Il protocollo di BOTTO! prevede una ricevuta, un identificativo ripetibile e una copia dello stato per recuperare un messaggio perso.

1. Un invio contiene `commandId`, `sessionId`, `roundId`, `stepId`, `kind` e `payload`. Il giocatore si ricava dalla sessione abbinata, mai dal nome o da un ID scelto nel modulo.
2. A parità di sessione, giocatore e comando già elaborato restituire la ricevuta registrata. Per comandi nuovi validare tipo, ruolo, turno, scadenza e limiti. Una sola risposta confermata per giocatore e passo, salvo i tentativi sul titolo previsti dalla scheda musicale. In quel caso si numerano gli invii distinti. Alla perdita della ricevuta ritentare con lo stesso ID, poi chiedere lo stato. Un telefono non deve mostrare “ricevuta” prima della conferma.
3. Registrare risposta e ricevuta nella stessa transazione. Per l’esito, salvare fase, punteggi e movimenti in un’unica transazione, con chiave univoca per sessione, quesito, giocatore e motivo. Pubblicare dopo il salvataggio. Un riavvio riprende in pausa dall’ultimo stato coerente, senza un secondo premio.
4. Su riconnessione ignorare revisioni vecchie. Ricostruire la vista, anche se il client non ha visto l’introduzione. Non riprodurre gag o effetti già scaduti. La perdita della grafica 3D porta alla vista semplificata sullo stesso stato.

**Partecipazione flessibile.** Congelare gli aventi diritto all’apertura. Chi arriva o rientra da una pausa gioca dal prossimo quesito. Chi si ricollega durante un quesito a cui era già ammesso può rispondere fino alla scadenza. Conservare le risposte già accettate. Le assenze non votano. Dopo due quesiti senza risposta passare a spettatore chi aveva un input atteso. Chi ha solo il compito di guardare non è assente. Se non rimane nessuno, tornare in attesa con la classifica salva.

**Dati riservati.** Soluzioni, premi delle casse, risultato dei rulli e fonti rivelatrici restano nel processo server. Anche i nomi dei file pubblici devono essere neutri. Togliere l’autore dagli Hot Take appena accettati, senza accoppiarlo a testo, timestamp pubblico o log. Niente rivelazione automatica dell’autore. Si può scartare un contenuto dalla regia. Le statistiche usano i soli voti validi.

### Serata, partita singola ed eventi

**Decisioni di Luca.** In quindici persone non serve una schermata di gestione del denaro. Gli eventi partono da soli, chiedono al massimo una scelta evidente e si concludono anche se qualcuno si allontana. Si mantiene la classifica a punti. Aste, puntate, acquisti e portafoglio spendibile restano fuori dalla versione della festa. Il registro dei movimenti consente estensioni future.

| Aspetto | Serata | Partita singola |
| --- | --- | --- |
| Avvio dal PC o dalla regia | Scaletta predefinita con estrazione scenica. | Scelta diretta di un gioco pronto, anche con pochi presenti. Indicare il minimo richiesto. |
| Partita | Più giochi, punti cumulativi, eventi e finale. | Identico modulo e stesse regole. Una manche, risultato e «Rivincita» o «Torna alla piazza». Nessuna estrazione o finale obbligatorio. |
| Salvataggio | La sessione conserva classifica e stato anche in pausa. | Creare un ID distinto. Su rivincita conservare i profili e azzerare soltanto la manche singola. |
| Regia | Pausa, prosegui, +15, salta, finale. | Pausa, prosegui, salta, termina. Non proporre estensioni della serata. |

La modalità singola usa lo stesso QR e gli stessi controller per il gruppo. Qui “singola” significa un minigioco alla volta. Se Luca passa dalla serata alla modalità singola, congelare la serata **tra due manche**, conservare il riferimento alla sessione e riassociare i telefoni con una nuova vista. Quando riprende, ripristinare la sessione salvata. Escludere gli ID dei comandi precedenti. Nessun punto della rivincita si trasferisce. Se il cambio in corsa non è pronto, consentire intanto due avvii distinti con riepilogo prima di uscire.

### Prime regole da collaudare

- **Quando aggiornare.** Il server accredita ogni esito. Dopo ogni minigioco mostra la classifica completa con i guadagni della manche. Per un sorpasso al primo posto tra due quesiti è ammesso un richiamo di 1–2 s durante il risultato, al massimo una volta per manche. Evitarlo se la classifica sta già per comparire. Nessun cambio di testa se la vetta è condivisa.
- **Rientro.** Proposta iniziale di +5 punti una sola volta nell’intera serata, al primo risultato con frazione almeno 0,8 dopo un arrivo tardivo o un’assenza di una manche intera. Il bonus scade al termine della prima manche ordinaria a cui si torna a partecipare. Vale anche per una risposta corretta alle canzoni senza cantare. Non si applica a finale, intermezzi, prova o partita singola. Nessun vantaggio dopo una semplice riconnessione. Verificare che un cambio dispositivo non lo riattivi e mostrare la ragione del +5.
- **Casse · alternativa.** Se selezionate, una sola comparsa a metà della prima ora, dopo la classifica, per l’ultimo giocatore attivo. Riprende le Tre carte del prototipo mantenendo l’ID interno `cards`. Il server mostra tre casse, una si apre con un tocco entro 15 s. Gli altri suggeriscono a voce. Nessuna puntata. Con meno di tre attivi saltare l’intermezzo. Non aggiungere un secondo gioco o una seconda estrazione dei premi.
- **[La slot delle bande](Intermezzi.md) · predefinita.** Intermezzo scelto per la Serata. Nella scaletta estesa proposta intorno al minuto 27, dopo la classifica di Prezzo, tutti gli idonei grattano il biglietto. L’ultimo aziona i rulli. La banda vincente riceve +5 a testa per una coppia o +10 per un tris. Registrare tutti i beneficiari in una transazione unica. Al massimo un intermezzo nella prima ora.
- **Statistiche.** Conservare solo fatti utili già derivabili da risposte e classifica, come stime esatte, serie di errori, rimonta più lunga e cambi al vertice. Un richiamo al passato ha senso soltanto se verificabile. Nessun obbligo di commentare. Un titolo di fine serata può premiare una rimonta anche senza vittoria.

**Configurazione.** Due voci all’avvio, «Serata» e «Un gioco solo», oltre a «Riprendi» se c’è un salvataggio. Preparare un file di scaletta predefinito e controllato prima di entrare in sala. Se manca un contenuto indicare cosa è stato escluso. Editor visuale completo, statistiche consultabili a piacere, intermezzi rari ed Easter egg si valutano dopo la prima ora riuscita.

## 6. Piano per la festa e criteri di accettazione

**Priorità scelta da Luca.** Rifinire un solo gioco campione, poi ottenere varietà con moduli funzionanti nello stesso stile. Proteggere un’ora giocabile prima di rifinire ulteriori ambienti. Con una o due giornate disponibili questo è un ordine di taglio, non una garanzia di durata dello sviluppo.

| Passaggio | Consegna che sblocca il lavoro successivo |
| --- | --- |
| 1 · Scena campione | Tre telefoni entrano dal QR. La camera entra nel negozio. Si risponde a un annuncio, si vede il prezzo, si accredita il punteggio. Un telefono si riconnette. Luca giudica la scena in movimento sulla TV. |
| 2 · T02-C | Spiegazioni, navigazione e controlli continui con 15 profili. |
| 3 · T03–T04 | Correggere A1–A6, cronometrare una scaletta a blocchi e collaudare la resa dei sette giochi. |
| 4 · T05–T07 | Riserve, pacchetto Windows, sonoro, prova a casa e versione di riserva. |

### Esempio di scaletta estesa da cronometrare

Questa è una proposta storica per l’ora lunga. Il giro breve da quattro quesiti per gioco ha dato 14 min 16 s in simulazione a finestre intere senza canto. La scaletta a blocchi e il comando di estensione restano da realizzare. Seguire A4 del [rapporto](../turni/T02-A-esito.md).

5 min di ingresso e prova, 8 di Alto o basso, 14 di Prezzo, 1 per La slot delle bande e la transizione, 13 di Canzoni, 10 di secondo giro misto, 9 di finale e pagelle. **Totale 60 min**, inclusi commenti e cambi di scena. Per dimensionare la raccolta, simulare 20 confronti da 24 s, 21 annunci da 40 s e 14 clip con una media di 56 s comprese le esibizioni. Per il secondo giro prevedere altri 10 confronti e 9 annunci, più tre stime finali e riserve. Sono medie di programmazione comprensive di commenti e cambi di scena, da correggere dopo la prima prova. Verificare i pacchetti e le riserve prima di programmare più giri. Se nessuno canta, inserire una manche di riserva. Senza brani sostituire i 13 minuti con due blocchi brevi di contenuti inediti. Non dilatare le animazioni per recuperare minuti.

La scaletta estesa resta facoltativa. Il massimo di cinque ore richiede fino a 16 estensioni pronte e una prova di durata. Nascondere «+15» quando mancano blocchi inediti. Lasciare intatto il finale.

### Prova generale prima di dichiarare pronta una versione

- PC e TV della festa, dispositivo di uscita audio giusto, Internet disconnesso, QR provato da iOS e Android. Poi 15 connessioni contemporanee. La simulazione non sostituisce la prova del Wi-Fi.
- Due persone nuove riescono a entrare e rispondere senza spiegazioni di Luca. Chi arriva a metà partita capisce dal telefono cosa fare.
- Timer immobile in pausa, risposta accettata una sola volta, due telefoni bloccati, ritorno dopo chiusura del browser, assenza della regia, perdita della TV e riavvio del server dopo un accredito. Nessuno perde punti già confermati.
- Verificare che voto anonimo, bersaglio colore e soluzioni rimangano privati anche leggendo i pacchetti e gli asset pubblici. Animazioni saltate, sintetizzatore spento e clip assente non alterano la classifica.
- Provare almeno una volta «+15», finale anticipato, parità e pagelle. Registrare durata reale, problemi e versione funzionante da conservare sul PC. Il report deve distinguere prove reali, simulate e mancanti.

**Ordine dei riferimenti.** La revisione 0.4 e il [piano dei turni](../PIANO.md) prevalgono su GDD, interfacce e bozze precedenti. Il [menu HTML](../riferimenti/prototipi/Piazza-04.html) è una prova di interazione. Il codice operativo è in app/.
