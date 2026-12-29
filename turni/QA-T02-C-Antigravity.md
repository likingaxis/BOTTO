# T02-C · Prove d’uso per Antigravity

**Neon coordina, Helium Medium esegue.** Luca avvia il turno. Usa una sola sessione economica per le prove ripetitive. Il giudizio su grafica, ritmo, testi e direzione artistica resta a Codex con Luca. [Esito T02-C](T02-C-esito.md) · [Galleria](prove-T02-C/index.html) · [Stato](../STATO.md).

## Prima di partire

1. Segna il turno QA nello stato. Usa una sessione isolata con soli profili finti e dati temporanei. Non toccare la partita di Luca, i salvataggi, i pacchetti o i file sorgente. Niente nuove ricerche. Non mostrare né trascrivere titoli, risposte musicali, codici, indirizzi di rete, QR o selfie veri.
2. Dalla radice BOTTO, con build presente, Edge e `playwright-core` già risolvibile da Node, esegui una volta `node turni/prove-T02-C/verifica.mjs`. Atteso `T02-C OK`. Il percorso temporaneo contiene gli screenshot. La sonda usa un orologio pilotato, un giocatore via browser, 17 profili del motore, TV e pagina admin. Non misura la velocità della rete né la durata reale della partita.
3. Per variare i casi puoi adattare una **copia** della sonda nella cartella delle prove QA allo stesso livello, conservando DB in memoria e rete di loopback. Se manca un prerequisito usa il browser disponibile su una sessione isolata e indica la copertura effettiva. Non installare pacchetti nel gioco. Evita di ripetere audit, simulazioni e misure già verdi.

## Casi in ordine di importanza

| ID | Azione | Risultato osservabile |
| --- | --- | --- |
| Q1 | A 320 e 390 px, tieni premuto il cursore di Hot Take mentre arrivano almeno 14 voti di stima. Scrivi e correggi in mezzo a una parola in Mente alveare. Ripeti con il prezzo in cifre e il campo del quiz senza soluzioni. Apri Regia durante la bozza, poi chiudila. | Durante gli invii altrui focus, selezione e gesto restano stabili. Al ritorno dalla Regia il valore rimane. Un invio conferma una volta. Nuovo passo senza la bozza precedente. |
| Q2 | Entra con 15 e 18 profili, nome lungo, duplicato, accenti e immagine fittizia. Prova a 1920 × 1080 e controlla la sala dopo un rientro. Da Regia espandi il profilo in fondo alla lista, lascia entrare qualcuno, torna ai comandi. | In sala ogni nome compare con il proprio volto, niente tagli, QR separato. In Regia la lista può scorrere e mantiene posizione e profilo selezionato. Nessun comando privato sulla TV. |
| Q3 | Prova Regia dal telefono e da /admin. Simula perdita di rete breve, ricarica e recupero con un profilo fittizio. Pausa e ripresa durante un’intro, poi cambio blocco e un solo +15 con riserva. | Nessun doppione o punto duplicato. Il tempo di risposta parte dopo l’intro. Stesso blocco sulle viste, estensione applicata una volta. Verifica che il QR non copra il testo. |
| Q4 | Apri i sette giochi una volta, poi ripeti un gioco nel blocco seguente. Per Alto o basso, Bicchieri matti e Sfumature prova i tocchi mentre gli altri rispondono. Prova in due sessioni separate Slot e Casse. | Regole coerenti col telefono. Al ritorno richiamo breve. Solo chi ha il ruolo vede l’azione privata. Scopri, leva e cassa funzionano una volta. Non registrare la fase musicale. |
| Q5 | Da Piazza apri Impostazioni. Cambia durata, movimento e volume. Prova Annulla, Applica, riapertura, Ripristina e uscita con Esc. Prova una partita singola e ritorna alla Home. | Annulla non salva, Applica conserva le scelte, Ripristina aggiorna i controlli. Navigazione da tastiera e indicatore del focus utilizzabili. Nessuna interferenza col salvataggio della serata. |

## Consegna

Scrivi `turni/QA-T02-C-esito.md` col [modello](Modello.md) e solo prove utili in `turni/prove-QA-T02-C/`. Per ogni ID indica ambiente, effettivo o emulato, passi, atteso, osservato e stato (superato, fallito, non eseguito). Per un difetto ripeti una sola volta e annota frequenza e gravità. Ferma il singolo caso se rischia di toccare dati della festa. Nessun intervento correttivo in questo turno.

Segnala prima i blocchi di partita e la perdita di input. Assegna problemi di motore a Neon e di interfaccia a Codex. Aggiorna [STATO.md](../STATO.md) per ultimo. T04 resta a Codex. Il test di comprensione con persone e il collaudo T07 su dispositivi veri restano separati.
