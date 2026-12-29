# R08 · Esito lotto editoriale *Mente alveare* (`herd`) e *Hot Take Anonimi* (`takes`)

Data: `2026-12-28`  
File dati: [R08-herd-takes.json](../ricerca/editorial/R08-herd-takes.json)

## Riepilogo rapido

- **Mente alveare (`herd`):** **24** nuove domande (`herd-r08-01`..`24`), alternate tra **`12` `gregge`** (indici dispari) e **`12` `gemello`** (indici pari).
- **Hot Take Anonimi (`takes`):** **25** nuove affermazioni di riserva (`takes-r08-01`..`25`), tutte con `isGuestSubmitted: false`.
- **Nessun duplicato rispetto a R04:** confrontato con [R04-herd-takes.json](../ricerca/editorial/R04-herd-takes.json); tutti i temi, prompt e statement sono inediti (es. escluso "oggetti che spariscono in casa", già coperto in `herd-r04-17`, e sostituito con il cassetto del caos, gli oggetti prestati agli amici e i regali riciclati).
- **Scope rispettato:** creati soltanto `BOTTO/ricerca/editorial/R08-herd-takes.json` e `BOTTO/turni/R08-esito.md`.

## Criteri editoriali e tecnici

- **Target:** festa di Capodanno tra ~15 amici adulti in Italia; ritmo veloce, spunti ironici e immediati da divano.
- **Sicurezza e tono:** zero dati personali, zero riferimenti a persone reali, zero offese o argomenti divisivi sensibili.
- **Bilanciamento `herd`:**
  - `gregge` (12 domande): scuse per disdire all'ultimo, cassetto del caos, drammi da vacanza di gruppo, piatti da frigo vuoto, frasi del cameriere, prima cosa in hotel/Airbnb, rimpianti da chat, errori del DJ improvvisato, dibattiti nazionali da processo, regali riciclati, cose inutili in valigia, bugie innocenti.
  - `gemello` (12 domande): cattivi di film/cartoni, cartoni dell'infanzia, piccoli vizi quotidiani, oggetti prestati che non tornano, canzoni italiane da karaoke, cocktail, mestieri sognati da bambini, serie TV conosciute da tutti, feste/ricorrenze ansiogene, odori delle vacanze/infanzia, dolci tipici italiani, oggetti che ti fanno sentire adulto.
- **Mappe `synonyms` (`herd`):**
  - Tutte le chiavi e tutti i valori rispettano `normalizeHerdWord` (NFKD senza accenti, minuscolo, apostrofi/punteggiatura convertiti in spazio, spazi compressi).
  - Risoluzione rigorosamente a **1 passaggio**: nessuna catena `A → B → C` e nessun ciclo.
- **Copertura tematica `takes` (25 riserve):**
  - Festività e Capodanno (`01`, `14`, `21`), ristoranti e cibo (`02`, `09`, `15`, `16`, `22`), abitudini da casa e quotidiane (`03`, `08`, `10`, `23`, `25`), vacanze di gruppo (`04`, `12`, `18`), social e chat (`05`, `11`, `17`, `20`, `24`), appuntamenti (`06`), cinema e serie TV (`07`, `13`, `19`).
  - Pensate per spaccare la stanza tra il 30% e il 70% e dare pepe sia al voto anonimo sia alla stima percentuale.

## Validazione tecnica

- Eseguito controllo automatico con Node.js su schema, conteggi, alternanza `gregge`/`gemello`, assenza di duplicati con `R04-herd-takes.json`, conformità `normalizeHerdWord` su tutte le chiavi/valori di `synonyms` e assenza di catene o self-loop.
