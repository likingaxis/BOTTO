# R03 · Esito ricerca annunci (secondo lotto EUR) per *Il prezzo giusto* (`price`)

Data verifica: `2026-12-28`  
File dati: [R03.json](../ricerca/price/R03.json)

## Riepilogo rapido

- **Candidati EUR verificati direttamente sull'annuncio:** **12** (tutti su Subito.it, tutti oggetti distinti dai 8 di [R01.json](../ricerca/price/R01.json) e anche dai 3 esclusi in [R01-esito.md](./R01-esito.md)).
- **Copertura fasce di prezzo:** da `10,00 €` a `1.950,00 €`:
  - **Affari (5–25 €):** 3 annunci (`10 €`, `18 €`, `23 €`).
  - **Cifre medie sorprendenti (40–180 €):** 4 annunci (`55 €`, `91 €`, `110 €`, `140 €`).
  - **Richieste alte/assurde (250–1500+ €):** 5 annunci (`280 €`, `400 €`, `450 €`, `650 €`, `1.950 €`).
- **Riserve USD:** **0** (le fonti Reddit restano non accessibili senza CAPTCHA/blocco, come già rilevato in R01).
- **Pubblicazione nella build:** nessuna (nessuna modifica a `STATO.md`, `app/`, `R01.json` o altri file).
- **Stato foto:** `fotoUtilizzabile: null` per tutti i 12 candidati.

## Candidati in euro (Subito.it)

| ID | Oggetto | Prezzo | Fascia | Fonte |
| --- | --- | ---: | --- | --- |
| `price-r03-01` | Fontana di cioccolato Dmail (22 cm) | 10,00 € | Affare | [Annuncio](https://www.subito.it/elettrodomestici/fontana-di-cioccolato-dmail-torino-673245228.htm) |
| `price-r03-02` | Macchina per zucchero filato (cotton candy) | 18,00 € | Affare | [Annuncio](https://www.subito.it/elettrodomestici/macchina-per-lo-zucchero-filato-cotton-candy-genova-673288139.htm) |
| `price-r03-03` | Piastra waffle Ariete Party Time Mod. 187 rossa | 23,00 € | Affare | [Annuncio](https://www.subito.it/elettrodomestici/piastra-per-waffle-ariete-party-time-mod-187-us-catania-672464884.htm) |
| `price-r03-04` | Mangiadischi Wilco Pepito verde anni '70 | 55,00 € | Media sorprendente | [Annuncio](https://www.subito.it/hobby-collezionismo/mangiadischi-wilco-modello-pepito-verde-torino-673164190.htm) |
| `price-r03-05` | Polaroid Lightmixer 630 Program anni '80 | 91,00 € | Media sorprendente | [Annuncio](https://www.subito.it/fotografia/otocamera-polaroid-lightmixer630program-serie-600-latina-673249119.htm) |
| `price-r03-06` | Sveglia vintage a palette Rhythm (flip clock) | 110,00 € | Media sorprendente | [Annuncio](https://www.subito.it/hobby-collezionismo/orologio-a-palette-napoli-670420365.htm) |
| `price-r03-07` | Antico registratore di cassa meccanico Anker | 140,00 € | Media sorprendente | [Annuncio](https://www.subito.it/hobby-collezionismo/antico-registratore-di-cassa-parma-673171278.htm) |
| `price-r03-08` | Nintendo Game Boy verde DMG-01 + scatola + Wario Land | 280,00 € | Alta / collezionismo | [Annuncio](https://www.subito.it/videogiochi/nintendo-game-boy-verde-con-scatola-e-wario-land-verona-673287369.htm) |
| `price-r03-09` | Slot machine vintage anni '90 *Lucky Splash* (non funzionante) | 400,00 € | Alta / assurda | [Annuncio](https://www.subito.it/videogiochi/slot-machine-vintage-anni-90-lucky-splash-round-genova-673224327.htm) |
| `price-r03-10` | Statua pantera nera in ceramica 85 cm con cristalli | 450,00 € | Alta / kitsch | [Annuncio](https://www.subito.it/arredamento-casalinghi/statua-pantera-nera-85cm-artigianato-italiano-napoli-648680080.htm) |
| `price-r03-11` | Radio Cubo Brionvega TS 505 nera | 650,00 € | Alta / design | [Annuncio](https://www.subito.it/hobby-collezionismo/radio-cubo-brionvega-ts-505-milano-673093977.htm) |
| `price-r03-12` | Jukebox Seeburg SE-100 *Golden Jet* (1970) | 1.950,00 € | Alta / spettacolare | [Annuncio](https://www.subito.it/audio-video/jukebox-vintage-seeburg-se-100-golden-jet-pisa-673212586.htm) |

Ogni prezzo è stato verificato direttamente nella pagina HTML dell'annuncio Subito.it tramite i metadati strutturati Schema.org `Product` (`offers.price`, `offers.priceCurrency = EUR`, `availability = InStock`). Per `price-r03-11` (Brionvega TS 505) il prezzo è confermato anche testualmente nella descrizione (`Euro  650`).

### Altri annunci verificati ma esclusi dal lotto da 12

- **Lotti multipli scartati:** lotti di 5 giochi Pokémon / Game Boy Color (`190 €` e `50 €`), tenuti fuori per privilegiare oggetti singoli o set immediatamente leggibili come unità.
- **Doppioni di categoria evitati:** ulteriori fontane di cioccolato (`10 €`, `15 €`), macchine zucchero filato (`28 €`), piastre waffle (`18 €`, `38 €`), altri mangiadischi (`65 €`, `75 €`), altre Polaroid (`35 €`, `100 €`), altri flip clock (`135 €`, `230 €`), altre Brionvega (`230 €`, `300 €`), altre slot machine (`30 €`, `550 €`), altri jukebox (`1.900 €`, `3.000 €`), altri registratori di cassa (`129 €`, `3.300 €`), statua pantera più piccola (`250 €`).

## Fonti inaccessibili o non utilizzate

- **Reddit (`r/delusionalcraigslist`, `r/crackheadcraigslist`, `r/WTFgaragesale`):** come emerso in R01, accesso diretto bloccato da HTTP `403` / pagina CAPTCHA; non sono stati effettuati tentativi di aggiramento.
- **Richieste Python `urllib` su Subito.it:** restituivano HTTP `403` con User-Agent base, mentre le pagine HTML pubbliche hanno risposto normalmente HTTP `200` tramite `curl.exe` con intestazioni browser standard.
- **Vinted / altri mercatini:** non interrogati in questo turno avendo già ottenuto 12 candidati EUR completi e strutturati su Subito.it senza duplicati con R01.

## Cosa manca per l'uso offline

1. **Verifica visiva di ciascuna immagine (`urlFoto`):** controllare che nessuna foto contenga il prezzo richiesto, vecchi cartellini, watermark, volti, indirizzi, numeri di telefono o altri dati personali (attenzione particolare alle scatole di `price-r03-08` Game Boy e `price-r03-03` Ariete, e all'ambientazione domestica di `price-r03-10` pantera e `price-r03-12` jukebox).
2. **Verifica diritti/autorizzazioni:** confermare la liceità d'uso delle immagini nel pacchetto offline della festa o sostituire gli asset privi di permesso con fotografie proprie / autorizzate.
3. **Download e archiviazione locale neutra:** scaricare localmente le immagini approvate, ridimensionarle per la TV e rinominarle con identificativi neutri (senza nome oggetto o prezzo nel file), mantenendo separati i file di soluzione (`prezzoCentesimi`, `urlFonte`, `dataVerifica`) ed escludendo qualsiasi richiesta di rete durante la partita.
4. **Integrazione di entrambi i lotti (`R01` + `R03`):** con 8 + 12 = **20 candidati EUR totali** (`5 €` – `1.950 €`), dopo la verifica visiva sarà facile selezionare un mazzo bilanciato per più serate o manche con relative riserve.
