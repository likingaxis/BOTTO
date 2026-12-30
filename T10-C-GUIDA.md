# T10-C · Rifinire gli altri minigiochi

**Ultima rifinitura, successiva al video.** Alto o basso apre con «Come si gioca?», poi esempio, «Ora iniziamo il gioco» e cartello azzurro «Inizio gioco». Totale 13 s, risposte solo dopo il cartello. Classifica di manche con tema Bonus, righe sfalsate di 55 ms e leggero accento sui punti. Riutilizzare questa sequenza nei prossimi tutorial adattando la durata all’esempio.

Riparti da qui in una nuova chat. Il campione aggiornato è [Alto o basso con audio](turni/prove-T10-B.1/raccordo/BOTTO-Alto-o-basso.mp4). Per un controllo veloce bastano [lezione](turni/prove-T10-B.1/raccordo/tutorial-tv.png), [voto](turni/prove-T10-B.1/raccordo/03-open-tv.png), [telefono](turni/prove-T10-B.1/raccordo/03-open-phone.png), [blocco](turni/prove-T10-B.1/raccordo/blocco-tv.png) e [classifica a 15](turni/prove-T10-B.1/quindici/06-classifica-tv.png). Le prove T10-B.1 precedenti a raccordo mostrano ancora il titolo in alto e la classifica silenziosa.

## Prompt da incollare

> Lavora in C:\Users\Luca\Desktop\The game\BOTTO. Leggi AGENTS.md e T10-C-GUIDA.md, segui lo stato e la riga del gioco nella roadmap. Procedi con il primo gioco ancora aperto. Usa Alto o basso come esempio di chiarezza e ritmo. Riutilizza la UI comune, dedica il lavoro nuovo al gesto e alla rivelazione distintivi. Implementa e verifica in app, mostra TV e telefono, aggiorna il punto di ripresa. Lascia intatti T07 e T09.

## Punto di ripresa

[C1 completato](turni/T10-C1-esito.md). [C2 completato](turni/T10-C2-esito.md). [C3 completato](turni/T10-C3-esito.md). [C4 completato](turni/T10-C4-esito.md). [C5 completato](turni/T10-C5-esito.md). [T10-D in app](turni/T10-D-esito.md). [T10-E completato](turni/T10-E-esito.md). Proseguire con T11, candidato portatile separato e prova generale.

1. **Il prezzo giusto**. Conserva logo Cartellino, espositore 3D, foto reali e tutorial già doppiato. Metti «Quanto chiede il venditore?» sotto la foto. Tastiera numerica, cifra e conferma sul telefono. A risposte chiuse mostra due stime sorprendenti, poi il prezzo e chi si è avvicinato. Non dare indizi con colori o ordinamento. Controlla pari merito e foto verticale.
2. **Sfida Rullino e Un tratto di troppo**. Un album che svela gli autori dopo i voti, poi una tela che restituisce il gesto. Verifica rinuncia, orientamento, anonimato, rientro e ballottaggio.
3. **Hot Take, Mente alveare, Sfumature**. Voto anonimo spiegato con parole comuni, gruppi che si formano, indizio privato. Mostra chi ha previsto bene solo alla fine. Mai associare un nome al voto anonimo.
4. **Canzone, Fotogrammi, Anno, Età**. Segui i gesti distintivi e i casi limite nella [roadmap § T10-C](ROADMAP-T10.md). Rispetta il silenzio durante l’ascolto e la progressione degli indizi.
5. **Bicchieri matti**. Resta un extra della Serata. Verifica tracciabilità e movimento ridotto. Lascia dado, casse e slot separati.

## Procedura per ogni gioco

- Prima di scrivere codice, guarda lo stato reale del gioco. Formula una frase per la TV, un gesto per il telefono, il segreto da custodire e cosa ritrova chi rientra. Consulta la [Design Bible](BOTTO-DESIGN-BIBLE.md), in particolare §§ 01, 13, 15, 16, e la sezione sul gesto.
- Riusa Piazza, colore, sala, estrazione, cornice del tutorial e classifica. Conserva la luce chiara e le superfici perlate. Scegli un solo elemento distintivo per il gioco. I personaggi aspettano in sala e tornano nelle reazioni e in classifica.
- All’inizio deve leggersi **Come si gioca**. Un esempio estraneo al mazzo, una manina e una frase alla volta. Il telefono vero aspetta. Voce B dove già pronta, musica leggermente abbassata. Cronometro dopo la spiegazione. Richiamo breve alle ripetizioni. Evita di rigenerare voci, musica e modelli comuni.
- Durante la risposta, domanda concreta in basso, abbastanza grande da leggere dal divano. In alto lascia titolo e tempo. Sul telefono un gesto, poi ricevuta. Verifica nomi e testi lunghi su 360 e 390 px.
- Prima della soluzione lascia spazio alla sala solo se il gioco lo consente. La fase locked di Alto o basso è un esempio per scelte pubbliche. Non riusare il suo invio delle scelte per voti anonimi. Calcolo e accredito sul server una volta sola. Sul telefono titolo, punti veri e al massimo un dato sociale.
- Verdetto breve per gli esiti ordinari, più lungo per gli eventi rari. In classifica parte il tema Bonus. Le pagelle sono una cerimonia di fine Serata. Nessuna nuova classifica dopo ogni domanda.
- Confronta la stessa mano prima e dopo. Per Luca bastano pochi screenshot TV e telefono. Niente video completi salvo richiesta. Confronta direttamente tutorial, partita e verdetto con le schermate di Alto o basso prima di consegnare. Per risparmiare tempo usa la stessa sessione di prova per più scatti. Evita una nuova galleria completa a ogni modifica. Verifica senza voce, con pausa e rientro. Dopo modifiche al codice esegui le prove mirate e npm.cmd run check:all in app. Aggiorna STATO.md e il rapporto del gioco indicando il successivo e i limiti reali delle prove.

## Dove intervenire

| Scopo | Percorso sotto app |
|---|---|
| TV, classifica, didascalie | clients/tv/main.ts, game-stages.ts, channels.css |
| Tutorial e mix | clients/tv/lessons.ts, copy.ts, soundtrack.ts, sounds/ |
| Telefono | clients/phone/main.ts, controller.css |
| Dati e riservatezza | games/<id>/public.ts e server.ts, shared/contracts.ts, server/module-dispatch.ts |
| Tempi e premi | server/engine.ts, engine-types.ts, awards.ts |

Per una prova ripetibile adatta [giro.mjs](turni/prove-T10-B.1/giro.mjs) in una nuova cartella. Ha asserzioni e risposte specifiche di Alto o basso. Per le verifiche di carico Neon e Helium possono ripetere i casi quando Luca li avvia. Non attendere un altro agente per le rifiniture indipendenti.
