# Espansioni · Specifica funzionale T08 per Neon

[Roadmap](../ROADMAP.md) · [Schede dei sette giochi](Minigiochi.md) · [Contratti correnti](../app/shared/contracts.ts) · [Scelte originali](../../game_design_document_festa_di_capodanno.md)

**Mandato.** Realizzare tutti e cinque i giochi qui sotto. Per ciascuno, chiudere un giro autentico in modalità singola, verificare gli errori, inserire tutorial e poi integrare la Serata. I numeri seguenti sono valori iniziali di progetto regolabili, da registrare separatamente dalle regole. Codex tarerà il ritmo in T10. Usare nomi e materiali originali per BOTTO!.

## Un kit tecnico, cinque gesti differenti

| ID proposto | Gesto sul telefono | Momento che la stanza deve ricordare | Dati aggiungibili |
|---|---|---|---|
| year | Scrivere un anno | Le stime si distribuiscono sulla linea del tempo | Evento, anno, eventuale foto, fonte |
| roll | Scegliere una foto e votare | La sala scopre chi ha scattato la foto preferita | Un tema per riga |
| sketch | Disegnare una linea e accusare | Tutti discutono il tratto sospetto | Categoria e parola |
| age | Scegliere una fascia e decidere se fidarsi | La data dello scatto cambia la prospettiva | Ritratto, data di nascita e scatto, indizio, fonte |
| frames | Riconoscere un’opera con indizi successivi | Primo fotogramma, secondo, poi rivelazione | Tre file ordinati, titolo e varianti accettate |

### Contratto minimo per ciascun gioco

- [ ] Integrare nel registro esistente, tipi condivisi, creazione sessione, input, punteggi, classifica, Regia, salvataggi, catalogo, Piazza e guida. Verificare anche la selezione con 12 canali, il ritorno alla Piazza e una vecchia partita dei sette. Evitare cinque copie del motore.
- [ ] Il server valida identità, ruolo, turno, scadenza, azione e id univoco. A parità di comando ritrasmesso restituire la stessa ricevuta. Inviare solo dati necessari a ciascun ruolo. Riaprire dal telefono recupera stato e risposta confermata. In pausa non si scrive e non si perde tempo utile.
- [ ] Usare il punteggio normalizzato del motore. Confrontare i massimi ottenibili per manche, così un gioco lento da un solo turno non vale cinque volte meno di uno veloce. A parità dare lo stesso premio. Nessuna penalità per chi resta spettatore. Se la manche è annullata, punti e statistiche invariati.
- [ ] Prevedere attesa, azione disponibile, invio, conferma, errore recuperabile, scadenza, risultato e ritorno automatico. Regia può saltare una prova guasta senza cambiare la classifica. Mostrare una sola azione primaria per passo. Regole leggibili senza voce e tutorial con dati riservati alla dimostrazione.
- [ ] Per ogni tipo fornire un modello compilato e un modello vuoto nella cartella personale. La prima importazione è verificabile senza vedere soluzioni nei log. Helium controlla fonti, licenze o materiale fornito, coerenza, doppioni, nomi neutrali dei file, errore localizzato e capienza. Evitare richieste online durante la festa.
- [ ] Eseguire un ciclo completo con il minimo di persone, poi 6 e 15 simulati. Verificare anche sotto il minimo, assenza di contenuti, timeout, riconnessione, richiesta duplicata, pausa e interruzione del server. Provare due giochi consecutivi con ruoli differenti. Una risposta tardiva non può contaminare il turno successivo.

### T08-A · Indovina l’anno · costo basso

- TV con un evento riconoscibile e immagine facoltativa. Telefono con quattro cifre, tastierino e conferma. Prima versione solo testo. Riusare il flusso di Prezzo, isolando la distanza in anni dalla logica in centesimi e dal punteggio percentuale.
- Dare circa 12 s. Al verdetto collocare l’anno vero e i volti delle stime vicine su una linea del tempo. A parità di distanza stesso punteggio. Evidenziare una risposta fuori epoca quando fa ridere. Lasciare qualche secondo per i ricordi.
- Prima prova con eventi di epoche diverse. Specificare Paese o prima uscita dove cambia la risposta. Verificare anno esatto, stime simmetriche, nessuna risposta e voce senza immagine. Helium raccoglie fonti e segnala le ambiguità.

**Regola iniziale** · Un invio con anno valido per giocatore. Per una stima a distanza d anni usare una frazione max(0, 1 − d/10). Mostrare anche la distanza dal bersaglio. Nessun vantaggio di velocità. Tutorial con un evento inventato e due stime equidistanti.

### T08-B · Sfida Rullino · costo medio

- Tema comune, 45 s per scegliere una foto o passare. Anteprima privata e conferma esplicita sul telefono. Le foto dei profili e quelle della sfida restano separate. Riutilizzare riduzione e invio immagini del selfie.
- Solo le immagini inviate passano in una galleria anonima in ordine mescolato. Con 15 foto provare tre pagine da cinque sulla TV, numeri grandi e stabili, miniature sul telefono. Tempo di voto dopo l’ultima pagina. Chi passa può votare. Vietare l’autovoto lato server.
- Svelare il vincitore o i vincitori con il volto accanto alla foto e lasciare spazio al racconto. Tenere privati autori e nomi dei file fino all’esito. File temporanei in LAN, senza metadati personali, da eliminare alla chiusura. Non includere nel riepilogo o nel portatile.
- Verificare iPhone e Android, foto ruotate e grandi, annullamento, invio lento, duplicato e disconnessione. Con meno di due foto valide saltare senza penalità. Nella prima versione basta una galleria a pagine, senza effetti 3D.

**Regola iniziale** · Minimo 3 attivi. Una sola foto confermata a persona e un solo voto valido, mai per la propria. Una foto con più voti ottiene la frazione 1, le altre voti ricevuti / massimo. A zero voti nessun premio. Tenere l’associazione con i partecipanti sul server. Togliere i metadati ricodificando l’immagine, limitare dimensioni e peso e verificare la decodifica prima della conferma. URL casuali validi solo per la sessione. Niente caricamento automatico della galleria. Se dopo il riavvio mancano file, annullare la mano con un messaggio chiaro. Tutorial con due foto dimostrative, anteprima, conferma e voto.

### T08-C · Un tratto di troppo · priorità sociale alta, costo maggiore

- Il riferimento a New York è nel [documento iniziale](../../game_design_document_festa_di_capodanno.md). Categoria pubblica e soggetto privato su tutti i telefoni tranne quello dell’infiltrato. Tutti vedono il medesimo foglio, mai la soluzione dal client TV prima del verdetto.
- Una linea continua per turno, colore assegnato e volto del disegnatore. Nella versione semplice si disegna localmente sulla copia del foglio e si invia il tratto intero alla conferma. La TV lo ridisegna con un gesto breve. Evitare la sincronizzazione continua di ogni movimento.
- Provare 8 s a testa. A 15 persone sono già 120 s di disegno. Far saltare chi è assente, conservare la lavagna al rientro, evitare doppi invii. Se l’infiltrato lascia e non torna, annullare la mano senza punti. Circa 30 s di discussione, voto privato e rivelazione. Eventuale tentativo finale dell’infiltrato solo dopo la prova base.
- Test con 4–6 persone, poi 15. Controllare dimensioni diverse dello schermo, tocco involontario, ordine dei tratti, parità e timeout. Se l’attesa pesa, alternare due gruppi e far votare tutti. Evitare che la soluzione circoli fra i gruppi.

**Regola iniziale** · Minimo 4 attivi. Coordinate normalizzate fra 0 e 1, limite di punti per linea e un solo tratto accettato per persona. Si può rifare il gesto finché non è confermato. L’infiltrato resta segreto anche nei messaggi di attesa e negli asset. Chiunque abbia partecipato può votare un altro disegnatore. Pluralità unica sull’infiltrato, frazione 1 ai votanti che lo hanno trovato. Infiltrato salvo, frazione 1 a lui. Parità al primo posto, ballottaggio unico tra i pari. Nuova parità o zero voti, nessun premio. Nessun recupero nella prima versione. Tutorial con lavagna di prova, ruolo segreto, tratto e voto.

### T08-D · Indovina l’età · scegliere quando fermarsi

**Intento originale** · Foto, indizi progressivi e ricompensa per la vicinanza. Per distinguerlo dall’anno e dal prezzo, provare fasce di cinque anni su una ghiera. Il server dispone solo di esempi con età verificabile alla data della foto. Lasciare ampiezza della fascia e costo dell’indizio in configurazione.

1. TV con un ritratto autorizzato di una persona adulta. Sul telefono si sposta la ghiera e si può bloccare la fascia in 8 s. Mostrare sempre «Età nella foto». L’età attuale non è la soluzione.
2. Una sola informazione in più, uguale per tutti. Chi ha già confermato rimane bloccato. Gli altri hanno altri 6 s e possono ottenere fino all’80% del punteggio. Una scelta solo evidenziata non equivale a un invio.
3. TV con età esatta allo scatto, data e distribuzione dei volti per fascia. Frazione iniziale 1 nella fascia giusta, 0,6 in una confinante, 0,2 a due fasce, altrimenti 0. Applicare poi il fattore del passo. Nessun commento sull’aspetto.
4. Materiali con date complete e fonte controllabile. Non ricavare l’età dall’aspetto o dai selfie dei presenti. Escludere scatti di data incerta. Verificare giorno prima e dopo il compleanno, cambio di fascia, 29 febbraio e invio sul cambio di fase. Tutorial con un personaggio fittizio, ghiera e lucchetto. Se non ci sono foto autorizzate, lasciare funzionante la prova separata e segnalare la mancanza.

### T08-E · Fotogrammi · riconoscimento progressivo

**Riferimento di catalogo** · La voce Framed del documento originale. Per BOTTO! usare una regia originale e tre immagini locali fornite o autorizzate, dal dettaglio difficile all’indizio evidente. Film, serie, videogiochi e animazione possono stare in raccolte distinte.

1. La TV mostra la categoria e un’immagine alla volta. Tre finestre iniziali da 7 s. Nessun titolo nel nome del file, nel testo alternativo o nei dati anticipati. Telefono con campo libero, Invia e possibilità di aspettare. Un tentativo per immagine.
2. Se il titolo è giusto, confermare privatamente e bloccare l’input. Se è sbagliato, il tentativo successivo si apre con la prossima immagine. Non pubblicare titoli scritti dagli altri. Avanzare quando tutti gli aventi diritto hanno concluso quel passo. Saltare gli indizi residui se tutti hanno indovinato.
3. Al verdetto mostrare titolo, sequenza completa e volti ordinati per primo indizio risolto. Valori 3, 2, 1 tradotti in frazioni 1, 2/3, 1/3. Nessun vantaggio fra due risposte nello stesso passo.
4. Normalizzare spazi, punteggiatura, maiuscole e accenti. Accettare titoli italiani, originali e varianti esplicite. Distinguere sequel e numeri. Se manca un file, scartare l’intera tripletta prima del timer. Provare invio a cavallo di due immagini, vincitore al primo passo, nessun vincitore e titolo ambiguo. Tutorial con opera e disegni di esempio inventati.

## Passaggio alla Serata

Neon prepara per ogni gioco un lotto sufficiente per almeno una partita singola completa e un secondo giro senza ripetizioni, se le fonti lo consentono. Indicare il numero effettivo di mani disponibili per ciascun lotto e la causa degli scarti. Non gonfiare il conteggio con duplicati o demo. Se mancano materiali, la logica resta provabile in ambiente di test, il canale della festa rimane escluso. Per le foto dei partecipanti usare solo fixture sintetiche nelle prove consegnate.

La scaletta alterna ritmo, gesto e tipo di socialità. Esempio di rotazione da cronometrare, non durata garantita. Alto o basso → Prezzo → Hot Take → Bicchieri → Rullino → intermezzo → Fotogrammi → finale. Nei blocchi extra alternare anno o età con disegno, colore o parole. Quando il gruppo cala, sostituire automaticamente i giochi che richiedono più persone. Non imporre tutte e dodici le attività in un’ora.
