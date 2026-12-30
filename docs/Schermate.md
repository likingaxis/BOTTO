# BOTTO! · Schermate e navigazione · 0.4

> Per la direzione attuale prevale la [Design Bible](../BOTTO-DESIGN-BIBLE.md). Per gerarchia e gesti usare i §§04–06 e 11–12. Il [piano T10-B.1](../ROADMAP-T10.md#t10-b1) descrive il lavoro previsto.

**Sezione 1 storica.** Stato effettivo nella [revisione](../turni/T02-A-esito.md). Il resto definisce l’esperienza da completare nei turni indicati. [Prova di navigazione per PC](../riferimenti/prototipi/Menu-UI.html) · [Guida visiva](Stile.md) · [Passaggi di turno](../PIANO.md)

## 1. Percorso minimo per Antigravity

La Home sceglie **come** si gioca. La Piazza sceglie **a cosa** giocare. La sala d’attesa serve a entrare dai telefoni. Tenere questi compiti distinti anche se in T01 si dispone di una sola domanda.

| Schermo T01 | Cosa appare | Azione e destinazione |
| --- | --- | --- |
| H · Home sul PC | Serata, Un gioco solo, Riprendi se esiste una sessione sospesa. | Serata apre la sala. Un gioco solo apre la Piazza con il solo canale pronto. Riprendi apre il riepilogo in pausa. |
| C · Piazza | Il prezzo giusto con nome, icona temporanea e minimo due giocatori. | Conferma → sala. Indietro → Home. Nella demo di T01 la serata usa direttamente lo stesso modulo. |
| L · Sala TV | QR pubblico vero, indirizzo LAN leggibile, nome della modalità, presenti e minimo richiesto. | La regia abbinata avvia la partita quando il minimo è raggiunto. Un giocatore in più può sempre collegarsi. |
| P · Telefono | Nome e faccina provvisoria, Entra, conferma di ingresso, attesa. | All’apertura compare la stima in euro. Invia → ricevuta → esito personale. Mantieni il nome dopo una riconnessione. |
| G · TV in gioco | Istruzione, foto di prova, domanda, timer e conteggio. | Alla scadenza mostra prezzo e distanze, poi i punti. Nessuna soluzione nel client prima del reveal. |
| A · Regia privata | Abbinamento riservato, Avvia, Pausa e Riprendi. | Le azioni cambiano lo stato sul server. L’apertura del pannello mantiene intatta la risposta in bozza. |
| F · Fine | Classifica semplice e pari merito. | Singola → Rivincita o Piazza. Serata → Fine e Home. Se esiste una serata sospesa, rendere visibile Riprendi. |
| R · Recupero | Riconnessione, ripristino in pausa, errore con possibilità di riprovare. | Conservare gli accrediti e restaurare la fase. Non mostrare la Home sopra una risposta già inviata. |

**Cosa non ricade in T01.** Niente impostazioni complete, sei canali simulati, filtri 3D, selfie definitivo, audio o file eseguibile. Non lasciare comandi finti nella build. Il prototipo cliccabile separato mostra anche le destinazioni future e usa dati dimostrativi. Il [contratto](contratti.ts) copre gli stati di partita. Home, impostazioni e selezione prima dell’avvio sono viste locali, non nuove fasi del punteggio. Il responsabile di T01 documenta in app/shared e nel rapporto gli eventi mancanti per abbinamento, ingresso, avvio della sala, ripristino e sincronizzazione.

### Integrazione T01

L’avvio ha due passi. La scelta della modalità crea una sessione in `lobby` senza avviare il timer. «Avvia» in regia la fa passare a `draw` in Serata, oppure a `intro` per un gioco solo. L’azione `resumeSession` carica una partita salvata in pausa. L’azione `resume` fa ripartire il tempo. La presenza di una sessione salvata non obbliga a utilizzarla.

Completare nella copia di lavoro i messaggi necessari. Usare come punto di partenza `join` per profilo e identificativo di rientro, `pair` per l’associazione privata, `startRound` per l’avvio dalla lobby, `resync` per ottenere una nuova vista. Il server ricava il ruolo dalla connessione e verifica le azioni. Ritrasmettere il comando di avvio non deve creare due stanze. Il token di recupero non va nel QR o nelle schermate pubbliche. Il contratto iniziale è un punto di partenza. Non bloccare T01 se serve aggiungere questi tipi, descrivere le variazioni nel rapporto.

**Prova di navigazione.** Prima apertura senza salvataggio, secondo avvio con una sessione ripristinabile, stato con un solo partecipante, tasto indietro dalla selezione, prezzo digitato prima di aprire la regia, doppio tocco su Avvia. Riportare gli esiti accanto alle sette prove T01. Non serve realizzare in anticipo il menu completo.

## 2. Mappa completa della versione festa

```text
PC privato     controlli iniziali → abbinamento regia → apri TV
TV pubblica    Home ┬ Serata ───────────────→ Sala QR → Piazza con estrazione
                    ├ Un gioco solo → Piazza → Sala QR → Gioco scelto
                    ├ Riprendi → Riepilogo in pausa → Fase salvata
                    └ Impostazioni → Applica o Annulla → Schermata di origine

Serata         Intro → Quesiti → Classifica → [Intermezzo] → Pausa fra giochi
                 ↑                                       ├ Gioco successivo
                 └───────────────────────────────────────┘
                                                         └ Finale → Pagelle → Home
Singola        Intro → Quesiti → Risultato → Rivincita / Piazza / Riprendi serata
Telefono       QR → Profilo → Attesa → Risposta → Ricevuta → Esito → Attesa
Regia          Abbinamento → Comandi del momento → Ritorno al controller
```

**Tre superfici.** Il primo avvio su PC è privato prima della proiezione. Sulla TV non compaiono PIN, dati di associazione o dettagli amministrativi. Le azioni di configurazione sono ammesse solo dal PC autorizzato o dalla regia. La pagina TV aperta da un altro dispositivo è di sola lettura. Se si usa un unico monitor, abbinare prima di mostrare agli ospiti il QR della sala.

### H · Home e ripresa

- Due grandi riquadri illustrati, «Serata» e «Un gioco solo». Una frase spiega ognuno. Nessuna richiesta di configurazione per partire. Impostazioni e prova audio rimangono secondarie.
- Mostrare «Riprendi» solo se esiste una sessione valida. Riportare modalità, ultimo gioco, numero dei presenti salvati e ora. Verificare chi è tornato prima di riprendere. Un ripristino dopo arresto parte in pausa. Un salvataggio illeggibile non deve essere sovrascritto automaticamente.
- Iniziare una nuova serata mentre ne esiste una sospesa richiede una decisione esplicita. La partita singola usa invece uno spazio separato.

### C · Piazza e L · Sala

- **Piazza** con sette canali nella build, mostrati solo se utilizzabili e selezione ciano. Fare spazio ai canali veri quando sono meno di sei. Gli intermezzi restano fuori griglia. Un gioco con contenuti mancanti rimane fuori dal catalogo pubblico. La diagnostica privata spiega il motivo.
- In Serata il server seleziona il canale, anche quando si salta la presentazione. In modalità singola decide Luca dal PC o dalla regia. Il controller di un ospite non cambia gioco.
- **Sala** con QR a contrasto elevato su fondo fermo e indirizzo alternativo. Presenti in una griglia di 5 × 3 a quindici ospiti. All’ingresso dare un segno di saluto, poi fermarsi. Offrire «Mostra QR» durante la pausa per chi arriva tardi. Gli avatar scompaiono durante le domande.
- Se il minimo non è raggiunto, scrivere «Manca 1 persona» o «Mancano N persone». Se il numero cala dopo l’avvio applicare le regole del [modulo](Minigiochi.md), senza perdere la sessione.

### S · Impostazioni essenziali

Impostazioni del PC salvate in locale tra le serate, separate dal salvataggio partita. I valori iniziali sono proposte da collaudare. Nessuna opzione che non funziona deve apparire nella build della festa.

| Sezione | Controlli | Predefinito e vincoli |
| --- | --- | --- |
| Audio | Volume voce, musica, effetti e clip del quiz. Prova voce e ascolto breve della piazza. | 90%, 35%, 60%, 80%. Una prova alla volta. Interromperla uscendo. Durante il quiz sospendere l’OST. |
| Schermo | Qualità 3D, movimento ridotto, schermo intero. | Automatico, movimento normale. Profili Alto 4K, Medio 1440p ed Essenziale 1080p per il canvas. Testi nativi. Schermo intero come azione immediata del PC. |
| Serata | Battute del presentatore, intermezzo e aiuto al rientro. | Attivi nella versione completa. Disattivare le battute lascia attive regole e sottotitoli. L’intermezzo e il recupero riguardano solo Serata. |
| Rete e contenuti | Stato LAN, riapri QR, numero di contenuti pronti e problemi. | Solo per chi gestisce la partita. Rileggere i pacchetti solo fuori da una manche. Nessuna modifica automatica del firewall. |

**Intermezzo** · Off, Casse e [La slot delle bande](Intermezzi.md) sono già selezionabili. La slot è predefinita. Durante l’evento il telefono mostra «Gratta» e «Scopri», poi «Gira» solo a chi ha la leva. La TV mostra le tre bande, i rulli e il premio individuale.

**Applica** salva le opzioni e torna alla vista precedente. **Annulla** ripristina i valori di partenza, comprese le prove di volume. **Ripristina** propone i valori iniziali senza toccare punteggi o profili, poi richiede Applica. Cambi alle regole solo prima dell’avvio, cambi grafici alla prima pausa. Durante il gioco la regia ha una scorciatoia per silenziare solo le battute. Se la sintesi non è disponibile, lasciare istruzioni scritte e indicare lo stato nel pannello privato.

### P · Controller e A · Regia

| Situazione | Vista telefono | Vincolo |
| --- | --- | --- |
| Check-in | Nome, Usa un selfie, Scegli una faccina, Entra. | Foto facoltativa. L’opinione anonima si può lasciare durante l’attesa. |
| Attesa | Nome, stato e istruzione breve. | «Faccio pausa» e «Rientro» conservano il profilo. |
| Domanda | Solo il controllo utile al passo corrente. | Tastiera aperta senza coprire conferma. Nessuna vibrazione necessaria per capire il turno. |
| Invio | «Invio…», poi «Ricevuta. Guarda la TV». | Su errore offrire riprova con lo stesso ID. Nel gioco musicale mostrare i tentativi rimasti finché è permesso riprovare. |
| Esito | Punti guadagnati e propria posizione. | Nessun elenco nominativo per i voti anonimi. |
| Regia | Pannello a scomparsa o /admin, accessibile solo dopo associazione. | Durante una domanda mostra Pausa e Silenzia battute. Alla pausa permette anche ripetizione, Salta, +15 se c’è una riserva e Finale con conferma. Non mostrare soluzioni. |

### F · Fine, R · Guasti e uscite

- Dopo ogni minigioco mostrare la classifica concordata nella [guida](Stile.md). Una singola finisce qui. La serata continua automaticamente. Alla fine podio e pagelle con «Torna alla Home». Confermare la chiusura definitiva prima di cancellare foto e cache della voce.
- Rete persa sul telefono → «Ti sto ricollegando» e pulsante di riprova. Stato del server sempre prioritario. Telefono della regia disconnesso → proseguire automaticamente. TV irraggiungibile oltre 5 s → pausa del server. Audio o 3D indisponibili → continuare con sottotitoli o presentazione semplificata.
- Su PC supportare frecce, Invio, clic e Indietro/Esc. Esc chiude prima l’eventuale pannello e non termina mai una partita senza conferma. Evidenziare il focus anche con forma o spessore. A ritorno da un pannello ripristinare il controllo di origine.

## 3. Consegna per turni

| Turno | Responsabilità UI e verifica |
| --- | --- |
| T01 | Percorso minimo della sezione 1, con sole funzioni reali. |
| T02-A | [Revisione e schermate della bozza](../turni/T02-A-esito.md). |
| T02-B | Codex realizza il campione Prezzo, l’esito e il telefono. |
| T02-C | Codex estende Home, Piazza, sala, impostazioni, regia, tutorial e controlli persistenti. |
| T03 | Neon corregge il motore e integra tempi, flussi lunghi e ripristino. |
| T04 | Codex rifinisce gerarchia e movimento. Verifica selezione da tastiera, 15 presenti, nomi lunghi, 320 e 390 px con tastiera, TV a 4K dal divano. |
| T05–T07 | Integrare solo i canali pronti. Verificare contenuti mancanti, assenza di Internet, ripresa e percorsi in modalità singola. |

### Confronto della proposta per il PC

[Home](../riferimenti/prototipi/Home-UI.png) · [Impostazioni](../riferimenti/prototipi/Settings-UI.png) · [Prototipo cliccabile](../riferimenti/prototipi/Menu-UI.html)

La prova illustra soltanto Home, Riprendi, selezione, impostazioni, sala e introduzioni testuali. I comandi cambiano i valori temporanei del prototipo. Non agiscono su audio e hardware. Non è un client da distribuire e non registra dati di partita. Le funzioni di regia e controller sono specificate nelle sezioni precedenti.

## 4. Come usare le nuove reference

Sono riferimenti visivi di Luca. Riprendere principi di composizione con grafica originale. Nessun marchio, personaggio o schermata esterna deve essere necessario per eseguire BOTTO!.

| Reference | Principio | Applicazione |
| --- | --- | --- |
| [01 · Sala](../riferimenti/ui/01-sala.png) | Centro ampio e funzioni laterali | Lasciare liberi QR e volti. |
| [02 · Presenze](../riferimenti/ui/02-presenze.png) | Personaggi distinguibili anche da lontano | Reazione breve di ingresso. Durante il gioco rimangono fuori campo. |
| [03 · Canali](../riferimenti/ui/03-canali.png) | Griglia regolare e fascia inferiore | Riferimento principale della Piazza. Un canale attivo, nessuna casella vuota ornamentale. |
| [04 · Selezione](../riferimenti/ui/04-selezione.png) | Anteprima visibile della scelta | Catalogo di faccine originali, selezione con segno e bordo. |
| [05 · Icone](../riferimenti/ui/05-icone.png) | Simboli semplici e accenti per categoria | Sezioni delle impostazioni con icona e testo. |
| [06 · Riprendi](../riferimenti/ui/06-riprendi.png) | Gerarchia fra azione principale e scorciatoie | Ultima partita in evidenza solo se recuperabile. |
| [07 · Pannello](../riferimenti/ui/07-pannello.png) | Pannello sopra una superficie attenuata | Regia e impostazioni con contesto visibile. Evitare la densità di un social network. |
