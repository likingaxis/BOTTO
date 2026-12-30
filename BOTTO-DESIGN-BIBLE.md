# BOTTO! · Design Bible

**Edizione 1 · dopo la visione di T10-B**  
[Stato](STATO.md) · [Piano e responsabilità](PIANO.md) · [Prossimo giro di prova](ROADMAP-T10.md#t10-b1) · [Registro dei feedback](#feedback)

Questa guida vale per chi progetta, scrive, anima, implementa o verifica BOTTO! anche senza accesso alla chat. Le decisioni descrivono il risultato da ottenere. Lo stato delle funzioni effettivamente disponibili si legge in STATO e nei rapporti di prova. Il video di T10-B è il punto di partenza della revisione.

**Come usarla.** Prima di disegnare una schermata, completa la frase «In questo momento chi gioca deve capire ___, guardare ___ e fare ___». Se la frase contiene due azioni contemporanee, separale o togline una. A fine turno applica le prove del §15 e registra le correzioni generalizzabili nel §16.

| Tipo di indicazione | Margine di decisione |
|---|---|
| Scelta di Luca | Mantenerla anche quando cambia il minigioco. Una richiesta più recente di Luca aggiorna il criterio. |
| Regola di lavoro | Applicarla in autonomia. Se una prova dimostra che serve una variante, documentare cosa cambia e perché. |
| Esempio, valore iniziale o opzione | Adattarlo all'azione. Testi, misure e immagini di esempio non sono contenuti obbligatori. |

In caso di conflitto con le vecchie schede, per stile, chiarezza e ritmo prevale questa edizione. Il server e i [contratti operativi](app/shared/contracts.ts) stabiliscono quali dati si possono mostrare e quando. Una proposta che richiede dati nuovi va assegnata anche a chi cura il motore.

## 01 · Identità e autonomia

Una festa con circa 15 persone, amici di gruppi diversi, qualcuno al primo party game e Luca che vuole giocare. Una TV a tre o quattro metri, telefoni diversi, conversazioni e musica. La serata deve poter finire dopo un primo blocco oppure proseguire con altri contenuti. Chi esce, fa una pausa o rientra deve ritrovare il proprio posto senza fermare tutti.

**La TV fa la domanda, il telefono raccoglie la scelta, la sala si gode il risultato.** Quando c'è un conflitto, proteggere nell'ordine correttezza e riservatezza, comprensione immediata, leggibilità, tempo per reagire, carattere visivo e infine decorazione.

Codex decide in autonomia composizione, misure, testi brevi, colori d'accento, ritmo entro le fasce concordate, riuso degli elementi e correzioni analoghe negli altri giochi. Eseguire il turno assegnato senza chiedere a Luca di scegliere ogni dettaglio. Coinvolgerlo per nuove meccaniche, modifiche sostanziali a punteggi, anonimato o ruolo dei giocatori, oppure una vera alternativa di direzione artistica. Presentare in quel caso il problema con due esempi giocabili e una raccomandazione, quando disponibili.

## 02 · Direzione artistica e riferimenti

**La Piazza e la sala d'attesa sono il riferimento per l'interfaccia.** Il gusto è quello delle console familiari di fine anni 2000. Conservare la griglia, il fondo luminoso, la familiarità dei comandi e il senso di spazio. Usare forme, personaggi, suoni e disegni originali. Le immagini di studio restano fuori dagli asset distribuiti.

![Piazza di T10-B. Conservare materiali e gerarchia, correggere la fila incompleta](riferimenti/guida-T10/Piazza.png)

| Riferimento | Cosa trasferire | Limite |
|---|---|---|
| [Canale Capodanno, inviato da Luca](riferimenti/guida-T10/Canale-Capodanno.png) | Bianco perla, azzurro leggero, rilievo, cursore, profilo, tasti tattili, piccole reazioni | Le palette e i campioni appartengono alla tavola. Evitare di riempire la partita con tutti i dettagli. |
| [A · Canale Acqua](riferimenti/moodboard-T10/A-Canale-Acqua.png) | Luce sulle superfici, spessore dei bordi, icone tonde e leggibili | Evitare riflessi invadenti e oggetti giganti. |
| [E · Piazza sul mare](riferimenti/moodboard-T10/E-Piazza-sul-mare.png) | Paesaggi, personaggi espressivi, proporzioni, atmosfera conviviale | Durante la domanda i soggetti di gioco hanno priorità. |
| [Menu originale](riferimenti/ui/03-canali.png) e [sala](riferimenti/ui/02-presenze.png) | Ritmo della griglia, spazi vuoti, pavimento, comandi ai margini | Astrarre il principio, senza ricopiare loghi o interfacce. |
| [Giochi 1](riferimenti/moodboard-T10/AE-01-TV.png) · [2](riferimenti/moodboard-T10/AE-02-TV.png) · [3](riferimenti/moodboard-T10/AE-03-TV.png) | Un luogo e un oggetto riconoscibili per titolo | Sono bozzetti. Verificare sempre regole, lunghezza delle scritte e numero dei partecipanti nel gioco reale. |

La [baia attuale](app/assets/icons/party/belvedere.webp) ha una qualità di generazione adeguata. Alla prossima revisione avvicinarla leggermente ai fondali Wii con masse più semplici, ombre morbide, meno dettagli ad alto contrasto dietro ai testi. Conservare il faro e il ponte ai lati. Prima provare una modifica di luce o inquadratura. Rigenerare solo se migliora la lettura o l'identità della scena. Per paesaggi e interni si possono consultare anche gli originali locali in `riferimenti/luca/`.

## 03 · Linguaggio visivo

- Usare i caratteri arrotondati offline già nel progetto. Fredoka per domande, titoli e cifre protagoniste, Nunito per nomi e istruzioni. Cifre di larghezza stabile per punteggio e tempo. Evitare lettere strette, ombre dure e maiuscole prolungate.
- Una base bianco perla, inchiostro blu profondo e bordi azzurri. Il colore del luogo può cambiare. Conservare forma, riflesso superiore e sottile ombra di contatto dei tasti. Un accento evidenzia l'azione o la selezione. Accompagnarlo con testo e forma.
- Mostrare la profondità nei bordi e negli oggetti. Un pulsante premuto si abbassa e perde ombra, uno selezionato ha contorno netto e indicatore, uno disattivato spiega il motivo se altrimenti sembra guasto. Focus visibile anche da tastiera.
- **Un solo piano di lettura.** Se la fotografia ha già una cornice, evitare di incorniciare anche la coppia e poi il fondale. Un telefono illustrato è ammesso nel tutorial per mostrare il gesto. Le scritte che cambiano devono restare componibili nell'interfaccia.

Misure di partenza, da provare sullo schermo intero. I valori TV sono riferiti alla superficie attiva a 1920 × 1080 e scalano in proporzione. Il criterio finale è la lettura dal divano.

| Elemento | Punto di partenza |
|---|---|
| Domanda TV | 60–76 px, al massimo due righe ben separate |
| Valore rivelato o posizione in classifica | 68–94 px quando lo spazio lo consente |
| Nomi, schieramenti e dato che spiega la vittoria | 36–48 px. Per fare spazio eliminare prima gli elementi secondari. |
| Telefono | Testo utile da 17–20 px, scelta principale da 23–28 px. Bersagli comodi da almeno 48 px, più alti per le due scelte principali. |

## 04 · TV, Piazza e priorità della domanda

Home per scegliere la modalità, Piazza per scegliere il gioco, sala per entrare. In sala mostrare subito QR, indirizzo di riserva, numero dei presenti, profili e stato di ingresso. Le impostazioni e la regia si raggiungono senza attraversare le risposte degli altri.

**Piazza.** Calcolare i canali dai giochi davvero avviabili. Solo dopo aver escluso gli eventi comporre la griglia. Il dado sceglie un titolo disponibile in modalità libera. Tenerlo distinto dall'estrazione scenica della Serata, dove fa fede la scaletta. Bloccare un doppio tocco durante l'avvio.

| Esempio di catalogo dopo lo spostamento di Bicchieri | Composizione proposta |
|---|---|
| 11 giochi disponibili | 4 colonne × 3 righe, undici giochi e il dado con etichetta «A caso» |
| 10, ad esempio senza canzoni | 5 × 2, dado separato nella fascia inferiore. Provare nomi lunghi prima di confermare cinque colonne. |
| 9 oppure 8 | 3 × 3 oppure 4 × 2, dado nella fascia inferiore |
| Altri numeri | Preferire righe complete con il dado incluso quando aiuta. Altrimenti centrare l'ultima fila. Con un solo gioco basta avviarlo. Con zero spiegare come attivarne uno. |

Le immagini nelle tessere anticipano cosa si fa. Nomi leggibili anche senza puntatore. Il cursore e un contorno tratteggiato azzurro indicano dove si sta per entrare. Eventuale orologio solo se resta spazio e non viene confuso con un conto alla rovescia.

**Durante il gioco** mettere al centro una domanda completa oppure un imperativo quando si disegna, canta o vota. Dare enfasi al soggetto e al confronto. Nome del gioco e timer sono orientamento. Il conteggio delle risposte va al margine. Una pausa fissa tutti i dati e il tempo. Il QR a scomparsa deve lasciare liberi domanda e valori.

| In T10-B | Correzione da applicare |
|---|---|
| «Contenuto d'acqua» piccolo in alto e «Il secondo valore è più alto o più basso?» in fondo | **«Il cavolfiore contiene più o meno acqua dell’anguria, a parità di peso?»** Una domanda, due fotografie, 91,5% contro «?». |
| «Velocità massima» | **«Chi è più veloce, l’orso grizzly o Usain Bolt?»** Se il telefono offre alto/basso, nominare esplicitamente il soggetto da valutare. |
| «Passo 2 · Previsione» | **«Quanti hanno votato sì?»** Precisare «in percentuale» se il controllo chiede una percentuale. |

Mantenere unità, periodo e popolazione quando cambiano il significato. Con foto verticali o miste mantenere il soggetto intero. Se manca un'immagine, verificare un confronto testuale leggibile o escludere l'elemento se la foto è il gioco stesso.

## 05 · Telefono e testi

**Un controller della stessa console.** Riprendere il bianco perla della sala, punti o trama appena visibili e azzurro. Profili compatti, Esci e Regia secondari. I due pulsanti principali hanno superficie chiara, simboli grandi e accenti verde acqua e corallo. Provare il pollice, la tastiera aperta e una sola mano. Il comando decisivo deve essere raggiungibile senza scorrere.

| Momento | Contenuto utile |
|---|---|
| Ingresso | Nome, selfie facoltativo o faccina, colore personale, «Entra». Le opzioni secondarie possono aprirsi dopo. |
| Attesa | Stato personale e invito a guardare la TV. Eventuale busta chiusa «Proponi un’opinione». |
| Tutorial | «Esempio sulla TV». Azioni di gioco inattive. |
| Risposta | Soggetto o consegna brevissima, gesto e tempo. Se la risposta è privata non mostrarla sulla TV. |
| Invio | Pressione immediata, poi conferma solo alla ricevuta. Distinguere «Invio…», «Risposta inviata» ed errore riprovabile. Rendere chiaro se si può cambiare idea. |
| Verdetto | Esito grande, punti effettivi della mano e al massimo un dato sociale. Nessun riepilogo della domanda già in TV. |
| Pausa o rientro | Spiegare se si può rispondere ora o dalla prossima mano. Conservare identità e punti. |

Esempio per la busta in sala, da mostrare solo quando pertinente al programma. **«Hai un'opinione impopolare?»** Seguono «Scrivila qui. Durante la serata scopriremo quanti sono d'accordo con te», l'esempio «Il pandoro è meglio del panettone» e il tasto «Invia in anonimo». Il nome Hot Take può rimanere nel catalogo.

**Pulsanti contestuali facoltativi.** Preferirli quando rendono più immediata la scelta. Impostare una coppia per metrica, con la stessa corrispondenza tra parola, freccia, valore inviato e verdetto. Una nuova scheda può sempre usare «Più alto / Più basso» se la domanda chiarisce quale valore si confronta. Evitare regole grammaticali fragili costruite sul nome del soggetto.

| Valore del secondo soggetto | Maggiore | Minore |
|---|---|---|
| Acqua in percentuale | Più acqua | Meno acqua |
| Velocità | Più veloce | Più lento |
| Copie vendute | Più copie | Meno copie |
| Anno di uscita | Dopo | Prima |

Per gli anni provare entrambi i versi. Per valori uguali, o indistinguibili dopo l'arrotondamento, correggere la precisione o scartare il quesito binario. Il server decide la soluzione.

## 06 · Identità dei giocatori

**Chi gioca sceglie il proprio colore.** Mostrare una piccola tavolozza con anteprima sul proprio nome e segno di spunta. Preselezionare un colore disponibile per chi vuole entrare al volo. Consentire il cambio in sala. Conservare la scelta nella sessione, anche dopo riconnessione. Se due persone preferiscono lo stesso colore, mantenerle distinguibili con nome e ritratto. Il colore identifica la persona e non determina esito o squadra.

Riutilizzare il colore nel nome in sala, nel bordo del selfie, nell'indicatore personale e in classifica. Per i colori chiari usare una variante scura leggibile per il testo. Conservare selfie locale e faccina di riserva, gestire immagine mancante e omonimi. Nelle prove usare profili inventati.

- In sala le figure possono salutare. In Piazza restano marginali rispetto ai giochi.
- Durante la risposta liberare il centro. Un ritratto è utile quando indica chi disegna, canta o dà l'indizio.
- Alla rivelazione, in classifica e nelle pagelle valorizzare gli amici. Nei voti anonimi evitare anche indizi indiretti come bordo personale, ordine d'ingresso, nome del file o singolo voto riconoscibile.

## 07 · Animazioni semplici e ripetibili

Usare un piccolo repertorio comune. Le durate sono valori di prova.

| Gesto | Risultato atteso |
|---|---|
| Tocco, 80–140 ms | Il bordo si abbassa al contatto. La conferma di rete è distinta. |
| Ingresso, 250–450 ms | Un movimento breve porta l'occhio sul soggetto. Il testo si ferma prima della lettura. |
| Rivelazione, 350–600 ms | Il «?» lascia posto al valore, che si assesta una volta. |
| Reazione, 500–900 ms | Una corona, un'espressione o il salto di una posizione, solo con un motivo concreto. |

Preferire un fondale preparato, oggetti realmente interattivi in 3D dove servono e una UI nitida sopra. Una foglia, una foto appesa o la mucca che sbatte le palpebre possono animarsi in attesa. Durante una scelta rapida lasciare ferma la scena. Niente movimenti di contorno mentre si segue un bicchiere o si studia un fotogramma.

Rispettare il movimento ridotto del dispositivo e del gioco. Le informazioni devono restare comprensibili a fotogramma fermo. In pausa fermare anche suoni e dimostrazione. Nuovi voti, rientri o apertura del QR non devono ripetere l'ingresso, il premio o la battuta.

## 08 · Regia e ritmo

**Estrazione.** Provare 4–4,5 secondi complessivi al posto dei 2,5 del campione. Riprendere i materiali della Home. Avvicinamento breve, icone che scorrono, rallentamento, piccola esitazione, assestamento e titolo. Il server determina l'esito e la durata. Evitare di anticipare il nome sul telefono.

**Sequenza di una mano.** Entrare, spiegare se serve, aprire insieme, bloccare, mostrare il gruppo quando consentito, rivelare, lasciare spazio alla sala, ripartire. Il conto alla rovescia di risposta inizia dopo l'esempio. L'annuncio della fase può arrivare su reti diverse, quindi i client ricavano l'istante dalle scadenze comuni.

| Verdetto | Finestra iniziale con risultato leggibile | Esempio |
|---|---|---|
| Ordinario | 4–5 s | Confronto senza eventi particolari |
| Interessante | 7–9 s | Gruppo diviso, previsioni identiche o stima molto vicina |
| Eccezionale | Fino a 12 s | Una sola risposta corretta in una sala numerosa, recupero decisivo |

Calcolare la durata da quando il dato è leggibile, misurando anche il tempo totale comprese suspense e transizioni. Un evento per mano, scelto in base ai dati. Una persona su due non è rara quanto una su quindici. Se nessuno risponde, chiarire cosa è successo e ripartire. Le fasi di discussione, disegno, galleria e canto hanno tempi propri. Tenere disponibili in regia «Avanti» e «Altri 10 s» dopo la chiusura delle scelte, senza intervento obbligatorio per ogni mano.

## 09 · Tutorial

Prima volta 6–15 secondi secondo la difficoltà. Alla ripetizione preferire un richiamo silenzioso, salvo necessità di accessibilità o richiesta dalla regia. La guida «Come si gioca?» deve poter ripetere la dimostrazione. Preparare esempi dedicati, esclusi dal mazzo giocabile.

**Prova modello, circa 9 s.** Un solo fondale a tutto schermo. La mascotte televisore indica l'esempio dal margine. Sul lato destro appare il telefono dimostrativo solo per spiegare il gesto. Il telefono vero resta in attesa. I tasti dimostrati corrispondono a quelli della partita.

| Tempo proposto | Azione visibile | Battuta di prova, voce B |
|---|---|---|
| 0–2 s | Il primo chiosco mostra 30 gelati | «Il primo chiosco ne ha venduti trenta.» |
| 2–5 s | Il secondo mostra un punto interrogativo | «Il secondo ne avrà venduti di più o di meno?» |
| 5–7 s | La manina tocca «Di più» | «Scegli sul telefono.» |
| 7–9 s | Il numero si gira, compare 42 | «Quarantadue! Di più!» |

Adattare le pause alla registrazione. Evitare promesse di cento punti fissi se la manche ne distribuisce una frazione. Se il telefono usa parole diverse, allineare manina, didascalia e voce. Una sola frase leggibile alla volta. Senza audio si deve ancora capire cosa fare. Per ruoli segreti mostrare come nascondere la parola senza far vedere quella reale alla sala.

## 10 · Audio, presentatore e battute

Voce B concordata per spiegazioni iniziali e rari colpi di scena. Prima produrre e ascoltare il tutorial completo di Alto o basso. Se la traccia manca, continuare con dimostrazione leggibile e registrare la mancanza nel rapporto. Non descrivere il provino come già inciso.

Conservare il carattere strumentale di «Pausa pranzo» dove funziona. Abbassare leggermente la base durante la voce e ripristinarla con dolcezza. Distinguere il suono della pressione da quello della risposta giusta. Finché si vedono solo gli schieramenti nessun suono anticipa il vincitore. In Canzone sospendere sottofondo, voce e segnali che coprono l'ascolto o il canto.

Umorismo tra amici, anche provocatorio, con frasi brevi che si capiscono al primo ascolto. Evitare di leggere numeri e testi già visibili. Usare eventi precedenti solo se documentati e divertenti. Esempio per una sola risposta esatta su quindici, «Quattordici contro uno. E aveva ragione quello da solo.» Se stanno già ridendo, lasciare il momento alla sala. Un evento idoneo può restare senza battuta. Nessuna sequenza obbligatoria di commenti.

## 11 · Verdetto e suspense

Per i confronti pubblici applicare quest'ordine.

1. **Chiudere le risposte.** Sul telefono confermare l'invio, senza far capire l'esito. Tenere bloccati input e ritentativi tardivi.
2. **Mostrare gli schieramenti.** Per circa 1–2 secondi lasciare il «?» e presentare le due scelte con conteggi e volti. Mantenere i gruppi visivamente neutrali. Mostrare separatamente chi non ha risposto. Le etichette delle scelte restano evidenti anche se la galleria è affollata.
3. **Rivelare simultaneamente.** Mostrare valore, gruppo corretto, esito personale e punti. Differenziare con un segno oltre al colore. Prima di questo istante evitare anticipazioni via punteggio, posizione, suono, corona, dati privati o testo accessibile. Coordinare il passaggio col server. Una transizione che nasconde solo il testo TV lascerebbe il telefono libero di svelare la risposta.
4. **Raccontare un fatto.** In caso di successo isolato dare spazio al selfie e a «Solo Luca ci ha preso!». Evitare tre etichette equivalenti. Se tutti sbagliano, dirlo. Con pari merito riconoscere tutti i vincitori effettivi. Per i gruppi affollati mantenere visibili i totali e un indicatore per i volti rimanenti.

**Sul telefono, a rivelazione avvenuta**

| Situazione | Titolo | Punti | Unico dato sociale possibile |
|---|---|---|---|
| Successo | Ci hai preso! | +100 punti | 1 su 6 ha indovinato |
| Errore | Peccato! | 0 punti | 3 su 6 hanno indovinato |
| Nessun invio | Tempo scaduto | 0 punti | Facoltativo |
| Spettatore | Giochi dalla prossima mano | Omettere | Omettere |

Usare i valori effettivi del server. Per il dato sociale contare corretti e aventi diritto della mano, evitando di includere spettatori o chi è arrivato dopo. Se il dato non è disponibile o espone un voto privato, ometterlo. Le stime possono usare come unico dettaglio lo scarto personale. Niente ripetizione di scelte, due valori, classifica imminente e lista di amici contemporaneamente.

## 12 · Classifica, pagelle e finale

La classifica è una scena. Deve rendere evidente «Dove sono? Chi mi ha superato? Chi guida?». Conservare la continuità con la Piazza anche sul palco.

- **Da due a sei.** Una colonna ampia, righe alte distribuite nello spazio. Numero di posizione grande, ritratto, nome colorato, totale e variazione temporanea. Evitare un piccolo blocco centrale circondato da scena vuota.
- **Con quindici.** Provare due colonne da otto e sette, prima la sinistra dall'alto in basso, poi la destra. Evidenziare sempre la posizione numerica. Aggiustare il passaggio di colonna in base alla leggibilità per i gruppi intermedi. Se serve, usare pagine ordinate e tenere accessibile la classifica completa.
- Usare il rango fornito dal server. In parità rispettare lo stesso numero, mantenere un ordine stabile e nessun sorpasso fittizio. Prima far salire i punti, poi spostare le righe. Movimento ridotto con variazione esplicita e disposizione finale immediata. Provare nomi lunghi, omonimi, avatar assenti e quattro primi.
- Classifica alla fine del minigioco. Durante la manche basta un richiamo breve se cambia davvero il primo. Nel finale valorizzare tutti con pagelle una per volta, podio e pochi effetti ben sincronizzati. Una frase personale deve derivare da quanto è successo. Il premio è la gloria.

## 13 · Applicazione ai singoli giochi

L'ambiente suggerisce il gesto. Riutilizzare materiali e comportamenti comuni, variando il modo di giocare e di svelare il risultato. Una nuova voce di catalogo deve poter usare lo stesso percorso attraverso dati, senza riscrivere una schermata. Conservare file, font e media necessari in locale. Leggere le [schede di gioco](docs/Minigiochi.md) e le [espansioni](docs/Espansioni.md) per i dettagli tecnici.

| Titolo | Al centro durante l'azione | Momento sociale e limite |
|---|---|---|
| Alto o basso | Due fotografie al belvedere, domanda esplicita sul secondo soggetto | Schieramenti prima della soluzione. Mai svelare il valore sul telefono in anticipo. |
| Il prezzo giusto | Foto autentica dell'annuncio sul banco e logo Cartellino | Mostrare stime sorprendenti prima del prezzo. Considerare pari merito e foto verticali. |
| Hot Take | Un'opinione leggibile al tavolo del diner. Prima voto, poi previsione. | Termometro del gruppo e previsione migliore. Nessun volto collegato a sì o no. |
| Mente alveare | Domanda nel prato e obiettivo chiaro tra «la più comune» e «in coppia» | Formare gruppi di parole dopo la chiusura. Gestire gemelli, correzioni e Mucca Rosa. |
| Sfumature | Griglia, indizio e indicazione di chi parla. Bersaglio solo al suggeritore. | Svelare segnalini e bersaglio, risolvere le sovrapposizioni senza coprire i colori. |
| Indovina la canzone | Ascolto e titolo da scrivere | Vince il primo titolo corretto. Eventuale canto e voto del pubblico. Se mancano brani, escludere il titolo dal dado. |
| Indovina l'anno | Evento e calendario | Su una linea del tempo mostrare prima le stime, poi l'anno. Stessa distanza, stesso rilievo. |
| Sfida Rullino | Tema e galleria di foto volontarie. Distinguere invio e voto. | Numeri stabili, autori nascosti fino all'esito. Niente vincitore senza voti. Foto personali separate dai selfie. |
| Un tratto di troppo | Carta e matita, disegno leggibile, mano attiva | Una linea a testa. Discussione, voto ed eventuale ballottaggio. Parola e ruolo privati. |
| Indovina l'età | Foto e data pertinente, scelta tra bloccare e aspettare | Chiarire l'effetto dell'indizio sui punti prima di usarlo. |
| Fotogrammi | Fotogramma grande, progresso dei tre indizi e tentativo disponibile | Nessun titolo nel file o nell'interfaccia prima della soluzione. Lasciare la scena libera. |

## 14 · Eventi speciali e dado

**Bicchieri matti diventa un extra in Serata.** Mantenerlo nel progetto e nei test. Toglierlo dal normale giro dei titoli e dal dado libero. Provare l'evento tra classifica e ripartenza. Dai tempo di vedere dove si trova la coppa, rendi gli scambi tracciabili, chiedi una scelta e mostra i tifosi solo dopo il blocco. Una collocazione separata in «Extra» è possibile. Destinatari, frequenza ed eventuale bonus di recupero sono decisioni di bilanciamento ancora da provare.

Casse e [slot delle bande](docs/Intermezzi.md) restano eventi semplici. Il gratta e vinci è il gesto che scopre la banda nella versione attuale. Evitare di inventare una valuta, un negozio o una nuova fase di puntata. Dare tempo al gruppo di consigliare chi deve scegliere. In assenza di scelta, usare il comportamento di scadenza previsto dal motore.

Il dado «A caso» è un comando della Piazza. Non consuma una voce nel mazzo, non assegna punti e non diventa un altro evento. Se cambia la disponibilità tra il disegno del menu e l'avvio, ricontrollarla e offrire una via di ritorno alla Piazza.

## 15 · Prove di accettazione e consegna

| Prova | Come eseguirla | Quando rivedere il lavoro |
|---|---|---|
| Tre secondi | Mostrare una scena nuova senza spiegazioni. Chiedere quale sia la domanda e dove si agisca. | La persona deve interpretare un titolo tecnico o chiedere che cosa confrontare. |
| Divano | TV intera a 3–4 m. Leggere domanda, schieramenti, nome e posizione con sei e quindici presenti. | Bisogna alzarsi, avvicinarsi o affidarsi solo al colore. |
| Pollice | Telefono da 360 e 390 px, poi 320 px come caso limite. Aprire tastiera, premere, attendere, ritornare dopo una disconnessione. | Il gesto è fuori schermo, una doppia pressione duplica l'azione o si perde la conferma. |
| Coerenza | Affiancare Piazza, ingresso, gioco e verdetto nello stesso formato. | Sembrano app diverse o cambia il significato di un colore tra una fase e l'altra. |
| Festa | Riprodurre una mano normale e una rara, con audio e senza. | Il gioco interrompe la reazione, ripete una battuta o svela prematuramente la risposta. |
| Sottrazione | Togliere una scritta o un bordo alla volta e rileggere la scena. | Si può togliere ancora qualcosa senza perdere istruzioni o stato. |
| Varietà | Coprire il titolo di due giochi vicini in scaletta. | Con lo stesso gesto e la stessa composizione restano indistinguibili. |

**Pacchetto minimo per una revisione visiva.** Scegliere le prove rilevanti e annotare quelle mancanti. Per un giro modello servono tutte.

1. Prima e dopo della stessa domanda, TV 16:9 e finestra 4:3, telefono stretto e normale. Mostrare anche attesa e verdetto. Controllare nomi lunghi, foto assente, colori simili, 2/6/15 partecipanti quando ammessi, pari merito e zero risposte.
2. Filmato di una partita vera su server isolato con TV e telefono sincronizzati, audio locale, durate standard e profili inventati. Provare QR, pausa, ripresa, ingresso tardivo e movimento ridotto. Verificare che ogni ruolo riceva solo i dati consentiti.
3. Per modifiche al codice, eseguire le prove mirate e `npm run check:all` da `app/`. Controllare il catalogo con e senza audio personale. Le prove automatizzate verificano comportamento e ingombri. Solo un test con persone può confermare comprensione e leggibilità dal divano.
4. Scrivere il [rapporto di consegna](turni/Modello.md), indicare quali decisioni sono state autonome e collegare le prove. Nessun dato di amici, credenziale o selfie reale nelle prove condivise. Conservare T07 e T09 fino al turno di distribuzione.

<a id="feedback"></a>
## 16 · Registro dei feedback di Luca

### Dopo il secondo giro di Alto o basso

Luca distingueva poco l’esempio dalla partita, cercava la domanda sotto le foto e avvertiva un vuoto musicale in classifica. Usare «Come si gioca» come titolo principale della spiegazione, collocare la domanda nella fascia di lettura sotto il soggetto e mantenere una base musicale in classifica. Verificare anche la spiegazione dedicata del Prezzo e il passaggio da Canzone a classifica senza sovrapporre musica al quiz. [Campione aggiornato](turni/prove-T10-B.1/raccordo/BOTTO-Alto-o-basso.mp4).

[Video locale T10-B](turni/prove-T10-B/partita/BOTTO-Alto-o-basso.mp4) · [Confronti locali](turni/prove-T10-B/index.html). Le prove complete sono nella cartella condivisa. Gli esempi qui sotto conservano la critica anche quando la cartella delle prove è esclusa dal repository.

| Punto del video | Problema osservato | Regola da riutilizzare e controprova |
|---|---|---|
| 00:00 | Griglia sbilanciata | Ricalcolare il menu sugli avvii possibili. Provare senza il catalogo delle canzoni e con più giochi disattivati. |
| 00:03 | Nomi poco riconoscibili e telefono estraneo alla sala | Usare identità scelta dal giocatore e materiali della Piazza. Controllare lo stesso profilo fino al podio. |
| 00:03 | «Hot Take» non spiega il compito | Descrivere il gesto in italiano comune e aggiungere un esempio. Ripetere il controllo per Gregge, Gemello e gli altri nomi di fantasia. |
| Estrazione | Troppo rapida per creare attesa | Separare scorrimento, rallentamento e titolo. Cronometrare il momento leggibile. |
| [Tutorial](riferimenti/guida-T10/Tutorial.png) | Troppi riquadri e voce assente | Riutilizzare la scena vera. Mostrare la manina dove si tocca. Provare sia voce B sia muto. |
| [00:13 · domanda](riferimenti/guida-T10/Domanda.png) | La metrica è piccola e la domanda generica | Prima il quesito concreto. Verificare se si capisce il secondo soggetto senza aver seguito il tutorial. |
| [00:24 · TV](riferimenti/guida-T10/Verdetto-TV.png) | Scelte e vincitore troppo piccoli | Dare loro il centro quando finisce la domanda. Rivedere i testi anche in premi, voto e schieramenti affollati. |
| [00:24 · telefono](riferimenti/guida-T10/Verdetto-telefono.png) | Il verdetto ripete troppe informazioni | Solo titolo, punti e un eventuale dato di gruppo. Provare anche errore e tempo scaduto. |
| 00:31 | Classifica minuscola | Ridistribuire lo spazio e provare ranghi grandi con sei persone, poi due colonne con quindici. |

**Come aggiornare il documento.** Per ogni nuova critica registrare momento, schermata, difficoltà concreta, principio modificato, altri giochi esposti, esito e prova. Aggiornare anche il paragrafo operativo corrispondente. Controllare almeno un altro titolo che condivide il problema. Se è fuori dal turno, segnalarlo nel piano con il controllo da rifare. Quando la critica è un'eccezione locale, spiegarne il motivo prima di generalizzarla.

Esempio di trasferimento. Se in Rullino il pubblico fatica ad associare il voto alla foto, verificare prima che i numeri restino stabili fra TV e telefono. Poi controllare l’ordine dei candidati nel ballottaggio di Disegno. Una correzione che mostra i nomi degli autori risolverebbe la lettura sacrificando l’anonimato e va scartata.

### 30 dicembre · Coerenza tra i giochi e cursore

Luca ha trovato il primo Prezzo estraneo allo stile di Alto o basso e il puntatore sgranato. Verificare insieme TV e telefono con le stesse fasi affiancate. Riutilizzare estrazione, testata, tutorial, pulsanti e schermata dei punti. Conservare il gesto distintivo e il fondale del gioco. In Piazza verificare che la punta della mano SVG coincida con il clic, in partita che sparisca a riposo. Controllare anche la scheda di Rullino prima di estendere il lavoro. Per la revisione bastano pochi screenshot. [Esempi](turni/prove-T10-C1/index.html).
