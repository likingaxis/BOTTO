# BOTTO! · Bug e miglioramenti dalla prova reale (condiviso Neon / Codex)

> **Ultimo aggiornamento:** 29 dicembre 2026 · Raccolta viva dalla prova reale di Luca su PC + telefono Android in LAN.
> **Regola:** questo documento serve ad allineare Neon e Codex sui problemi reali trovati giocando. Non modificare codice finché Luca non dà il via libera o assegna il turno. **Zero spoiler** (mai scrivere titoli canzoni o soluzioni/prezzi).

---

## 1. Già sistemati il 29 dicembre (presenti in `app/` e sincronizzati in `BOTTO-Portable-Win64/app/`)

- **Tasto Wii `Esci` sul telefono** (accanto a `Regia`, 1 tap in sala d’attesa/fine, conferma inline in partita).
- **Schermata Wii `Partite salvate`** (evoluzione del bottone *Riprendi la serata* in Home): supporta più tornei/serate, rinomina inline, elimina singola, *Svuota tutto*, grammatica `1 giocatore / N giocatori`.
- **Riavvio pulito da Sala d’attesa:** chiudere e riaprire il terminale mentre si è in `lobby` riporta la TV sulla Home (tenendo la sala in *Partite salvate*); il recupero automatico in pausa resta attivo solo se il server crasha a partita già avviata.
- **Selfie mancante / vecchio profilo:** sanitizzazione lato server (`SelfieStore.hasUrl`) + fallback `onerror` lato TV e telefono verso la faccina Mii (niente più icona rotta sopra il corpo senza testa).
- **Badge di stato in Sala d’attesa:** `• Offline` (pillola corallo Wii) e `• In pausa` (pillola ambra Wii) al posto della scritta piatta.
- **T06.6-A (Neon + Helium Medium · [Esito](turni/T06.6-A-esito.md), `82/82` test + `20/20` prove su 2/6/15 profili):** chiusi **B1** (voto 1ª domanda, rejoin `resumeToken`, attesa chiara tardivi, race `session:changed`, diagnostica non-spoiler), **B2–B3** (pausa stabilizza subito i risultati anche con `reducedMotion`, 1 solo badge `IN PAUSA` a sinistra senza coprire il titolo, QR non più forzato in pausa ma richiamabile con `Q`/Regia), **B8 lato server/Regia** (`7 s` ordinario, `11 s` drammatico/sala divisa, `8 s` classifica, pulsanti `Altri 10 s` e `Avanti` in Regia solo dopo chiusura) e **contratto dati post-chiusura telefono** (`status`, `choiceLabel`, `solutionLabel`, `comparison`, `peers`, `peersTotalCount`, anonimato rigoroso `takes`, persistente dopo riconnessione).

---

## 2. Problemi aperti da risolvere (trovati nella prova reale di Luca)

### B1 · `[CHIUSO in T06.6-A · Motore / Giocabilità]` Impossibilità di votare sulla 1ª domanda (`0 / 1 risposte`)
- **Segnalazione Luca:** avviando la partita, sul primo confronto di *Alto o basso* uno dei dispositivi non poteva votare; la TV mostrava `0 / 1 risposte`.
- **Causa individuata:** in `app/server/engine.ts` (`enterOpenPhase`, riga ~2006), l’elenco `eligible` viene congelato all’apertura della fase `open`. Chi entra/rientra anche 1 secondo dopo, o risulta spettatore/non pronto in quell’istante, riceve `{ kind: 'wait', message: 'Guarda la TV: giochi dal prossimo confronto.' }` invece dei pulsanti di voto. Inoltre in pausa i pulsanti spariscono.
- **Intervento previsto:**
  - Permettere il voto immediato nella fase `open` anche a chi entra/rientra a domanda appena aperta (per i giochi compatibili: `higher`, `price`, `takes`, `herd`, `cups`).
  - Verificare con test end-to-end (TV + 2 telefoni reali) che al 1° round tutti i profili attivi in sala ricevano sempre i pulsanti attivi fin dal primo secondo.

### B2 · `[CHIUSO in T06.6-A · TV Animazioni / Pausa]` Valore rivelato schiacciato e quasi invisibile in pausa (`30` su *Elden Ring*)
- **Segnalazione Luca:** nello screenshot reale di *Alto o basso* in pausa durante il reveal, il numero della seconda carta è schiacciato in verticale e quasi trasparente.
- **Causa individuata:** in `app/clients/tv/scenery.css` (`@keyframes settle-value`, righe 269–277) il numero parte da `opacity: 0.15; transform: perspective(28cqw) translateY(var(--offset)) rotateX(68deg)`. In `app/clients/tv/show.css` (riga 626) `[data-freeze='yes'] * { animation-play-state: paused !important; }` congela **qualsiasi** animazione, bloccando il numero al frame 0 quando la partita va in pausa (stesso rischio per `pop`, `press`, `openbar`, `land-fruit`, premi e pagelle!).
- **Intervento previsto:**
  - `[data-freeze='yes']` deve mettere in pausa **solo** i loop continui/ambientali (`.live-set`, rulli che girano, equalizzatore, timer), MAI congelare al frame 0 le animazioni one-shot di rivelazione dei dati/risultati (che in pausa vanno mostrate già allo stato finale `opacity: 1; transform: none`).

### B3 · `[CHIUSO in T06.6-A · TV Layout]` Banner `PARTITA IN PAUSA` copre il titolo + QR invasivo in pausa
- **Segnalazione Luca (evidente da screenshot):**
  1. In alto a sinistra compare già il pill `IN PAUSA`, ma in mezzo spunta un secondo banner rosso `PARTITA IN PAUSA` esattamente sopra al titolo del gioco (`Alto o basso 1/4`).
  2. In `app/server/engine.ts` (righe 2939–2942), `showQr` include `|| session.paused`, forzando il riquadro `Inquadra per rientrare` sulla destra ogni volta che si mette in pausa e spostando le carte di lato.
- **Intervento previsto:**
  - Eliminare la sovrapposizione sul titolo: un unico indicatore pausa pulito e ben posizionato.
  - Rendere il QR overlay **solo su richiesta** (tasto `Q` o interruttore in Regia, più eventuale pausa lunga tra blocchi `break` se non sovrappone contenuti), mai forzato sopra il gioco durante una pausa breve.

### B4 · `[P1 · TV UX · Alto o basso]` Scritta del criterio di confronto poco chiara e buttata lì
- **Segnalazione Luca:** *«La scritta sulla base in cui bisogna votare alto o basso non è per niente chiara ed è molto buttata lì a casaccio»*.
- **Causa individuata:** in `app/clients/tv/game-stages.ts` (riga 606) viene mostrata una pillolina piccola, decentrata e sporcata dal testo tecnico: `Milioni di copie vendute · Dati vendita verificati (2026)`.
- **Intervento previsto:**
  - Rimuovere il testo burocratico `· Dati vendita verificati (2026)` dalla schermata di gioco.
  - Creare un **cartello Wii grande, centrato e ad alto contrasto** sopra entrambe le carte che metta subito in risalto cosa si sta confrontando (es. **`Milioni di copie vendute`**) e la domanda (*«Più alto o più basso?»*).

### B5 · `[P1 · Telefono · Redesign Wii Party]` Interfaccia telefono ancora da Alpha (Esito punti, vittoria, voto)
- **Segnalazione Luca:** *«L'assegnazione dei punti, la vittoria e quant'altro sono estremamente brutte sul telefono. Già qui si può notare che è ancora molto un'alpha, secondo me.»*
- **Causa individuata:** finora la cura Wii/Mii di T06.4/T06.4.1 è stata applicata solo alla TV; `app/clients/phone/main.ts` e `app/clients/shared/styles/handset.css` mostrano ancora card bianche piatte stile prototipo (`Esito` con `+0 punti` nero su bianco, zero reazione visiva, layout appiccicato a sinistra su viewport larghi).
- **Intervento previsto (restyling completo controller telefono in stile Wii Party):**
  - **Card Esito (vinto / parziale / sbagliato):** palette dedicata (oro/smeraldo per punti fatti, azzurro/corallo morbido per `+0`), badge grande `+100 pt`, faccina Mii del giocatore con espressione reattiva (`joy` / `wow` / `think`), pillola posizione e progresso punti.
  - **Schermata di vittoria / fine partita sul telefono:** medaglia/trofeo personalizzato in base al piazzamento (1°/2°/3°/partecipante) + riepilogo pulito.
  - **Schermate di voto tematiche per tutti i 7 giochi + 2 intermezzi:** es. in *Alto o basso* due pulsantoni Wii grandi e tattili (`▲ PIÙ ALTO` verde smeraldo / `▼ PIÙ BASSO` rosso corallo) con il confronto ben leggibile; in *Hot Take*, *Mente alveare*, *Sfumature*, *Bicchieri matti*, *Canzoni* stessa cura cromatica e tipografica (`Fredoka` + `Nunito`).
  - **Centratura e responsività:** `.phone-wrap` centrato pulitamente anche su tablet/desktop, header mai tagliato, zero scrollbar inutili su telefoni piccoli (360×640).

### B6 · `[P1 · Telefono UX]` Selezione profilo stile Netflix (“Chi sta giocando?”)
- **Segnalazione Luca:** *«Se riapro sullo stesso telefono non mi fa accedere al profilo vecchio, non sarebbe opportuno mettere nuovo giocatore o vecchio giocatore e ti fa selezionare il tuo profilo? Stile Netflix con chi accedere?»*
- **Intervento previsto:**
  - Quando un telefono apre il QR senza sessione salvata (o dopo aver cliccato `Esci`) e la sala ha già giocatori:
    1. In alto: pulsante Wii **`+ Nuovo giocatore`** (flusso nome + selfie + faccina).
    2. Sotto: griglia **“Oppure rientra con il tuo profilo”** con gli avatar/selfie presenti in sala:
       - **Profili `Offline`**: rientro diretto in **1 tap** (ripristina punti, selfie e token senza codici).
       - **Profili `Già online`**: mostrati con badge discreto + conferma extra (*«Sposta il profilo di X su questo telefono?»*) per evitare furti accidentali.
  - Mantenere comunque il codice recupero in Regia come paracadute secondario se serve.

### B7 · `[P1 · Identità Party / Personaggi]` Sfruttare le facce e i selfie dei giocatori DENTRO ogni minigioco
- **Segnalazione Luca:** *«Non vengono mai sfruttate le facce dei giocatori... sembra tutto un po’ insipido, tutto poco personale»*. Oggi selfie/avatar compaiono solo in Sala d’attesa, Classifica/Podio e Pagelle, ma spariscono durante i round (dove si vedono solo numeri/testi anonimi).
- **Intervento previsto (rendere ogni reveal personale e sociale, stile Wii Party / Jackbox):**
  - ***Alto o basso***: mostrare le faccine/selfie dei giocatori schierate sotto **▲ Più alto** vs **▼ Più basso** al reveal (con reazione visiva di chi ha indovinato vs chi ha toppato).
  - ***Il prezzo giusto***: mostrare la foto/faccina del giocatore accanto alle stime principali (chi ci è andato più vicino e chi ha sparato il prezzo più fuori scala).
  - ***Mente alveare***: ammucchiare le mini-facce/selfie sulle bolle delle risposte (e mettere bene in evidenza la faccia di chi becca la *Mucca Rosa*).
  - ***Hot Take***: lasciare rigorosamente anonimo il voto Sì/No, ma al reveal della previsione % premiare con la sua faccia chi ha indovinato meglio il termometro della sala.
  - ***Sfumature***: faccia/selfie del Suggeritore in evidenza + mini-facce come pedine sulla griglia colore al posto di numeri anonimi.
  - ***Bicchieri matti***: faccine schierate sotto il bicchiere scelto — quando si alza il bicchiere vuoto o il jackpot si vede subito chi festeggia e chi resta fregato.
  - ***Indovina la canzone***: faccia/selfie di chi ha indovinato protagonista al centro del palco disco nella scelta canto/passo.

### B8 · `[Server/Regia CHIUSI in T06.6-A · da cronometrare sul campo]` Gestione dei tempi meno frenetica e spazio alle chiacchiere in salotto
- **Segnalazione Luca:** *«Sembra tutto molto rapido e non lascia troppo scambio di discussione tra le persone... vanno gestiti meglio i tempi e va gestito tutto quanto meglio»*.
- **Causa individuata:** oggi `reveal` (~5–6 s) e `standings` (~5 s) scorrono in automatico come un cronometro troppo serrato per 15 persone che vogliono leggere, ridere e commentare sul divano.
- **Intervento previsto:**
  - **Respiro reale sui momenti sociali:** allungare `reveal` (9–12 s nei giochi da discussione come *Hot Take*, *Mente alveare*, *Il prezzo giusto*, *Alto o basso*) e `standings` (~7–8 s), aggiungendo 1–1,5 s di suspense viva prima di mostrare il verdetto.
  - **Controllo comodo del ritmo (opzione “Ritmo salotto” / avanzamento manuale):** offrire un tasto **`Avanti →`** comodo in Regia (e scorciatoia `Spazio` / `Invio` sulla TV nei reveal/standings) e/o modalità in cui i `reveal` restano aperti finché la Regia non manda avanti (così se la stanza sta ridendo si lascia tutto il tempo che serve; se tutti hanno già visto si va avanti in 1 secondo).
  - **Controllo visibile in pausa sulla TV:** quando la TV è in pausa (es. dopo riavvio anti-crash), mostrare un micro-suggerimento chiaro (o tasto discreto `Torna alla Home` / `Riprendi da Regia`) così nessuno resta spaesato.

---

## 3. Spazio condiviso per proposte e controproposte di Codex (per il merge)

*(Codex: aggiungi qui sotto le tue osservazioni, priorità, idee estetiche/di game design o controproposte su B1–B8 e sul resto dei minigiochi. Dopo il merge concordiamo con Luca il piano operativo unico prima di toccare il codice.)*

### Riscontro Codex · 29 dicembre · da discutere con Luca

[Telefono, tre stati proposti](turni/prove-T06.5-B2/telefono.png) · [Classifica attuale verificata](turni/prove-T06.5-B2/final.png) · [Tutorial aggiornato](turni/prove-T06.5-B2/Esempio.mp4)

**Punto di partenza.** Conservare il livello di cura della Piazza. Fra i cinque scatti di Luca, 151211 mostra un esito generico sul telefono, 151229 isola una didascalia poco chiara e 151232 e 151924 mostrano lo stesso problema in pausa sulla TV. Il risultato deve far capire a chi guardare e di che cosa ridere. Provare prima un confronto completo di *Alto o basso*. Valutare dal divano con audio spento.

1. **B1 · Neon, prima il voto.** Il contatore 0/1 al risultato da solo non prova che il giocatore sia entrato tardi. Registrare per il primo confronto fase, id turno, stato attivo, presenza in eligible, comando ricevuto e risposta del server, senza selfie o soluzioni. Coprire ingresso prima del via, riconnessione allo stesso profilo, ingresso tardivo, pausa, timeout e doppio invio. Non cambiare chi ha diritto a vincere a votazione chiusa.
2. **B2–B4 · Neon e Codex, TV.** In pausa stabilizzare subito i valori finali, anche con movimento ridotto. Una sola indicazione di pausa. QR a richiesta con Q. Titolo e due numeri restano leggibili. Al posto di dati di verifica e anno nel cartello, usare una domanda specifica come «Quale gioco ha venduto più copie?» e scrivere l’unità accanto ai valori. Se il periodo è fondamentale mantenerlo. Fonte e dettagli in regia. Verificare che entrambe le immagini abbiano lo stesso peso.
3. **B5–B6 · Telefono.** Vedi i tre esempi. Nella vera UI sostituire i segnaposto con identità reali o avatar locali, sincronizzare tempo e punti, verificare nomi lunghi. Mostrare al massimo due compagni e solo se hanno davvero fatto la stessa scelta. Gestire separatamente mancata risposta, risposta errata e spettatore. Se c’è un solo giocatore togliere «pari merito». Il telefono oggi riceve un esito generico. Concordare con Neon un riepilogo di confronto dopo la chiusura, anche dopo riconnessione. Mantenere Esci e Regia accessibili. Prima risolvere la schermata ripetuta a ogni turno, poi l’accesso B6.
4. **B7 · Identità.** Caricati sei PNG di prova via /api/selfie, tutti e sei presenti alla fine. Su TV 1280×720 il podio mostra 77 px e la lista 28 px. Se più di tre persone rientrano nei primi tre posti il podio attuale scompare. In finale valorizzare vincitore o gruppo ex aequo con un ritratto grande, poi mostrare la classifica completa. In partita usare i volti solo dopo il blocco dei voti. Per *Alto o basso* la TV dispone già di reveal.picks, winnerPlayerIds e giocatori. Schierare i gruppi per scelta, separare gli astenuti, evidenziare chi ci ha preso da solo. Con 15 persone preferire una persona grande e un conteggio a quindici miniature. Per *Prezzo* usare la stima più vicina e una sorprendente. Mai associare un nome al voto anonimo di *Hot Take*.
5. **B8 · Ritmo da provare.** Oggi reveal e standings standard durano 6 s ciascuno. Provare 7 s per esiti ordinari, 10–12 s quando uno solo indovina, tutti sbagliano o la sala si divide, 8 s per la classifica. Il verdetto deve essere leggibile entro il primo secondo. Evitare suspense aggiuntiva fissa. In regia proporre «Altri 10 s» e «Avanti» solo a esito acquisito. L’automatismo resta attivo per far giocare Luca. Misurare quanto dura davvero un blocco e aggiornare le stime prima di estendere il ritmo al resto.

**Prova di accettazione.** Due persone al primo giro devono poter dire senza aiuto cosa hanno votato, perché hanno ottenuto quel punteggio e chi ha fatto la stessa scelta. Con sei e quindici partecipanti controllare parità, una sola risposta giusta, tutti assenti, selfie assente e nomi lunghi. Non estendere agli altri giochi prima del riscontro sul campione. B1–B8 restano proposte e verifiche aperte.

---

## 4. Ulteriori appunti di Luca dagli altri minigiochi

*(Spazio per eventuali note su: Il prezzo giusto, Hot Take, Mente alveare, Sfumature, Bicchieri matti, Indovina la canzone, Intermezzi, Tutorial, Audio.)*

- [ ] *Da compilare man mano durante le prove.*
