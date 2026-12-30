# BOTTO! · Inizia qui

**Revisione 0.6 · 29 dicembre 2026**

Verificare sempre [STATO.md](STATO.md) per il turno attivo. Questa cartella è il progetto condiviso. L’archivio completo rimane nella cartella superiore. I riferimenti necessari ai turni sono inclusi qui.

[Guida rapida T10-C e prompt](T10-C-GUIDA.md)

**Prossimo passo · T10-C** · Leggere la [Design Bible](BOTTO-DESIGN-BIBLE.md), il [rapporto T10-B.1](turni/T10-B.1-esito.md), il [piano T10-C](ROADMAP-T10.md) e la [ripartizione](PIANO.md). Guardare i [due giri TV e telefono](turni/prove-T10-B.1/index.html).

## Per Luca

Per le responsabilità attuali vedi il [piano](PIANO.md). I dati passano tramite file. Per avviare il gioco leggi la [guida](GUIDA-SERATA.md). L’ora completa e le estensioni richiedono ulteriore sviluppo e prove.

## Per chi prende il turno

1. Leggere lo [stato](STATO.md) e il rapporto collegato. Riprendere dalla riga attiva e proseguire nell’ordine del [piano](PIANO.md).
2. Applicare le [istruzioni di progetto](AGENTS.md), la [Design Bible](BOTTO-DESIGN-BIBLE.md) e la scheda pertinente. Non è necessario ricostruire la chat.
3. Scrivere il codice in `app/`. Usare `riferimenti/` come materiale di studio e tenere le soluzioni e i file privati fuori dalla distribuzione pubblica.
4. Scrivere un [rapporto](turni/Modello.md) distinto e aggiornare lo stato solo dopo le prove.

## Decisioni che sostituiscono le bozze precedenti

- La piazza a canali resta. Tutti i giochi parlano la stessa lingua visiva. Il televisore azzurro e gli oggetti principali sono in 3D. Una scena rifinita per prima, poi gli altri giochi funzionanti sulla base condivisa.
- Il selfie è l’opzione in evidenza. In alternativa si sceglie una faccina. Valorizzare i volti negli esiti pubblici, nel podio e nelle pagelle. Telefono essenziale e vibrazione facoltativa.
- «Serata» oppure «Un gioco solo». Le persone possono entrare, rientrare o smettere. La regia accompagna Luca mentre gioca. Nessun sistema di puntate da imparare. Gli eventi automatici richiedono al massimo una scelta semplice.
- Da collaudare la classifica dopo il minigioco, richiamo breve se cambia il primo posto, un bonus di rientro e [La slot delle bande](docs/Intermezzi.md), già predefinita. Le Casse restano disponibili come alternativa. I valori esatti non sono vincolanti.
- Un solo eseguibile da aprire sul PC Windows della festa, rete locale anche senza Internet. Le prove a 4K e su telefoni reali restano da svolgere.

| Per quale lavoro | Documento |
| --- | --- |
| Avvicendamento, responsabilità e gestione del budget | [Piano a turni](PIANO.md) |
| Esperienza concordata e lettura delle sette immagini di stile | [Guida visiva](docs/Stile.md) |
| Home, impostazioni, QR, partita, telefono e regia | [Schermate](docs/Schermate.md) · [Anteprima PC](riferimenti/prototipi/Menu-UI.html) |
| Architettura, partita singola, regia, classifica, ripristino | [Documento tecnico](docs/Documento-tecnico.md) |
| Intermezzo scelto per la Serata | [La slot delle bande](docs/Intermezzi.md) |
| Regole, punteggi, eccezioni e test | [Sette giochi e due intermezzi](docs/Minigiochi.md) |
| Specialisti, formati di consegna, voce e audio | [Incarichi](docs/Incarichi.md) |
| Interfacce operative | [Contratti TypeScript](app/shared/contracts.ts) |
| Prototipo precedente con interazioni simulate | [Piazza 04](riferimenti/prototipi/Piazza-04.html) |

La revisione 0.5 prevale sulle bozze storiche. STATO registra il progresso. Il piano assegna l’autore. In caso di dubbio estetico prevale la [Design Bible](BOTTO-DESIGN-BIBLE.md), per il funzionamento valgono le schede e i contratti. Annotare divergenze prima di cambiare interfacce usate da altri.
