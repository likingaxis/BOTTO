# T02-A · Revisione critica di BOTTO!

Codex · 28 dicembre 2026 · Turno concluso. Base tecnica di Neon, app 0.1.0, build locale del 28 dicembre, Node 24.18.0. [Confronta le schermate](prove-T02-A/index.html) · [Piano 0.4](../PIANO.md) · [Prossimo turno](T02-B.md)

## Giudizio

La struttura merita di essere conservata. Il server decide tempi e punteggi, le viste ricevono gli stati e il codice dei giochi è separato. Il percorso arriva fino alla classifica. Il punto debole è ciò che succede quando 15 persone agiscono insieme. Una risposta altrui può interrompere un gesto sul telefono. Due errori di riproduzione possono far saltare il gioco successivo. La durata prevista non è sostenuta dalla scaletta. **Pronta per la direzione artistica, ancora da collaudare per la festa.**

La veste è una bozza. Sono riuscite la scelta iniziale a due pulsanti, la priorità alla foto reale e la classifica compatta. L’identità della piazza si perde dopo la selezione. Il prezzo, i sondaggi e il finale ripetono lo stesso pannello, mentre i bicchieri sembrano già appartenere a un luogo. Occorre prendere a riferimento un’intera manche vista dal divano, incluse risposta e premiazione.

## Come ho verificato

| Prova | Risultato e limite |
| --- | --- |
| Tipi, contenuti, test da `app/` | Superati `npm run check`, `npm run audit:content`, `npm run check:songs`, `npm test`. 12 suite, 40 test. Usata la build già compilata, senza rigenerarla. |
| `npm run simulate -- --players 18` | Arrivata alla classifica. Sei giochi, una domanda ciascuno, slot e tempi compressi. Non comprende canzoni né le tre stime finali. |
| Edge senza finestra, due pagine | Server separato su localhost, SQLite in memoria. Un controller a 390×844, TV a 1280×720, altri 14 profili sintetici nel motore. Due passaggi con avanzamento controllato delle fasi, fino a pagelle e classifica. Controllo aggiuntivo della domanda Prezzo a 3840×2160 emulati. Nessun dato di partita reale. |
| Tempi e casi limite | [Sonda ripetibile](prove-T02-A/tempi.mjs) sulla build compilata. Da BOTTO eseguire `node turni/prove-T02-A/tempi.mjs`. Usa un server temporaneo, sostituisce solo nell’istanza di test la pianificazione dei timer e invoca le transizioni reali. Nessun ascolto o titolo esposto. |
| Da provare | Dispositivi iOS e Android, tastiera reale, 15 telefoni sul Wi-Fi della festa senza Internet, ripresa audio udibile, guasti e riavvio sul PC finale, carico GPU 4K/60, due ospiti senza istruzioni. Non ho validato singolarmente fonti e permessi delle foto. |

## Difetti e prove di accettazione

### A1 · Bloccante per la festa — assenza involontaria dopo errori audio

Riprodotto due volte. In una Serata con 15 profili, due brani seguiti da Bicchieri matti e finale, simulare due segnali TV di riproduzione fallita. Dopo il primo ci sono 0 spettatori, dopo il secondo **15 su 15**. Bicchieri viene saltato. La prima stima del finale riceve `forbidden`. Il rientro manuale di ciascuno non è una strategia accettabile.

In `server/module-dispatch.ts` un tentativo, il voto o la vittoria valgono come partecipazione musicale. In `server/engine.ts → resolveCurrentQuestion` due mancate risposte attivano lo spettatore anche se il quesito era annullato. Verificare anche la vittoria immediata di un altro e due rinunce al canto senza voto. Questi ultimi due casi sono ipotesi da testare.

**Neon · prima correzione di T03**, prima di ogni prova lunga con il quiz. Un quesito non giocabile non deve consumare una quota, rompere serie o cambiare stato di presenza. Usare una riserva o saltare equamente. Test con 15 ancora attivi, Bicchieri avviato e finale che accetta risposte. Per le prove in attesa della correzione si può escludere il quiz da Serata.

### A2 · Alta — il controller interrompe l’interazione

Riprodotto in Hot Take. Durante la stima percentuale dare il focus al cursore e inviare la stima da un altro profilo. Il controllo precedente viene scollegato dal documento e perde il focus. La percentuale in memoria può sopravvivere. Il movimento del dito su hardware fisico resta da testare. `clients/phone/main.ts` rimpiazza il contenuto e ripristina solo alcuni campi, al fondo del testo. La TV usa a sua volta `innerHTML` in `clients/tv/main.ts`.

**Codex T02-C** mantiene stabili i controlli finché fase e quesito non cambiano. Aggiornare solo timer e contatori. Test con slider trascinato, correzione a metà parola, tastiera aperta, 14 invii concorrenti e regia aperta. **T02-B** conserva canvas e camera fra aggiornamenti dello stesso quesito. Nessuna ripartenza della scena o della battuta.

### A3 · Alta — TV da divano e regia senza scorrimento

- Sala, seconda prova a 720p. Solo **6 profili interi su 15** visibili nel pannello iniziale, altezza 459 px per 1.014 px di contenuto. Scorrimento possibile ma inadatto alla TV. Mostrare 3×5 volti e nomi, QR stabile. Provare anche 18, nomi lunghi e ingressi tardivi.
- Prezzo, seconda prova. **4 stime intere su 15** nel pannello da 391 px, contenuto 932 px. Mostrare le tre più vicine, eventuali pari merito e risultato individuale completo sul telefono. La classifica successiva contiene già tutti e 15.
- Mente alveare, 15 risposte distinte. La vista supera i 720 px e perde la parte bassa. Con testo lungo arriva a 897 px. Dare spazio ai gruppi vincenti e indicare quante risposte restano, senza sottrarre tempo alla fusione della regia.
- **Codex T02-B** esito Prezzo, **T02-C** sala e struttura, **T04** gruppi e collaudo a 720p, 1080p e 4K. Controllare il contenuto effettivamente visibile, incluse le aree con scorrimento interno.

### A4 · Alta — ritmo e durata

Profilo predefinito da TV, sette giochi, una slot dopo Prezzo, tre stime finali, pagelle. Il tempo è una somma di finestre del motore, esclusi ingresso, pause, chiacchiere e caricamenti. Tutti rispondono, Mente alveare riceve una sola risposta comune, clip avviata subito con segnale simulato e nessun titolo indovinato. Le durate possono variare con fusione, canto e partecipazione.

| Quesiti per gioco | Comportamento simulato | Durata |
| --- | --- | --- |
| 4 | Chiusura a metà della finestra nei passi chiusi dalle risposte | 10 min 40 s |
| 4 | Finestre conteggiate per intero | 14 min 16 s |
| 6 | Finestre conteggiate per intero | 19 min 45 s |

Con quattro quesiti la slot comincia dopo circa **2 min 59 s**, lontana dal minuto 27 del progetto. Anche quattro inviti, esibizioni e voti completi aggiungerebbero al più 96 s rispetto al profilo con ascolto già conteggiato. La prova non sostiene le stime di 45–75 minuti riportate nelle vecchie note.

**Neon T03.** Conservare il giro breve. Per la modalità lunga preparare una scaletta a blocchi con ripetizioni, code che avanzano, contenuti già usati salvati e almeno tre annunci inediti per il finale. Proposta da cronometrare per 60 minuti complessivi, con 5 di ingresso, tre blocchi di circa 15, 5 di pausa e 5 per finale e pagelle. Intermezzo una volta sola vicino alla metà, estensioni da 15 minuti alla pausa e uscita anticipata. Verificare carenza di contenuti, ripresa a metà del secondo blocco e nessun doppio bonus. **T05** dimensiona le riserve dopo la prova con persone. Cinque ore restano un obiettivo, non una durata verificata.

### A5 · Alta — spiegare prima di giocare

Gli spazi in `clients/tv/copy.ts` sono vuoti e non sono usati dal renderer. La prima intro di Hot Take chiede già il voto mentre il telefono è in attesa. `enterIntroPhase` usa il minimo con l’intro del Prezzo di 5 s. Anche le durate configurate a 10 s scendono a 5. Per il finale il telefono può dire «Partita conclusa» prima delle tre stime. Nelle pagelle la TV conserva l’intestazione del Prezzo 3/3 e promette un podio che oggi è un elenco.

**Codex T02-C** scrive e mostra le istruzioni per tutti e sette i giochi e i due intermezzi. Per Hot Take «Sei d’accordo? Vota in segreto. Poi prova a indovinare la percentuale di sì fra i voti ricevuti. Più ti avvicini, più punti fai». Esempio animato con 6 sì su 10 e cursore al 60%. **Neon T03** integra tempi server per prima apparizione da 6–15 s e richiamo breve, anche dopo ripresa. Il cronometro della risposta parte dopo l’intro. **Codex T04** chiude con pagelle e podio coerenti.

### A6 · Punteggi, regia, audio e continuità

| Evidenza | Azione e prova |
| --- | --- |
| Quattro stime esatte producono totale 100, `lastDelta` 25. La classifica mostra il delta dell’ultima domanda. | T03 distinguere il delta di manche dal singolo quesito e dalle correzioni. T04 mostrare +100 in classifica e +25 solo al quarto esito. |
| Due richieste +5 identiche al motore portano 100 → 105 → 110. La UI disabilita temporaneamente il tasto. Il server assegna un nuovo evento a ogni chiamata. Non è stato osservato un doppio addebito spontaneo. | T03 aggiungere un ID stabile per comando e ricevuta alle correzioni live, inclusi rinomina, rimozione e moderazione. Stesso ID due volte = una sola modifica, due intenzioni distinte = due modifiche. |
| Dalla lettura di `clients/tv/audio.ts`, la riproduzione in ascolto non distingue la pausa. Test audio con minimo al 5% anche con volume zero. | T03 provare pausa, ricarica TV, ripresa e muto con traccia locale di prova. T06 regolare volumi, musica, commenti e silenzio durante il quiz. |
| `adjustPlayerPoints` limita il saldo minimo a zero. La regia mostra il delta richiesto anche se ne applica meno. | T03 mostrare il delta effettivo, verificare da 2 a 0 con il comando −5. |
| In `server/engine.ts` gli idonei possono includere disconnessi finché non passano a spettatore. `getEligiblePlayerIds` considera lo stato spettatore. | T03 distinguere abbandono e rete intermittente. Provare leva o indizio assegnato a un assente, riconnessione e passaggio di telefono. Nessun blocco o duplicazione. |

## Revisione per superficie e gioco

Aprire la [galleria commentata](prove-T02-A/index.html). Le catture sono della bozza, con profili sintetici. Il riferimento estetico rimane la [guida condivisa](../docs/Stile.md).

| Area | Conservare | Cambiare o verificare |
| --- | --- | --- |
| Home, Piazza e regia | Due strade comprensibili, icone leggibili, regia condivisa | Togliere dal centro le spiegazioni tecniche. Un solo stile di icone e una selezione luminosa. Sette canali 4+3 da valutare. Estrazione attuale su una sola scheda. Riportarla nella piazza con ingresso di camera. Impostazioni con effetto reale o dichiaratamente indisponibili. |
| Alto o basso | Due soggetti e un dato nascosto | Fra le 49 coppie 25 hanno B maggiore, 24 minore. Buon equilibrio. Formulare una domanda naturale con unità ed epoca, spostare i dettagli della fonte nell’esito. |
| Il prezzo giusto | Foto autentica, timer esterno, input euro | 50 titoli su 50 oltre 65 caratteri, 35 oltre 95, massimo 150. Aggiungere un titolo TV breve senza perdere l’originale. Nel campione la frase viene tagliata a metà. Una stima pari o superiore al doppio vale zero. Nella prova tutti hanno ottenuto zero sullo stesso oggetto. Provare un’apertura più accessibile e osservare la distribuzione prima di cambiare la formula. |
| Hot Take | Due passi e soglia di quattro voti | Spiegare opinione, voto e previsione con un esempio. 28 testi su 45 oltre 65 caratteri. Provare un testo ospite lungo, astensione e annullamento senza penalità. |
| Mente alveare | 24 Gregge, 24 Gemello, fusione dalla regia | Spiegare se conviene essere in tanti o esattamente in due. Riprovare sinonimi, tanti singoli e 6 s per la regia con Luca che gioca. |
| Sfumature | Coordinate e griglia coerente | Mantenere tinte piatte sRGB, niente luci 3D sul campione. Dare enfasi a chi parla e all’indizio. Verificare su display diversi. |
| Canzoni | 36 clip presenti, gara di scrittura e voto sul canto | A1. I controlli sui file non dimostrano riproduzione o riconoscimento su TV. Verificare alias, pareggi, fruibilità tastiera, pausa e assenza di spoiler. |
| Bicchieri matti | Tavolo verde e traiettorie temporizzate | Sei configurazioni, quattro quesiti di default. Da Piazza il singolo chiede una domanda. Rendere selezionabile la progressione. Testare pausa a metà scambio, incroci e leggibilità dell’ultimo livello prima di aggiungere il 3D. |
| Slot e Casse | Risultato determinato dal server, premi di gruppo | Il biglietto offre «Scopri». Mancano gratta col dito, tifoserie con selfie e fermate visivamente distinte. La scritta «I rulli girano» rimane all’esito. Slot da 22 s a timer pieni invece di 20. Verificare anche Casse in T04. |
| Classifica e finale | 15 righe intere visibili nelle due colonne | Distinguere il pari merito dalla semplice vicinanza. Il piè di pagina parla di parità anche quando non serve. Valorizzare volti e sorpassi. Evitare 15 righe d’oro se tutti sono ancora a zero. |

## Consegna

Nessuna modifica ad `app/`, salvataggi o pacchetti di gioco da questo turno. Modificati i documenti di avvio, stato, piano, guida, specifiche e schede. Aggiunti questo rapporto, le prove e la consegna T02-B. Il precedente stato di Neon è conservato nella cronologia. Prossimo responsabile **Codex T02-B** per un campione giocabile del Prezzo. A1 resta aperto e precede ogni prova estesa con la musica.

