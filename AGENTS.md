# BOTTO! · Istruzioni di progetto

Prima di assumere un turno leggere [STATO](STATO.md), [PIANO](PIANO.md), la sezione attiva della [roadmap](ROADMAP-T10.md) e il rapporto collegato. Conservare il lavoro degli altri agenti. Se più persone lavorano insieme, assegnare un solo autore per file.

Per ogni modifica visibile, incluse voci, tempi e contenuti, applicare la [Design Bible](BOTTO-DESIGN-BIBLE.md). Leggere almeno i §§01, 15, 16 e le sezioni che riguardano il turno. Per il primo intervento su un gioco confrontare anche la sua riga al §13 e gli esempi pertinenti. La guida prevale sui vecchi mockup e sulle indicazioni estetiche storiche. Verificare sempre i dati effettivi nei [contratti](app/shared/contracts.ts).

- Prima di implementare indicare l'azione centrale, cosa appare sulla TV, cosa rimane privato e cosa deve poter fare chi rientra.
- Riprendere le scelte già concordate senza chiedere a Luca di ripeterle. Decidere in autonomia le rifiniture ordinarie. Non trasformare i valori di prova o gli esempi in requisiti universali.
- Per un nuovo feedback registrare l'effetto sul giocatore, la regola riutilizzabile e almeno un altro punto che potrebbe presentare lo stesso difetto. Correggerlo se rientra nel mandato, altrimenti inserirlo nel piano del turno pertinente.
- Lavorare nel sorgente `app/`. Preservare i portatili esistenti. Dopo modifiche di codice eseguire le prove mirate e `npm run check:all` da `app/`. Per la sola documentazione controllare collegamenti, coerenza degli incarichi e distinzione tra progetto e stato implementato.
- Consegnare [rapporto e prove](turni/Modello.md) aggiornando lo stato in base all'esito reale. Distinguere simulazioni da prove con persone. Non pubblicare materiale privato o con credenziali.
