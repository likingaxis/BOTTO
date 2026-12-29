# R07 · Esito ricerca coppie per *Alto o basso* (`higher` · lotto 2)

Data verifica: `2026-12-28`  
File dati: [R07.json](../ricerca/higher/R07.json)

## Riepilogo rapido

- **Coppie verificate:** **25** (zero pareggi, zero numeri inventati, zero duplicati interni, zero coppie o entità usate con la stessa metrica in [R02.json](../ricerca/higher/R02.json)).
- **Bilanciamento esito:** **13** coppie con `valueB > valueA` e **12** coppie con `valueB < valueA`.
- **Varietà tematica:** numero di comuni delle regioni italiane (4), capienza stadi italiani ed europei (3), popolazione di Stati/isole (2), altezza di monumenti (4), altitudine di vette e vulcani (2), lunghezza di canali, ponti e fiumi (5), numero di episodi di serie TV e anime cult (5).
- **Pubblicazione nella build:** nessuna (modificati soltanto `R07.json` e questo file di esito).

## Tabella delle 25 coppie verificate

| ID | Termine A | Valore A | Termine B | Valore B | Esito (B vs A) | Metrica | Fonte |
| --- | --- | ---: | --- | ---: | --- | --- | --- |
| `higher-r07-01` | Sicilia | 391 | Calabria | 404 | B più alto | Numero di comuni | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r07-02` | Campania | 550 | Emilia-Romagna | 330 | B più basso | Numero di comuni | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r07-03` | Puglia | 257 | Abruzzo | 305 | B più alto | Numero di comuni | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r07-04` | Sardegna | 377 | Toscana | 273 | B più basso | Numero di comuni | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r07-05` | Stadio Diego Armando Maradona | 54.726 | Stadio San Nicola | 58.270 | B più alto | Capienza (posti) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stadi_di_calcio_in_Italia) |
| `higher-r07-06` | Stadio Artemio Franchi | 43.147 | Allianz Stadium | 41.507 | B più basso | Capienza (posti) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stadi_di_calcio_in_Italia) |
| `higher-r07-07` | Allianz Arena | 75.021 | Stadio Giuseppe Meazza | 75.817 | B più alto | Capienza (posti) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stadi_di_calcio_in_Italia) |
| `higher-r07-08` | Islanda | 397.756 | Malta | 544.588 | B più alto | Popolazione totale (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r07-09` | Singapore | 6.110.200 | Danimarca | 6.025.603 | B più basso | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r07-10` | Statua della Libertà | 93 | Torre degli Asinelli | 97,2 | B più alto | Altezza totale (m) | [Wikipedia IT](https://it.wikipedia.org/wiki/Torre_degli_Asinelli) |
| `higher-r07-11` | Duomo di Milano | 108,5 | Campanile di Giotto | 84,7 | B più basso | Altezza totale (m) | [Wikipedia IT](https://it.wikipedia.org/wiki/Duomo_di_Milano) |
| `higher-r07-12` | Torre di Pisa | 57 | Colosseo | 48,5 | B più basso | Altezza massima esterna (m) | [Wikipedia IT](https://it.wikipedia.org/wiki/Torre_di_Pisa) |
| `higher-r07-13` | Mole Antonelliana | 167,5 | Basilica di San Pietro (cupola) | 136,57 | B più basso | Altezza totale (m) | [Wikipedia IT](https://it.wikipedia.org/wiki/Mole_Antonelliana) |
| `higher-r07-14` | Monte Fuji | 3.776 | Cervino | 4.478 | B più alto | Altitudine (m s.l.m.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Cervino) |
| `higher-r07-15` | Teide | 3.715 | Monte Olimpo | 2.917,727 | B più basso | Altitudine (m s.l.m.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Teide) |
| `higher-r07-16` | Canale di Panama | 81,1 | Canale di Suez | 193,3 | B più alto | Lunghezza totale (km) | [Wikipedia IT](https://it.wikipedia.org/wiki/Canale_di_Suez) |
| `higher-r07-17` | Golden Gate Bridge | 2.737 | Ponte di Brooklyn | 1.825 | B più basso | Lunghezza complessiva (m) | [Wikipedia IT](https://it.wikipedia.org/wiki/Golden_Gate_Bridge) |
| `higher-r07-18` | Ponte dell'Øresund | 7.845 | Ponte Vasco da Gama | 12.345 | B più alto | Lunghezza struttura ponte (m) | [Wikipedia IT](https://it.wikipedia.org/wiki/Ponte_Vasco_da_Gama) |
| `higher-r07-19` | Po | 652 | Rodano | 812 | B più alto | Lunghezza del corso (km) | [Wikipedia IT](https://it.wikipedia.org/wiki/Rodano) |
| `higher-r07-20` | Loira | 1.020 | Tago | 1.007 | B più basso | Lunghezza del corso (km) | [Wikipedia IT](https://it.wikipedia.org/wiki/Loira) |
| `higher-r07-21` | Friends | 236 | The Big Bang Theory | 279 | B più alto | Numero totale di episodi | [Wikipedia IT](https://it.wikipedia.org/wiki/The_Big_Bang_Theory) |
| `higher-r07-22` | How I Met Your Mother | 208 | The Office (USA) | 201 | B più basso | Numero totale di episodi | [Wikipedia IT](https://it.wikipedia.org/wiki/How_I_Met_Your_Mother) |
| `higher-r07-23` | Naruto | 220 | Dragon Ball Z | 291 | B più alto | Numero totale di episodi | [Wikipedia IT](https://it.wikipedia.org/wiki/Episodi_di_Dragon_Ball_Z) |
| `higher-r07-24` | Gomorra - La serie | 58 | Boris | 50 | B più basso | Numero totale di episodi | [Wikipedia IT](https://it.wikipedia.org/wiki/Gomorra_-_La_serie) |
| `higher-r07-25` | Breaking Bad | 62 | Il Trono di Spade | 73 | B più alto | Numero totale di episodi | [Wikipedia IT](https://it.wikipedia.org/wiki/Il_Trono_di_Spade_(serie_televisiva)) |

## Fonti usate e note di verifica

1. **Tuttitalia.it / ISTAT** (`https://www.tuttitalia.it/regioni/`) per il numero di comuni delle regioni italiane (`higher-r07-01` .. `04`).
   - *Nota su R02:* `Sicilia`, `Sardegna` e `Toscana` comparivano in `R02.json` solo per **superficie territoriale (km²)**; qui sono usate con una metrica diversa (**numero di comuni**).
2. **Wikipedia IT** per capienza stadi (`05`–`07`), popolazione Stati (`08`–`09`), altezze monumenti (`10`–`13`), altitudini vette/vulcani (`14`–`15`), lunghezze canali/ponti/fiumi (`16`–`20`) ed episodi di serie TV e anime (`21`–`25`).
3. **Note operative:**
   - Per `higher-r07-10` (Statua della Libertà vs Torre degli Asinelli) la misura della Statua della Libertà include il piedistallo (93 m fino alla punta della fiaccola).
   - Per `higher-r07-18` (Ponte dell'Øresund vs Ponte Vasco da Gama) è confrontata la sola struttura del ponte/viadotti, escludendo tunnel e raccordi stradali.
   - Per `higher-r07-23` (Naruto vs Dragon Ball Z) il conteggio si riferisce alla prima serie animata *Naruto* (220 ep., escluso *Shippuden*).
   - Per `higher-r07-24` (Gomorra - La serie vs Boris) il totale di *Boris* è 50 episodi considerando le 4 stagioni (14+14+14+8).
   - Nessun pareggio e nessuna entità ripetuta all'interno di R07.
