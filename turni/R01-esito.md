# R01 · Esito ricerca annunci per *Il prezzo giusto* (`price`)

Data verifica: `2026-12-28`  
File dati: [R01.json](../ricerca/price/R01.json)

## Riepilogo rapido

- **Candidati EUR verificati direttamente sull'annuncio:** **8** (tutti su Subito.it, tutti singoli oggetti comprensibili dal divano, fascia da `5 €` a `499 €`).
- **Riserve USD:** **0** (le fonti Reddit sono risultate bloccate senza accesso/CAPTCHA, vedi sotto).
- **Pubblicazione nella build:** nessuna (nessuna modifica a `app/`, `STATO.md`, prototipi o battute).
- **Stato foto:** `fotoUtilizzabile: null` per tutti gli 8 candidati (vedi sezione dedicata in fondo).

## Candidati in euro (Subito.it)

| ID | Oggetto | Prezzo | Fascia | Fonte |
| --- | --- | ---: | --- | --- |
| `price-r01-01` | Macchina elettrica per popcorn | 5,00 € | Affare | [Annuncio](https://www.subito.it/elettrodomestici/macchina-oer-popcorn-roma-672774378.htm) |
| `price-r01-02` | Statua gatto Canadian Sphynx | 40,00 € | Bizzarro / plausibile | [Annuncio](https://www.subito.it/arredamento-casalinghi/statua-gatto-canadia-sphynx-pavia-642886344.htm) |
| `price-r01-03` | Telefono fisso SIP Bigrigio S62 | 45,00 € | Vintage plausibile | [Annuncio](https://www.subito.it/hobby-collezionismo/telefono-fisso-sip-bigrigio-siemens-pordenone-672825076.htm) |
| `price-r01-04` | Macchina da scrivere Olivetti Lettera 32 | 50,00 € | Vintage / buon affare | [Annuncio](https://www.subito.it/hobby-collezionismo/macchina-da-scrivere-olivetti-lettera-32-venezia-673269327.htm) |
| `price-r01-05` | Lampada lava Mathmos Astro Original | 70,00 € | Plausibile / iconica | [Annuncio](https://www.subito.it/arredamento-casalinghi/lampada-lava-mathmos-astro-original-space-age-udine-673271535.htm) |
| `price-r01-06` | Mappamondo bar vintage anni '70 | 210,00 € | Kitsch / medio-alta | [Annuncio](https://www.subito.it/arredamento-casalinghi/mappamondo-bar-vintage-anni-70-brescia-673133598.htm) |
| `price-r01-07` | Tamagotchi Meets Magical Pink | 299,00 € | Sorprendente / collezionismo | [Annuncio](https://www.subito.it/hobby-collezionismo/tamagotchi-meets-magical-pink-prato-632359976.htm) |
| `price-r01-08` | Furby emoto-tronico nero (2005) sigillato | 499,00 € | Richiesta assurda / sorprendente | [Annuncio](https://www.subito.it/hobby-collezionismo/furby-emoto-tronico-nero-2005-59294-vintage-massa-carrara-669660127.htm) |

Ogni prezzo è stato verificato direttamente nella pagina HTML dell'annuncio tramite i metadati strutturati Schema.org `Product` (`offers.price`, `offers.priceCurrency = EUR`, `availability = InStock`). Per l'Olivetti Lettera 32 il prezzo è confermato anche testualmente nella descrizione (`euro 50,00`).

### Altri annunci Subito.it verificati ma tenuti fuori dal campione da 8

- **Tostapane Ariete Disney Topolino Mornin' (70,00 €):** valido ma escluso per evitare troppi oggetti nella fascia 40–70 €.
- **Manichino da sarta (59,00 €):** valido ma meno sorprendente rispetto agli 8 scelti.
- **Coppia di sedie a forma di mano fatte a mano (800,00 €):** visivamente molto forte, escluso dal primo lotto perché venduto in coppia (leggermente meno immediato come unità singola rispetto agli altri 8).

## Riserve USD

Nessuna riserva USD inclusa in questo primo giro: non è stato possibile verificare prezzi e foto direttamente sui post originali di Reddit senza aggirare le protezioni d'accesso.

## Fonti inaccessibili o non utilizzate

- **Reddit (`r/delusionalcraigslist`, `r/crackheadcraigslist`, `r/WTFgaragesale`):** l'endpoint JSON pubblico ha risposto HTTP `403`, mentre `old.reddit.com` ha restituito una schermata di accesso/CAPTCHA (`Welcome to Reddit`). Nessun aggiramento effettuato.
- **Vinted (`vinted.it`):** il catalogo pubblico ha risposto HTTP `200`, ma le verifiche sulle singole inserzioni non sono state eseguite in questo giro avendo già raggiunto il tetto di 8 annunci EUR puliti e strutturati su Subito.it.
- **`r/zillowgonewild`:** tenuto da parte come indicato in `R01.md` per una futura variante case.

## Cosa manca per avere foto pulite disponibili offline

1. **Verifica visiva di ogni immagine** (`urlFoto` presente in `R01.json`): controllare che nessuna foto contenga il prezzo richiesto, vecchi cartellini del prezzo, watermark, volti, indirizzi, targhe o altri dati personali. In particolare controllare `price-r01-02` (statua gatto Sphynx) perché la descrizione contiene parole chiave extra.
2. **Verifica dei diritti di utilizzo / permesso** per includere le foto degli annunci nel pacchetto locale offline della festa (oppure sostituzione con foto proprie/scattate o fornite con permesso esplicito).
3. **Download locale e ridimensionamento** con nomi file neutri (senza nome oggetto o prezzo nell'URL/nome file) e salvataggio in asset locali separati dai dati privati di soluzione (`urlFonte`, `prezzoCentesimi`, `dataVerifica`), rispettando il divieto di richieste online durante la partita.
4. **Copertura per le riserve finali:** avere almeno 8–10 foto pulite verificate permette una manche da 6 quesiti più 2–4 riserve (incluso eventuale finale).
