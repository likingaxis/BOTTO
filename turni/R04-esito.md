# R04 · Esito pacchetto editoriale *Mente alveare* (`herd`) e *Hot Take Anonimi* (`takes`)

Data: `2026-12-28`  
File dati: [R04-herd-takes.json](../ricerca/editorial/R04-herd-takes.json)

## Riepilogo rapido

- **Mente alveare (`herd`):** **24** domande complete e pronte per la sala, alternate tra le due varianti come da scheda gioco (`12` `gregge` e `12` `gemello`).
- **Hot Take Anonimi (`takes`):** **20** affermazioni di riserva leggere e divisorie, tutte con `isGuestSubmitted: false`.
- **Compatibilità tecnica:** schema verificato rispetto a `HerdQuestionPrivate` (`app/games/herd/server.ts`), `TakesQuestionPrivate` (`app/games/takes/server.ts`) e `normalizeHerdWord` (`app/games/herd/public.ts`).
- **Scope rispettato:** nessun file in `STATO.md`, `app/`, `riferimenti/` o battute del presentatore è stato modificato.

## Criteri editoriali e di sicurezza

- **Contesto:** festa di Capodanno tra ~15 amici adulti in Italia, frasi brevi e leggibili rapidamente dal divano (TV e smartphone).
- **Sicurezza e neutralità:** nessun riferimento a persone reali, nessun dato personale, nessun argomento politico/sensibile o offensivo; tutti i contenuti sono originali, puliti e pronti all'uso.
- **Bilanciamento `herd`:**
  - `gregge` (12 domande con indici dispari `01, 03, …, 23`): spunto con forte convergenza culturale italiana (cenone, brindisi, buoni propositi, ritardi, oggetti smarriti, film di Natale, abitudini mattutine).
  - `gemello` (12 domande con indici pari `02, 04, …, 24`): categorie sufficientemente ampie per una sala da ~15 persone in cui la risposta più ovvia rischia il gruppo da 3+ (frazione `1/3`), premiando l'intuito sulla coppia esatta (frazione `1`).
- **Mappe `synonyms` (`herd`):**
  - Chiavi e valori già normalizzati secondo `normalizeHerdWord` (NFKD senza accenti, minuscolo, apostrofi convertiti in spazio, spazi compressi).
  - Risoluzione diretta a un solo passaggio (nessuna catena A→B→C), compatibile con `resolveCanonicalKey`.
  - Copertura mirata di articoli (`il`, `la`, `lo`, `l`, `un`, `una`, `i`, `le`, `gli`), singolari/plurali ovvi e sinonimi italiani immediati (es. `bici` → `bicicletta`, `auto` → `macchina`, `caricatore` → `caricabatterie`).
- **Temi `takes` (20 riserve):**
  - Cibo e tavola (`takes-r04-01`, `05`, `09`, `15`, `20`), messaggi vocali e tecnologia (`02`, `04`, `07`, `10`, `14`, `19`), abitudini e feste (`03`, `12`, `16`, `17`), cinema (`06`, `13`), viaggi (`08`, `11`, `18`).
  - Ogni affermazione è pensata per avere una spaccatura plausibile tra Sì e No, così da rendere divertente sia il voto anonimo sia la stima percentuale (0–100%).
  - `isGuestSubmitted: false` su tutte le voci, nel rispetto della regola che vieta di attribuire contenuti di riserva agli invitati.

## Prossima verifica consigliata in integrazione

- Validazione automatica JSON + controllo `normalizeHerdWord` (fatto sullo script di controllo post-scrittura) e caricamento opzionale nel provider contenuti di `app/server/engine.ts` quando verrà autorizzata la fase di integrazione.
