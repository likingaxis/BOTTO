# BOTTO! · Guida visiva per Codex e Antigravity

> Per la direzione attuale prevale la [Design Bible](../BOTTO-DESIGN-BIBLE.md). Le tavole e le proporzioni storiche sono esempi da interpretare. Per lo stile partire dalla Piazza e dalla sala. Il [piano T10-B.1](../ROADMAP-T10.md#t10-b1) descrive il lavoro previsto.

**T02-A.** La [galleria attuale](../turni/prove-T02-A/index.html) documenta una bozza. Usare [T02-B](../turni/T02-B.md) per fissare il primo esempio giocabile. La Piazza attuale ha sette canali con Bicchieri matti, la slot è l’intermezzo di base e le Casse sono alternative. Le immagini storiche restano riferimenti.

**Campione aggiornato** · [Cartellino del prezzo](../riferimenti/prototipi/Prezzo.svg). Spalle e angoli più rotondi, bordo inferiore spesso e simbolo in rilievo. È lo stesso SVG nei due prototipi HTML. Le altre icone e le vecchie schermate statiche restano invariate. Per il modello 3D di T02 controllare la leggibilità alla dimensione della tessera.

**Revisione 0.3 · Sostituisce la precedente libertà di cambiare stile a ogni gioco.**

Luca vuole l’immediatezza delle console familiari di fine anni 2000, con qualche rifinitura moderna. Da tre metri di distanza si riconoscono il gioco, il gesto richiesto e chi ha vinto. L’effetto sorpresa arriva da un buon ingresso della camera e da una rivelazione leggibile. Durante la domanda si può discutere guardando un’immagine ferma.

## La piazza resta il punto di partenza

La [mappa UI](Schermate.md) usa le altre sette reference di Luca. La nuova [Home](../riferimenti/prototipi/Home-UI.png) precede la piazza. La griglia di Piazza 04 illustra la selezione dei giochi. Nella versione attuale la sesta tessera è Indovina la canzone quando disponibile. Le Tre carte sono diventate l’intermezzo Casse.

![Menu di riferimento di BOTTO!](../riferimenti/prototipi/Piazza-04.png)

Conservare la gerarchia di [Piazza 04](../riferimenti/prototipi/Piazza-04.html). Fondo perla, titolo in alto a sinistra, presenti in alto a destra, sei giochi centrali e presentatore in basso. Nella serata automatica sostituire il pulsante da demo con lo stato dell’estrazione. Per la partita singola far scegliere direttamente il canale. L’isola suggerisce aria, luce e profondità. Niente mappa da attraversare. Si può provare una linea di colline molto chiara all’orizzonte soltanto se non riduce il contrasto.

## L’unico set da rifinire per primo

![Negozio e supporto della fotografia](../riferimenti/prototipi/Espositore.png)

La composizione del bozzetto resta valida. Conservare il supporto 3D al centro, il televisore azzurro a sinistra e la domanda in basso. Semplificare gli scaffali, le superfici lucide e le luci rispetto al bozzetto. Le forme e le masse devono reggere anche senza riflessi. L’immagine della lampada è una simulazione grafica. In partita inserire una foto autentica su un piano frontale, con proporzioni intatte, lontana dai riflessi dello schermo. 

Il modello di riferimento di Codex comprende **una sola scena completa**. Per gli altri minigiochi Antigravity riusa il palco di base, luci e inquadrature, cambiando accento, supporto e azione della rivelazione. Rifinire un secondo set solo quando il numero di giochi e i contenuti bastano per la prima ora.

## Le sette immagini di Luca

I file originali sono in [riferimenti/luca](../riferimenti/luca/). Sono materiale di studio per gli agenti. Non includere la raccolta nella build. Modellare oggetti e interfacce originali di BOTTO!.

| Immagine | Osservazione | Uso concreto |
| --- | --- | --- |
| [01 · Identità](../riferimenti/luca/01-identita.png) | Bianco, ciano, simboli grandi e immediati, forme in plastica. | Una sagoma distinta per canale. Evitare di comporre il collage sullo schermo. |
| [02 · Paesaggio](../riferimenti/luca/02-paesaggio.png) | Cielo saturo, piani di profondità chiari e vegetazione semplice. | Luce diurna e fondale aperto. Nessun bagliore sopra un testo. |
| [03 · Reazioni](../riferimenti/luca/03-reazioni.png) | Una sagoma e un simbolo raccontano un umore. | Brevi reazioni sopra un concorrente in classifica. Mai quindici fumetti simultanei. |
| [04 · Isola](../riferimenti/luca/04-isola.png) | Edifici tozzi riconoscibili, proporzioni da diorama, orizzonte arioso. | Volumi secondari e scenografia lontana. Nessun obbligo di creare un’isola giocabile. |
| [05 · Interni](../riferimenti/luca/05-interni.png) | Colori caldi, forme semplici ripetute e visuale pulita. | Per il negozio, tre moduli di scaffale riutilizzati e un solo accento caldo sullo sfondo. |
| [06 · Giocatori](../riferimenti/luca/06-giocatori.png) | Teste grandi, colori individuali, pose di vittoria inequivocabili. | In classifica, un corpo per tutti con varianti di colore e volto. Il selfie è la scelta in evidenza. |
| [07 · Regia](../riferimenti/luca/07-regia.png) | Il soggetto e la ricompensa occupano il centro, i dati stanno ai bordi. | Per le casse avvicinare la camera una volta, poi fermarla prima che il giocatore scelga. |

## Regole riproducibili

Valori iniziali scelti per la prova. Dopo T02 fotografare i parametri effettivi nel rapporto del turno e aggiornare la scheda.

| Elemento | Scelta di partenza |
| --- | --- |
| Superfici | Perla `#F6FBFF`, inchiostro `#16314D`, ciano `#00B9D7`, ciano scuro `#006681` per testo. Accenti arancio `#FFAA42`, verde `#70C760`, corallo `#F36652`. Uno dominante per scena. |
| Geometrie | Bordi arrotondati leggibili, volumi pieni, pochi particolari. Plastica opaca o satinata, cromature limitate alle antenne e a dettagli piccoli. |
| Luce | Principale morbida in alto a sinistra, riempimento neutro, ombra di contatto. Lo sfondo ha meno contrasto del soggetto. Nessun effetto di sfocatura sulla foto, sul timer o sulla domanda. |
| Interfaccia | Carattere arrotondato leggibile con cifre stabili. Un solo stile di conferma. Una domanda in una fascia, niente etichette decorative, pannelli annidati o testo finto. Forme e parole distinguono le risposte anche senza colore. |
| Movimento | Ingresso della camera breve e continuo, pausa durante il gioco, una reazione alla rivelazione. Nessuna inquadratura che ondeggia mentre si digita. Gesto comico legato alla chiusa della battuta. |
| Telefono | Una frase, una decisione, una conferma. Dopo l’invio «Ricevuta. Guarda la TV». Vibrazione breve facoltativa per apertura o selezione se disponibile. Durante le pause solo stato, posizione, punti e rientro. |

### Dalla piazza al negozio

| Tempo indicativo | TV | Telefono |
| --- | --- | --- |
| 0–1,5 s | Il canale si solleva. Il bordo entra nell’inquadratura. | Compare il titolo. |
| 1,5–3 s | Il bordo diventa l’arco del negozio. Si leggono il fianco della mascotte e la profondità del banco. | Tastiera in anteprima, invio disabilitato. |
| 3–7 s | Il televisore indica un esempio. «Indovina quanto chiede il venditore.» | Un importo di esempio mostra come confermare. Nessun dato di prova inviato. |
| Apertura | Foto vera, camera ferma, timer e conteggio. | Input vuoto attivo, vibrazione se disponibile. |
| Stop | Cartellino, prezzo e stime vicine. Eventuale occhiata della mascotte. | Esito personale. |
| Domanda successiva | Cambia la foto sullo stesso supporto. | Nuovo input. |

Per un ritorno al gioco usare solo 2–3 s. Per un gioco con due azioni la prima spiegazione può durare 12–15 s. Le durate sono indipendenti dalla finestra di risposta.

## Personaggi e classifica

Il [televisore n. 1](../riferimenti/prototipi/Mascotte.png) mantiene le sei espressioni del [prototipo vettoriale](../riferimenti/prototipi/Televisore.svg). Si muove per indicare un elemento o sottolineare una battuta. Nessuna serie di sketch durante le domande. Il nome proprio è facoltativo e resta da scegliere.

Sul telefono mostrare il pulsante principale **Usa un selfie** e subito sotto **Scegli una faccina**. Entrambe le opzioni danno lo stesso spazio in classifica. La [prova dei selfie](../riferimenti/prototipi/Piazza-02.png) indica il contrasto comico tra faccia vera e corpo piccolo. Non riprendere da quella prova il pubblico fisso o la vecchia mascotte.

**Proposta da provare con 15 persone.** Dopo il gioco dedicare circa 7 secondi alla classifica. Sul lato sinistro i primi tre su piedistalli con quote contenute. A destra le altre dodici posizioni in due colonne da sei con nome, punti e guadagno. A parità, stesso rango numerico. Un solo spostamento in evidenza, poi almeno 3 secondi di lettura ferma. Sul telefono ognuno vede la propria posizione. Per un cambio di testa tra due domande basta un richiamo breve dopo il risultato, senza interrompere chi sta rispondendo.

## Consegna del campione da Codex ad Antigravity

1. Codex consegna il sorgente modificabile, l’asset pronto per il gioco, il materiale condiviso e una scena di confronto. Annotare inquadratura, luce, dimensione e punto di appoggio. Aggiungere una posa da davanti, una di tre quarti e la resa nel menu alla dimensione reale.
2. Antigravity produce **un solo oggetto secondario** usando quei materiali. Lo mostra nello stesso punto della scena, prima da fermo e poi durante l’ingresso. Controllare dimensione relativa, ombra, saturazione, nitidezza e leggibilità. Se si discosta, correggere il campione prima di moltiplicarlo.
3. Una volta accettato il confronto, realizzare la serie con lo stesso metodo. Documentare le variazioni. Segnare chiaramente “provvisorio”, “verificato da Codex” e “approvato da Luca” solo quando corrispondono a fatti distinti e avvenuti.
4. Per la UI consegnare screenshot TV 16:9 e telefono a 320 e 390 px con nome lungo, importo con virgola, tastiera e messaggio di rete. Una scena bella ma illeggibile dal divano torna in revisione.
