# BOTTO! · Guida rapida per la serata di Capodanno (5 minuti prima)

**Pacchetto offline Windows.** In `BOTTO/BOTTO-Portable-Win64/` è disponibile la cartella portatile con runtime Node.js 24 incluso (nessuna installazione richiesta sul PC della festa). Dalla cartella di sviluppo `Avvia-BOTTO.bat` usa il runtime portatile se presente oppure Node.js 24 nel PATH. La prova sul secondo PC, TV 4K fisica, Wi-Fi della festa senza Internet e telefoni fisici è ancora da fare (T07).

**Quiz musicale.** La correzione di T03 è confermata. Due errori audio consecutivi hanno lasciato tutti e 15 i giocatori attivi nella prova. Verifica comunque l’audio sulla TV. Se il suono è incerto, disattiva il quiz in Impostazioni → Serata.

---

## 1. Preparazione sul PC collegato alla TV (1 volta sola)

1. Collega il PC alla TV (HDMI) e assicurati che PC e telefoni siano sullo **stesso Wi-Fi privato**.
2. **Solo la prima volta su questo PC:** fai doppio clic su `BOTTO/Configura-Firewall-BOTTO.bat` e accetta i permessi Amministratore (apre la porta TCP `3000` solo sul Wi-Fi privato).
3. Fai doppio clic su `BOTTO/Avvia-BOTTO.bat`:
   - Si apre una finestra terminale con gli indirizzi e il **Codice Regia a 6 cifre** (tienilo privato, non mostrarlo sulla TV!).
   - Si apre in automatico la schermata **TV** su `http://localhost:3000/tv`. Premi **F11** (oppure *Impostazioni → Schermo → Attiva / Esci*) per lo schermo intero.

## 2. Check rapido prima che arrivino gli amici (1 minuto)

1. Dalla Home premi **Attiva musica**. Dovresti sentire *Pausa pranzo*. In **Impostazioni → Audio** regola separatamente musica, effetti e quiz. Premi **Prova audio** per sentire il segnale di prova al volume del quiz. Premi **Applica** per salvare. Per lasciare la musica spenta durante la partita porta Musica a 0%. Il pulsante **Pausa musica** riguarda il menu. Dopo un ricaricamento fai clic nella finestra TV per riattivare l’audio. Durante il quiz il sottofondo e gli effetti si fermano anche per il canto e il voto.
2. In **Serata** scegli **Giro breve** o **Serata 1 ora (3 blocchi)**, poi giochi, intermezzo e numero di quesiti. Con tutti i giochi e 4 quesiti per manche i timer occupano circa 15 o 43 minuti. Aggiungi il tempo per entrare, parlare e fare eventuali pause extra.
3. Controlla **Rete e contenuti** e le 36 clip. Premi **Applica**. Per rivedere le regole usa **Come si gioca?** sulla Home.
4. Scegli **Serata** oppure **Un gioco solo** e una tessera in Piazza. Entra nella sala col QR. Sul tuo telefono apri **Regia** oppure `http://<IP-LAN>:3000/admin`. Abbina il codice privato di sei cifre. Raggiunto il minimo indicato sulla TV, premi **Avvia partita**.
5. Fra i blocchi puoi continuare o scegliere **+15 min · Un altro blocco** quando ci sono contenuti disponibili. Per gestire una persona tocca il suo nome in Regia.

## 3. Durante la festa

| Imprevisto | Soluzione immediata |
| --- | --- |
| **Un amico chiude il browser o cambia telefono** | In Regia (`/admin`) tocca il nome e poi **Recupero**. Comunica in privato il **codice a 4 cifre** valido 5 minuti. L’amico lo inserisce nella schermata di accesso per riprendere punti e selfie. |
| **Arriva qualcuno in ritardo a partita iniziata** | In Regia premi **Mostra QR sulla TV** (oppure **Pausa**, che mostra il QR in automatico). Se idoneo, ottiene il **+5** una sola volta con una risposta da almeno l’80% nella manche ordinaria di rientro. |
| **Qualcuno va in bagno o risponde al telefono** | Sul suo telefono preme **Faccio una pausa** (non blocca il timer) e poi **Rientro in gioco dal prossimo quesito**. |
| **Un duplicato/fantasma o un refuso nel nome** | In Regia usa **Rinomina** o **Rimuovi** accanto al giocatore. |
| **Contestazione simpatica sui punti** | In Regia usa **+5 pt / -5 pt** (tracciati nel registro SQLite). |
| **Hot Take ospite troppo spinto** | In Regia appare la lista anonima **Hot Take ospiti in coda**: premi **Scarta** prima che finisca sulla TV (nessuno saprà mai chi l'ha scritto). |
| **Si chiude per sbaglio il terminale / PC** | Rilancia `Avvia-BOTTO.bat`: la Serata riparte **automaticamente in pausa** con tutti i punti salvi, QR visibile sulla TV e backup SQLite rotativi in `BOTTO/app/data/backups/`. |
| **Volete chiudere prima del previsto** | In Regia premi **Finale alla prossima pausa**: al termine della manche passa al Gran Finale e alle Pagelle. |

## 4. Il giorno dopo

A fine Serata trovi il **Ricordo della Serata** (classifica finale + Pagelle in HTML offline) salvato automaticamente in:
`BOTTO/app/data/storico/`
Aprilo nel browser e fai uno screenshot (o manda il file) sul gruppo WhatsApp!
