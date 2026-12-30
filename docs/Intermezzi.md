# BOTTO! · La slot delle bande

> Per la direzione attuale prevale la [Design Bible](../BOTTO-DESIGN-BIBLE.md). Il §14 distingue Bicchieri come extra previsto, la slot con gratta e vinci e il comando del dado. Il [piano T10-B.1](../ROADMAP-T10.md#t10-b1) descrive il lavoro previsto.

**Scelta approvata da Luca · proposta 3 · logica implementata, rifinitura T04.** Intermezzo per la Serata, obiettivo 20 secondi, attualmente 22 a timer pieni. Si gioca con almeno tre partecipanti idonei. I valori di bilanciamento restano da collaudare.

## Come si gioca

**Sul telefono** «Gratta e scopri per chi tifare.» **Sulla TV** «Due uguali valgono 5 punti. Tre uguali ne valgono 10.»

| Tempo | Telefono | TV e stanza |
| --- | --- | --- |
| 0–8 s | Gratta il biglietto. Appare un limone, una ciliegia o un’anguria con il nome scritto sotto. | Tre insegne in rilievo si riempiono di facce man mano che si scoprono i biglietti. Con 15 persone sono cinque per banda. |
| 8–13 s | Solo l’ultimo vede «Gira». Gli altri leggono ad esempio «Tifa per il limone!». | I tre gruppi si vedono insieme. La leva scatta da sola dopo 5 secondi, o subito al tocco. |
| Giro · 3 s | Il simbolo resta ben visibile per poter alzare il telefono. | I rulli si fermano uno per volta. Con due simboli diversi all’inizio la stanza si divide sull’ultimo rullo. |
| Esito · 4 s | «Ciliegie +5» o «Stavolta niente». | Si illuminano i vincitori. Breve aggiornamento dei punti e ritorno alla scaletta. Le bande si sciolgono. |

**Esempio.** Escono limone, ciliegia, limone. Tutti i limoni prendono **+5 ciascuno**, anche se la leva l’ha tirata una ciliegia. Con tre limoni prendono **+10 ciascuno**. Battuta se chi gira fa vincere un altro gruppo «Un applauso a chi ha fatto tutto il lavoro per gli altri.»

**Sorteggio proposto.** Mescolare gli attivi e distribuire a rotazione i tre simboli in ordine casuale, con una differenza massima di una persona fra gruppi. Estrarre il simbolo vincente con probabilità 1/3 per ciascuno, indipendentemente da chi tira. Nell’80% dei casi mostrare una coppia con un simbolo diverso in una posizione casuale. Nel 20% mostrare il tris. C’è sempre un gruppo vincente. Ogni partecipante ha un valore atteso di 2 punti. Con 15 persone si distribuiscono in media 30 punti totali. La classifica resta individuale.

## Regole comuni e schermate

- Nella prima ora occupare **una volta sola** lo spazio delle Casse, dopo la classifica di Il prezzo giusto intorno al minuto 27 del futuro formato esteso (circa 3 minuti nel giro breve simulato). La slot e le Casse si escludono a vicenda. Usare il tempo residuo del minuto per la transizione o la manche successiva. Niente nuovi canali, puntate, acquisti, premi reali o punti persi. Escludere finale, prova, «Un gioco solo» e bonus di rientro.
- In [Impostazioni → Serata](Schermate.md) mostrare «Intermezzo» con «Off», «Casse» e «La slot delle bande». La slot è già preselezionata nelle nuove Serate, rispettando le preferenze salvate. La regia può saltare l’evento prima dell’apertura, senza sorteggiare di nuovo.
- Fissare i partecipanti fra gli attivi con almeno una risposta accettata nella manche appena conclusa. Con meno di tre idonei si prosegue. Per la leva scegliere l’ultimo fra gli idonei con lo spareggio delle Casse. Chi arriva a evento iniziato guarda. Se qualcuno cade, conserva biglietto ed eventuale premio. Nessuna attesa supplementare.
- Un dito rivela la patina sul telefono. Offrire anche «Scopri» a un tocco. Alla scadenza aprire i biglietti rimasti. Il gesto non altera l’esito. Usare maschera locale sul telefono, rulli e simboli arrotondati sulla TV, supporto bianco perla con bordo ciano. In movimento ridotto sostituire la rotazione con tre cambi di simbolo. Basta una battuta facoltativa dopo la reazione del gruppo.

## Verifica T03 e rifinitura T04

La build include entrambe le alternative e gli accrediti multipli. Neon verifica timer, salvataggi e casi limite. Codex aggiunge la patina da grattare, i rulli, le reazioni e i gruppi con selfie, conservando il pulsante Scopri. Vedi [prove della bozza](../turni/prove-T02-A/index.html). Le proposte 1 e 2 restano in archivio.

1. Conservare il flusso di Serata e i salvataggi di `cards`. Il [contratto iniziale](contratti.ts) accetta soltanto un `cardBonus` da 0, 25 o 50. La slot delle bande richiede un elenco di accrediti da 5 o 10 distinto da `cardBonus`. Mai emettere entrambi per lo stesso evento. Distinguere le azioni «scopri» e «gira» dalla scelta della cassa. Il campo `cards.slot` indica la posizione della cassa.
2. Persistenza prima dell’apertura per variante, ID evento, partecipanti, assegnazioni, esito, fase e scadenza. Nessun premio o rullo finale anticipato nelle viste pubbliche. Il telefono riceve solo il proprio biglietto durante la scoperta. L’animazione locale non invia coordinate al server. Verificare identità, fase e permessi per ogni comando.
3. Scrivere insieme tutti gli accrediti e la chiusura dell’evento in una transazione. Vincolo unico per sessione, evento e beneficiario. Dopo un riavvio riprendere in pausa senza risorteggiare. Calcolare sorpassi solo a saldo completo. Non contare biglietti come risposte corrette.
4. Provare 2, 3, 14 e 15 partecipanti, parità all’ultimo posto, telefono verticale, nessun gesto, leva altrui, doppio tocco, caduta della rete e riavvio prima e dopo l’accredito. Con 15 verificare cinque accrediti e somma di 25 o 50. Con 14 verificare gruppi da 5, 5 e 4. Con 2 saltare l’evento. Controllare che la scaletta prosegua una sola volta.

---

## Archivio · proposte escluse da T05

### 1 · Gratta e spartisci

**Sul telefono** «Gratta. Se vinci, dividi il premio con chi trovi sotto.»

Ogni giocatore gratta una finestrella argentata. Sotto trova la faccia di un amico e un timbro. Un solo biglietto porta il timbro d’oro. Il proprietario e l’amico raffigurato guadagnano **10 punti a testa**. Gli altri biglietti valgono zero. Il bello è vedere chi ha fatto vincere la persona che voleva superare.

- Il server mescola gli attivi in un anello. Ciascuno trova sul biglietto la persona successiva, l’ultimo trova la prima. Tutti compaiono una volta, nessuno trova se stesso. Sorteggiare uniformemente un solo biglietto d’oro.
- Per 8 secondi la TV mostra i biglietti che si aprono, ancora coperti sul lato del premio. Alla fine gira quello d’oro e accosta i due volti, con nome e +10 per ciascuno. Durata complessiva indicativa di 14 secondi.
- Se c’è un selfie usare quello del profilo, altrimenti la faccina. Esempio di battuta se la coppia comprende il primo in classifica «Complimenti. Hai appena aiutato quello che dovevi battere.»

### 2 · La slot dell’ultimo

**Sulla TV** «Ultimo in classifica, tira la leva!» **Sul telefono** un unico pulsante «Gira».

Si applicano le regole di selezione e spareggio delle [Casse](Minigiochi.md). Tutti vedono tre rulli, la persona scelta riceve il comando. Un colpo di leva, tre scatti, il premio. I rulli mostrano un risultato già fissato dal server, con tre esiti equiprobabili.

| Rulli | Premio |
| --- | --- |
| Tre simboli diversi | 0 |
| Una coppia | +25 |
| Tre uguali | +50 |

Concedere 10 secondi per partire, poi giro automatico. I rulli si arrestano in 3 secondi. Il risultato rimane visibile per altri 3. Con la stessa media di 25 punti delle Casse a scelta effettuata, questa è la variante più adatta alla rimonta. Una sola leva, nessun altro giro. Battuta sullo zero «Perfetto. La classifica è salva.»
