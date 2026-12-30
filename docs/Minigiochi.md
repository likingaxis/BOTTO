# BOTTO! · Schede per chi sviluppa i minigiochi

> Per la direzione attuale prevale la [Design Bible](../BOTTO-DESIGN-BIBLE.md). Per le regole comuni, la varietà e la nuova collocazione di Bicchieri vedere i §§11–14. Il [piano T10-B.1](../ROADMAP-T10.md#t10-b1) descrive il lavoro previsto.

Leggere il [documento tecnico](Documento-tecnico.md), le [regole di integrazione](Incarichi.md) e il [contratto operativo](../app/shared/contracts.ts). Ogni scheda è assegnabile a un agente distinto. La [guida visiva](Stile.md) vale per tutti. Solo il negozio ha un set completo nella prima iterazione. Gli altri partono dalla base comune. La modalità «Un gioco solo» usa gli stessi moduli senza economia, eventi esterni o assegnazioni nella serata. Minimi iniziali proposti di due persone per prezzo, confronto e canzoni, tre per colori e quattro per Hot Take e Mente alveare. La slot delle bande e le Casse sono intermezzi alternativi della Serata. I valori numerici sono proposte da provare. Le fonti devono essere verificate prima di entrare nel pacchetto della festa. Gli esempi sintetici servono solo ai test.

## Punti e contenuti comuni

Un **quesito** è una domanda con un esito. Una **manche** è una serie di quesiti di un gioco. Il server fissa il numero di quesiti prima di iniziare. Per una manche ordinaria da N quesiti, ogni risposta produce una frazione da 0 a 1. Dopo ciascun quesito accreditare la differenza tra il nuovo totale arrotondato e quello precedente, calcolato come `round(100 × somma delle frazioni / N)`. Sei risposte perfette valgono 100, senza errori di arrotondamento cumulati. Chi entra tardi conserva lo stesso denominatore. Le risposte mancate valgono zero, senza debiti. Se un quesito viene annullato sostituirlo con una riserva o saltare la sua quota per tutti. Un’eventuale interruzione conserva i punti già assegnati. I bonus di intermezzo e di rientro si calcolano separatamente. Finale da tre stime con tetto di 100 punti come prova iniziale. In parità ammettere più vincitori.

Ogni scheda contenuto ha ID stabile, versione, lingua, stato di revisione, autore della verifica, domanda pubblica, asset locali e riferimento alla fonte. Dati di soluzione, alias, URL rivelatori, data della verifica e criteri di attribuzione restano privati. Vietato includere un pacchetto di soluzioni nel bundle pubblico. La selezione esclude i contenuti già usati e conserva una riserva per il finale. Se le riserve non bastano l’admin vede il problema prima di estendere la partita.

## P1 · Il prezzo giusto · `price`

**Il primo gioco da realizzare per intero.** Un negozio luminoso, un espositore fisico, la fotografia vera sul supporto. Gli scaffali scorrono su piani diversi durante l’ingresso. La mascotte guarda l’annuncio e si sposta per non coprire la foto. Allo stop il cartellino scende e mostra il prezzo richiesto.

- Usare esclusivamente foto originali dell’annuncio da materiale utilizzabile. Mantenere proporzioni e dettagli dell’oggetto. Nessuna ricostruzione dell’articolo. Scartare foto che lasciano visibili prezzo o dati personali. Fonte e prezzo richiesto congelati alla stessa data, una valuta per manche. Iniziare dagli euro.
- TV «Quanto chiede il venditore?». Telefono con importo, valuta, correzione e conferma. Accettare virgola o punto, convertire una volta in centesimi interi e validare il limite. Durata di prova 18 s. Importi negativi, annunci gratuiti e prezzi simbolici da trattativa esclusi.
- Con stima S e prezzo P positivo, frazione `max(0, 1 − abs(S−P)/P)`. Per P = 50 €, 40 e 60 valgono entrambi 0,8. Prezzo esatto 1. Esporre soluzioni solo in reveal.
- **Test** con foto verticale e orizzontale, 0,01 €, 39,90 €, due stime equidistanti, stessa conferma ripetuta e file mancante. Se la foto manca cambiare annuncio prima del timer. La battuta sulla lampada richiede il tag corretto.

## P2 · Alto o basso · `higher`

Sul palco bianco della piazza, due indicatori azzurro e arancio con frecce in rilievo. I due indicatori partono pari, il secondo scatta solo al reveal. Prima presentazione 6 s, esempio senza punti all’apertura della festa.

- TV «Quale termine è più cercato?». Telefono «Il secondo è più cercato» o «Il secondo è meno cercato». Finestra iniziale 8 s. Esatto 1, errore 0. Mai premiare il telefono più veloce.
- Confrontare due valori con stessa fonte, stessa metrica, periodo e territorio. Se sono indici relativi, ricavarli dallo stesso confronto e presentarli come indici. Eliminare pareggi e risultati ambigui.
- **Test** con termini lunghi, secondo valore pari a zero, unanimità sbagliata, un solo vincitore e perdita di rete subito dopo la conferma.

## P3 · Indovina la canzone · `song`

**Decisione di Luca.** Vince il primo che scrive il titolo corretto. Se canta, il pubblico vota come ha cantato. Nessun arbitro fisso. Sul palco comune compare un microfono da karaoke. Il bordo si accende a tempo solo all’ingresso. Quando parte la clip, tutta la musica di sottofondo tace. Il televisore indossa le cuffie. Una canzone occupa un quesito, anche se include il canto.

| Passo | Cosa avviene | Proposta di tempo |
| --- | --- | --- |
| Preparazione | Il solo PC carica e decodifica l’audio locale. Il telefono mostra già il campo «Titolo», bloccato. Se il file manca passare a una riserva. | Prima della domanda |
| Ascolto | La TV conferma l’avvio effettivo. Il server apre gli invii e ordina i tentativi ricevuti. «Invia» ed Enter equivalenti. Prima risposta corretta blocca tutti. | Fino a 20 s |
| Esito del titolo | Fermare la clip con una lieve sfumatura. Mostrare titolo, artista e vincitore. Se nessuno indovina, svelare il titolo e andare avanti. | 3 s |
| Invito | Solo il vincitore riceve «Canto» o «Passo». Se tace o si scollega si conservano i punti base. | 5 s |
| Esibizione | Il concorrente canta in sala. La TV mostra il tempo, il cantante può finire in anticipo. Nessuna registrazione o trascrizione richiesta. | Fino a 12 s |
| Voto | Tutti gli altri attivi rispondono in privato a «Ha cantato bene?» con sì/no. Il cantante non vota. Fino alla chiusura si vede solo il totale di voti ricevuti. | 7 s |
| Rivelazione | Esito aggregato, eventuale bonus e aggiornamento della classifica. Saltare il voto se non c’è stata esibizione. | 3 s |

**Concorrenza.** La vittoria dipende dall’arrivo al server del primo **invio corretto**, senza confrontare gli orologi dei telefoni. Assegnare un ordine progressivo prima di operazioni asincrone. Il primo esito valido riserva il vincitore una sola volta e chiude il passo. Le risposte sbagliate non bloccano gli altri. Proposta iniziale di 3 tentativi ciascuno, 1 s tra tentativi distinti. Un errore accettato usa un tentativo e genera una ricevuta con tentativi rimasti. Ritrasmettere lo stesso comando non ne consuma un altro. Le risposte di titolo sono l’eccezione alla regola di un solo invio per passo. Se l’audio non parte, annullare il quesito senza addebiti e cambiare clip. Il telefono riceve soltanto il campo e l’esito.

**Testo.** Confrontare con una lista privata di titoli e varianti dopo rimozione di differenze tra maiuscole, accenti, apostrofi, punteggiatura e spazi ripetuti. Vietare titolo vuoto e corrispondenze parziali. In prima versione niente correzione approssimativa per decidere una gara di velocità. Concordare prima le varianti di sigle e versioni in lingue diverse. L’artista non è obbligatorio. Togliere metadati rivelatori e usare ID neutri per le clip di riproduzione.

**Proposta di punteggio.** Frazione base 0,8 al vincitore. Bonus 0,2 se i sì superano i no con almeno due voti validi. Se esiste un solo spettatore basta il suo voto. Parità, astensione totale, rinuncia o interruzione mantengono lo 0,8. Registrare subito il diritto alla base, poi consolidare il risultato complessivo una sola volta. Mai premiare chi vota in maggioranza.

**Catalogo.** Un agente prepara solo titoli, artisti, alias, epoche, livello e varietà. Una seconda fase abbina gli ID ai file locali forniti o disponibili in una libreria autorizzata. Nessun download incorporato. L’uso domestico da solo non stabilisce il permesso di scaricare dal servizio. Vedere le [condizioni di YouTube](https://www.youtube.com/static?gl=IT&template=terms). Il pacchetto della festa contiene soltanto clip utilizzabili e verificate. In loro assenza testare gli stati con un audio originale disponibile e disattivare il canale nella scaletta reale.

**Casi obbligatori.** Due titoli corretti nello stesso millisecondo, invio errato seguito da alias corretto, ritrasmissione dopo perdita di rete, vincitore che passa, cantante disconnesso, tentativo di autovoto, 7 sì e 7 no, brano non decodificabile, riavvio durante il bonus. Un solo vincitore e nessun bonus duplicato.

## Intermezzo · Casse · `cards`

Tre casse uguali in legno chiaro con chiusura ciano. Il televisore indica le opzioni e aspetta. Conservare il nome tecnico `cards` per compatibilità con il contratto. Con meno di tre attivi si salta. L’ultimo attivo che ha partecipato alla manche precedente riceve i tre pulsanti, gli altri leggono «Consiglia a voce». Fra gli ultimi a pari merito dare precedenza a chi ha ricevuto meno occasioni, poi sorteggiare. Se manca un candidato, passare oltre.

- Dare 15 s per scegliere. Il server mescola una volta 0, 25 e 50 punti, salva l’ordine privato e mostra prima la scelta, poi le altre casse. A tempo scaduto senza scelta, zero e si riparte. Nessuna spesa o puntata.
- **Test** con pari merito, scelta di un altro giocatore respinta, riavvio a premi già distribuiti, timeout e conferma doppia. Stessa posizione tra telefono e TV anche in verticale.

## Intermezzo scelto · La slot delle bande · attiva

[Regole e prove di accettazione](Intermezzi.md). Tutti grattano un biglietto, l’ultimo gira la leva. Coppia +5 a componente, tris +10. Le bande durano un solo giro. In classifica ciascuno conserva i propri punti. Già predefinita. In T04 completare la presentazione e il gesto.

## Estensione · Hot Take Anonimi · `takes`

Due fumetti colorati ai lati del testo e un indicatore con lancetta sul palco comune. Nessuna faccia in scena. Prima presentazione 12 s perché ci sono due decisioni.

- Voto sì/no, poi stima 0–100%. Passi distinti, 8 s e 10 s di prova. Mai mostrare dati aggregati fino alla chiusura del secondo passo. Contare solo i voti effettivi. Chi ha votato rimane nel denominatore anche se manca la stima.
- Per tutelare l’anonimato si propongono almeno 4 voti, altrimenti annullare e cambiare domanda. Nessun elenco nominativo per schieramento. Punti solo sulla previsione. Frazione `1 − abs(stima − percentuale esatta)/100`. Arrotondare soltanto in visualizzazione. Con 3 sì su 4 e stima 60, frazione 0,85.
- **Test** con tutti concordi, voti insufficienti, assenza di contenuti degli ospiti, ritorno tra i due passi. Un contenuto di riserva non va attribuito a un invitato.

## Estensione · Mente alveare · `herd`

Una mucca giocattolo e parole che cadono in contenitori sul palco comune. Dimostrare con tre parole fittizie quando serve il gruppo e quando serve proprio una coppia.

- Testo breve da 1 a 32 caratteri, 15 s. Confrontare dopo normalizzazione Unicode, spazi e maiuscole. Sinonimi ammessi per singola domanda. Fino a 6 s di correzione facoltativa dopo la chiusura. Mostrare alla regia solo gruppi anonimi. Senza intervento si procede.
- Gregge. Frazione 1 ai gruppi più numerosi con almeno due partecipanti, 0 agli altri. Tutti singoli, zero per tutti. La Mucca Rosa è un titolo comico provvisorio senza perdita di punti.
- Gemello. Due uguali valgono 1, tre o più valgono 1/3, singoli 0. Alternare le due varianti con spiegazione una sola volta per regola.
- **Test** con parità 2–2–1, fusione tardiva respinta, apostrofi, testo simile ma non equivalente e tutti singoli. Nessun nome accanto a risposte libere in revisione.

## Estensione · Sfumature · `hues`

Un cavalletto e un campionario di colore sul palco comune. Durante l’indizio disattivare luci colorate sul campionario. La griglia usa gli stessi valori sRGB e coordinate su TV e telefoni. Niente filtri, riflessi o illuminazione 3D sulle caselle. Versione iniziale di 6 colonne × 6 righe con riferimenti A–F e 1–6. Prevedere un’indicazione che gli schermi possono mostrare colori diversi.

- Solo il suggeritore vede il bersaglio sul proprio telefono. Dice una o due parole e preme «Indizio dato», poi gli altri hanno 12 s. Se non conferma entro 15 s, riassegnare una volta con un colore nuovo o annullare. Se esce dopo aver confermato, completare la votazione.
- Distanza `max(abs(Δriga), abs(Δcolonna))`. Frazioni 1, 0,6 e 0,25 per distanze 0, 1 e 2, poi 0. Il suggeritore riceve la media delle risposte valide, zero se non ce ne sono. Alternare i ruoli.
- **Test** con bersaglio d’angolo, matrice coerente sui dispositivi, rotazione del telefono, nuovo suggeritore e controllo che il bersaglio sia assente dai pacchetti degli altri. Un indizio detto a voce non attiva da solo una battuta specifica sul pistacchio.

## Bicchieri matti · `cups`

Settimo canale, almeno due giocatori. Sul tavolo si vedono i premi, poi i bicchieri coprono gli oggetti e si scambiano. Segui quello che vuoi e tocca la posizione finale sul telefono. Da tre a quattro bicchieri. Jackpot 1, premio medio 0,5 e vuoto 0 della quota del quesito. Alcuni livelli hanno un solo premio. La sequenza dei sei livelli è in `app/games/cups/demo-content.ts`. Con quattro quesiti la partita non percorre tutta la serie. Da Piazza il singolo chiede oggi un solo quesito.

- T02-C mostra una prova con uno scambio e distingue le posizioni dagli oggetti.
- T03 verifica progressione completa, pausa durante lo scambio, riconnessione, input fuori fase e corrispondenza delle posizioni TV e telefono.
- T04 mantiene il panno verde. Testare la leggibilità dei movimenti con il tavolo 3D e il profilo ridotto. Nessuna puntata.

Per tutti i moduli vedere i [riscontri T02-A](../turni/T02-A-esito.md). Il difetto A1 sul quiz resta aperto.
