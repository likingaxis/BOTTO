# BOTTO! · Piano a turni · 0.6

29 dicembre 2026 · Festa del 31 dicembre. Lo [stato](STATO.md) dice chi lavora adesso. Il [rapporto T02-A](turni/T02-A-esito.md) assegna i difetti A1–A6. La [galleria](turni/prove-T02-A/index.html) documenta la bozza. Questo piano sostituisce le vecchie stime dei turni, conservate nello [storico](turni/PIANO-pre-T02-A.md).

## Prossimo turno · T11

[Guida operativa e ultimo campione](T10-C-GUIDA.md).

[Secondo giro di Alto o basso](turni/T10-B.1-esito.md) concluso su app. Confrontare i [due filmati](turni/prove-T10-B.1/index.html) e seguire il [piano per ciascun gioco](ROADMAP-T10.md). [Prezzo completato](turni/T10-C1-esito.md). [C2 completato](turni/T10-C2-esito.md). [C3 completato](turni/T10-C3-esito.md). [C4 completato](turni/T10-C4-esito.md). [C5 completato](turni/T10-C5-esito.md). [T10-D in app](turni/T10-D-esito.md). [T10-E completato](turni/T10-E-esito.md). Proseguire con T11, candidato portatile separato e prova generale. Tenere separati i collaudi fisici. Conservare T07 e T09 fino a T11.

## Mandato storico · T10-B.1

Leggere la [Design Bible](BOTTO-DESIGN-BIBLE.md) e il [piano A–G](ROADMAP-T10.md#t10-b1). [T10-A](turni/T10-A-esito.md) e [T10-B](turni/T10-B-esito.md) sono conclusi. Prima di Rullino e Disegno correggere e mostrare il secondo giro di Alto o basso. I rapporti preesistenti descrivono le versioni provate.

| Lavoro | Responsabilità |
|---|---|
| Direzione e campione | Codex cura gerarchia, UI, asset principali, animazioni, testi, voce B di prova, ritmo, confronto con il video e verifica finale. |
| Logica e integrazione | Se Luca avvia Neon, assegnargli catalogo ed eventi, persistenza del colore, fase pubblica prima della soluzione, tempi condivisi, prove di compatibilità e simulazioni. Documentare esattamente i file in carico. |
| Prove ripetitive | Neon può affidarle a Helium Medium su Antigravity. Richiedere filmati, log, scatti omogenei e condizioni di riproduzione, senza dati personali. |
| Se lavora un solo agente | Procedere nell'ordine A–G anche sul motore, entro il mandato ricevuto. Un solo autore per file. Preservare T07 e T09 fino a T11. |

Prima di lavorare in parallelo registrare chi scrive i contratti condivisi e i valori pubblici e privati di ogni fase. Non anticipare il risultato sul telefono mentre la TV mostra i gruppi. Per una consegna UI usare il [modello di rapporto](turni/Modello.md) e indicare dove lo stesso difetto era presente altrove.

### Archivio delle istruzioni dopo T09

[Audit T10.0](turni/T10.0-esito.md) · [Roadmap T10–T11](ROADMAP-T10.md). Questa sequenza sostituisce le assegnazioni storiche qui sotto.

**Per Codex.** Se Neon sta eseguendo A, iniziare T10-B su TV, telefono e asset. Altrimenti risolvere prima il difetto riprodotto in T10-A1 e proseguire con A2/A3. Conservare i portatili. Portare il campione a un giro completo prima di estendere il lavoro. T10-C/D/E e T11 seguono il piano aggiornato.

**Prompt facoltativo per Neon, solo se Luca lo avvia.**

> Leggi STATO.md, turni/T10.0-esito.md e la sezione T10-A di ROADMAP-T10.md. Prendi in carico A1–A3 lato dati, strumenti, motore e QA. Riproduci prima controllo-personali.mjs. Verifica gli incrementi e le immagini via HTTP, correggi la misura delle durate e dei duplicati, copri song separatamente da cards e controlla i casi sociali di Rullino. Helium Medium può produrre le prove mancanti. Lascia clients e assets a Codex, concorda modifiche ai contratti condivisi, non rigenerare T07/T09. Registra esito e limiti in turni/T10-A-esito.md e aggiorna STATO.

## Archivio · mandato Neon T06.6-B → T09 concluso

> Leggi STATO.md, PIANO.md e ROADMAP.md. T06.6-A è già concluso. Parti da T06.6-B e porta avanti in sequenza tutto il lavoro funzionale fino a T09 incluso, senza aspettare interventi di Codex tra le fasi. Sei responsabile anche di TV, telefono, Regia, contenuti, tutorial funzionanti, pacchetti e verifiche. Coordina Helium Medium per ricerca e QA. Per T08 segui docs/Espansioni.md e realizza i cinque giochi nell’ordine indicato. Conserva una versione stabile dei sette. Registra esito e prossimo passo dopo ogni consegna. Se mancano materiali o dispositivi reali, documenta il limite e prosegui il lavoro indipendente. Fermati prima di T10 con galleria, tempi misurati e rapporto di consegna per Codex.
>
> **Continuità visiva.** Fin dal primo giro usa come riferimento la Piazza, il negozio e il tutorial del Prezzo giusto già approvati da Luca. Riusa i componenti e le animazioni di Codex che funzionano. Confronta ogni nuova schermata con quelle di riferimento prima di estenderla agli altri giochi. Segui i criteri nella ROADMAP anche per le versioni provvisorie.
>
> **Prove per T10.** Raccogli le prove durante ogni fase sulla build effettiva. Collega al rapporto gli scatti TV e telefono dello stesso turno, i filmati con audio e le istruzioni per riprodurre i problemi. A T09 consegna a Codex un indice unico aggiornato.

**Ordine storico T06–T09** · Questa assegnazione sostituisce le precedenti indicazioni di passare a Codex dopo T06.6-A, comprese quelle nei rapporti storici. Ogni turno lascia un punto di ripresa. Per le regole dettagliate seguire [ROADMAP.md](ROADMAP.md) e [le schede dei nuovi giochi](docs/Espansioni.md).

## Cosa c’è già

T00 ha definito il gioco. T01 di Neon ha consegnato la base operativa e anticipato gran parte dei vecchi T03 e T05. Sette giochi, slot, Casse, profili, regia, salvataggi, pacchetti locali e launcher esistono. Le ricerche R01–R08 sono concluse. La prova tecnica non equivale al collaudo della serata o all’approvazione dello stile.

## Ordine di lavoro

Dal 29 dicembre seguire la [roadmap condivisa](ROADMAP.md) per i dettagli e i criteri di chiusura.

| Turno | Responsabile | Obiettivo ed esito necessario |
| --- | --- | --- |
| T02-A · concluso | Codex | Revisione, sintomi riproducibili, misure, percorso critico, immagini e piano. Nessun intervento sulla build. |
| T02-B · concluso | **Codex** | [Esito del Prezzo in 3D](turni/T02-B-esito.md) · [Confronto](turni/prove-T02-B/index.html). Scena vera, televisore azzurro, espositore, icona e una stima mobile. Giocare sino all’esito con 15 profili. Mostrare sorgenti, prima/dopo, vista di lato e ingresso in movimento a Luca prima di replicare lo stile. |
| T02-B.1 · concluso | Codex | [Esito](turni/T02-B.1-esito.md) · [Tre loghi, targa e confronto](turni/prove-T02-B.1/index.html). Logo A · Cartellino approvato da Luca. |
| T02-C · concluso | Codex | [Esito](turni/T02-C-esito.md) · [Galleria](turni/prove-T02-C/index.html). Home, Piazza, sala 15–18, impostazioni, controller, Regia e nove schede. A2, A3 sala e A5 integrate con T03. 65/65 test. |
| T03 · concluso (anticipato) | Neon · Antigravity | [Esito T03](turni/T03-esito.md) · **A1 risolto**, gestione del tempo A4 (3 blocchi ~1 ora + `extend15`), durate intro A5, delta manche / idempotenza comandi live / audio pausa+muto / disconnessi A6. **54/54 test**, sonde `tempi.mjs` e `durata-ora.mjs` superate. |
| QA T02-C · concluso | Neon + Helium Medium | [Esito](turni/QA-T02-C-esito.md) · D1 a Neon e D2 a Codex. |
| T04 · implementato | Codex | [Esito](turni/T04-esito.md) · [Galleria](turni/prove-T04/index.html). D2, A3, scene, slot, bicchieri 3D e classifica. Restano due prove umane senza suggerimenti e il giudizio visivo di Luca. |
| T04.1 · implementato | Codex | [Esito](turni/T04.1-esito.md) · [Confronto](turni/prove-T04.1/index.html). Fondali, oggetti, slot, podio e telefono. |
| T05 · completato | Neon + Helium Medium | [Esito](turni/T05-esito.md). D1 chiuso, O1 e O2 implementati, riserve e pacchetto offline verificati localmente. Secondo PC da provare in T07. |
| T04.2 · completato dopo T05 | Codex | [Esito](turni/T04.2-esito.md) · [Anteprima](turni/prove-T04.2/index.html). Estrazione, mascotte, reazioni, classifica e nuovo pacchetto Windows. |
| T06 · implementato | Codex | [Esito](turni/T06-esito.md) · [Ripresa e ascolti](turni/prove-T06-C/index.html). Musica, effetti, mix e continuità del menu. Voce e battute accantonate su indicazione di Luca. |
| T06.1 · implementato | Codex | [Esito](turni/T06.1-esito.md) · [Dentro la partita](turni/prove-T06.1/index.html). Scene TV, aperture delle casse e risultati. |
| T06.2 · implementato | Codex | [Menu e personaggi](turni/T06.2-esito.md) · [Confronto](turni/prove-T06.2/index.html). |
| T06.3 · implementato | Codex | [Spettatori in Piazza](turni/T06.3-esito.md) · [Video](turni/prove-T06.3/Piazza.mp4). |
| QA T06–T06.3 · concluso | Neon + Helium Medium | [Esito](turni/QA-T06-esito.md) · [Galleria 37 scatti](turni/prove-QA-T06/galleria-attuale/index.html). 0 P0/P1; risolti 1 P2 e 2 P3 tecnici. |
| T06.4–T06.5-B2 · completati in app | Neon e Codex | [Tutorial Prezzo approvato](turni/T06.5-B2-esito.md). Portatile ancora da riallineare. |
| T06.6-A · concluso | Neon e Helium | [Esito e contratto post-chiusura](turni/T06.6-A-esito.md). |
| T06.6-B/C | Neon | Alto o basso, poi tutti e sette, profili, classifiche e intermezzi. |
| T06.6-D | Neon + Helium | Importazione e disponibilità dei contenuti, durate dei blocchi. |
| T06.7 | Neon | Tutorial e comandi veri. Audio facoltativo, mantenere il campione approvato. |
| T07 | Neon + Helium | Prima copia dei sette. Separare le prove fisiche con Luca. |
| T08-A/B/C/D/E | Neon + Helium | Indovina l’anno, Sfida Rullino, Un tratto di troppo, Indovina l’età, Fotogrammi. |
| T09 | Neon + Helium | Integrazione, regressione, estensioni, candidato e indice delle prove. |
| T10 | Codex | Revisione finale completa in modalità alta e nuova verifica della versione. |

## Regole di consegna

- Neon gestisce il codice e tutte le superfici sino a T09. Helium Medium svolge ricerca e controlli. Codex cura la rifinitura integrata a T10.
- Ogni turno parte dallo stato e dal rapporto precedente. Segnare la presa in carico, dichiarare percorsi modificati, scrivere un esito distinto in `turni/` dal [modello](turni/Modello.md) e aggiornare lo stato per ultimo. Un solo autore sui file condivisi alla volta.
- I contratti attivi sono in [app/shared](app/shared/contracts.ts). I documenti iniziali descrivono l’intento. Per gli scostamenti registrare cosa c’è, cosa manca e come provarlo. Conservare la compatibilità dei salvataggi.
- Per interventi sul codice usare `npm run check:all` e `npm run simulate -- --players 18` da `app/`. Preservare la copertura degli 82 test di T06.6-A, aggiungerne per i difetti e riprovare [la sonda](turni/prove-T02-A/tempi.mjs) sulla build aggiornata. Non mostrare titoli o soluzioni musicali. Nessun segreto, selfie reale o QR della rete nelle prove condivise.
- A1 è risolto. Ricontrollare l’audio sul PC effettivo prima della festa. In caso di tempi stretti dare precedenza a blocchi di partita, testi comprensibili, durata e collaudo. Ridurre effetti secondari e contenuti extra prima di sacrificare la prova reale. Il giro breve è il piano di riserva. Un’ora e le estensioni vanno misurate.
