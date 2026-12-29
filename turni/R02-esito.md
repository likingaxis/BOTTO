# R02 · Esito ricerca coppie per *Alto o basso* (`higher`)

Data verifica: `2026-12-28`  
File dati: [R02.json](../ricerca/higher/R02.json)

## Riepilogo rapido

- **Coppie verificate:** **24** (nessun pareggio, nessuna ambiguità, stessa fonte/metrica/periodo/territorio all'interno di ciascuna coppia).
- **Bilanciamento esito:** **12** coppie con `valueB > valueA` e **12** coppie con `valueB < valueA`.
- **Varietà tematica:** popolazione di comuni italiani (8), popolazione di Stati del mondo (6), superficie di regioni italiane e territori (5), superficie di laghi italiani (2), lunghezza di fiumi e trafori stradali (3).
- **Pubblicazione nella build:** nessuna (nessuna modifica a `STATO.md`, `app/` o `riferimenti/`).

## Tabella delle 24 coppie verificate

| ID | Termine A | Valore A | Termine B | Valore B | Esito (B vs A) | Metrica | Fonte |
| --- | --- | ---: | --- | ---: | --- | --- | --- |
| `higher-r02-01` | Udine | 98.640 | Giugliano in Campania | 125.126 | B più alto | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-02` | Monza | 123.844 | Pisa | 90.269 | B più basso | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-03` | Bolzano | 107.030 | Trento | 119.453 | B più alto | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-04` | Parma | 199.705 | Modena | 184.445 | B più basso | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-05` | Ravenna | 156.437 | Reggio Calabria | 167.755 | B più alto | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-06` | Ravenna | 156.437 | Livorno | 152.277 | B più basso | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-07` | Siena | 53.277 | Torre del Greco | 78.538 | B più alto | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-08` | Cinisello Balsamo | 75.239 | L'Aquila | 71.033 | B più basso | Popolazione residente (ab.) | [Wikipedia IT / ISTAT](https://it.wikipedia.org/wiki/Comuni_d%27Italia_per_popolazione) |
| `higher-r02-09` | Russia | 143.554.100 | Bangladesh | 175.686.899 | B più alto | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r02-10` | Nigeria | 237.527.782 | Brasile | 212.812.425 | B più basso | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r02-11` | Giappone | 123.103.479 | Etiopia | 135.472.051 | B più alto | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r02-12` | Egitto | 118.365.995 | Germania | 83.852.168 | B più basso | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r02-13` | Australia | 27.614.400 | Madagascar | 32.740.678 | B più alto | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r02-14` | Belgio | 11.928.465 | Svezia | 10.605.529 | B più basso | Popolazione stimata (ab.) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_popolazione) |
| `higher-r02-15` | Sardegna | 24.108,54 | Sicilia | 25.835,31 | B più alto | Superficie territoriale (km²) | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r02-16` | Piemonte | 25.386,73 | Lombardia | 23.863,09 | B più basso | Superficie territoriale (km²) | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r02-17` | Veneto | 18.355,24 | Toscana | 22.989,80 | B più alto | Superficie territoriale (km²) | [Tuttitalia / ISTAT](https://www.tuttitalia.it/regioni/) |
| `higher-r02-18` | Australia | 7.703.429 | Groenlandia | 2.166.086 | B più basso | Superficie totale (km²) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_superficie) |
| `higher-r02-19` | Regno Unito | 242.495 | Italia | 301.340 | B più alto | Superficie totale (km²) | [Wikipedia IT](https://it.wikipedia.org/wiki/Stati_per_superficie) |
| `higher-r02-20` | Lago Trasimeno | 124,3 | Lago di Bolsena | 114,5 | B più basso | Superficie (km²) | [Wikipedia IT](https://it.wikipedia.org/wiki/Laghi_d%27Italia_per_superficie) |
| `higher-r02-21` | Lago di Como | 145,9 | Lago Maggiore | 212,5 | B più alto | Superficie (km²) | [Wikipedia IT](https://it.wikipedia.org/wiki/Laghi_d%27Italia_per_superficie) |
| `higher-r02-22` | Adige | 410 | Tevere | 405 | B più basso | Lunghezza corso (km) | [Wikipedia IT](https://it.wikipedia.org/wiki/Fiumi_d%27Italia) |
| `higher-r02-23` | Tamigi | 346 | Senna | 776,6 | B più alto | Lunghezza corso (km) | [Wikipedia IT](https://it.wikipedia.org/wiki/Senna) |
| `higher-r02-24` | Traforo stradale del Frejus | 12,870 | Traforo del Monte Bianco | 11,611 | B più basso | Lunghezza traforo stradale (km) | [Wikipedia IT](https://it.wikipedia.org/wiki/Traforo_stradale_del_Frejus) |

## Coppie valutate e scartate

- **Siena vs Sanremo (popolazione):** scartata perché troppo vicina (~53.277 vs ~53.209) e soggetta a inversione tra mesi/rilevazioni ISTAT diverse.
- **Sanremo vs Aosta (popolazione):** verificata su bilanci ISTAT 2024 (~53.059 vs ~33.096), esclusa dal pacchetto finale da 24 per mantenere i comuni italiani omogenei nella tabella Wikipedia `> 50.000` abitanti (Aosta non rientra nella tabella principale).
- **Etna vs Corno Grande (altitudine):** esclusa per evitare ambiguità dovute alle variazioni periodiche dei crateri sommitali vulcanici (anche se l'Etna resta comunque più alto del Corno Grande).
- **Termine «più cercato» (Google Trends):** non utilizzato in questo giro perché le coppie demografiche/geografiche ufficiali sono direttamente verificabili e stabili nel tempo senza cookie/login/CAPTCHA.

## Fonti usate e limiti

1. **Wikipedia IT (`Comuni d'Italia per popolazione`, `Stati per popolazione`, `Stati per superficie`, `Laghi d'Italia per superficie`, voci su `Senna`, `Tamigi`, `Traforo stradale del Frejus`, `Traforo del Monte Bianco`, `Fiumi d'Italia`).**
2. **Tuttitalia.it / ISTAT** per la superficie territoriale delle regioni italiane.
3. **Limiti / note operative per l'integrazione nel gioco:**
   - Prima dell'importazione finale in partita conviene adattare la domanda pubblica in TV alla metrica effettiva della coppia (es. *«Chi ha più abitanti?»*, *«Chi è più esteso?»*, *«Chi è più lungo?»*), mantenendo la meccanica binaria *«Il secondo è più alto / più basso»*.
   - I valori numerici di popolazione sono soggetti a revisioni ISTAT / stime nazionali successive: nel pacchetto della festa vanno congelati con `dataVerifica` e `periodLabel`.
   - `higher-r02-22` (Adige 410 km vs Tevere 405 km) e `higher-r02-06` (Ravenna vs Livorno) / `higher-r02-08` (Cinisello Balsamo vs L'Aquila) hanno scarti ridotti ma confermati e privi di pareggio.
   - `Ravenna` compare in due coppie (`05` e `06`), `Australia` in due coppie con metriche diverse (`13` popolazione, `18` superficie): la selezione casuale di manche dovrebbe preferibilmente evitare di estrarre due schede con la stessa entità nella stessa manche.
