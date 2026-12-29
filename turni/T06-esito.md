# T06 · Musica, effetti e navigazione della TV

Codex · 29 dicembre 2026 · Implementato e provato localmente nella cartella BOTTO. Prossimo responsabile Neon per le prove ripetitive. Il collaudo fisico T07 rimane aperto.

[Video continuo di 31 secondi](prove-T06-C/BOTTO-in-gioco.mp4) · [Schermate, video e nove ascolti](prove-T06-C/index.html) · [Verifica della build portatile](prove-T06-C/verifica.mjs)

## Percorso di prova

Dalla radice usare `.\BOTTO-Portable-Win64\Avvia-BOTTO.bat`. Sulla TV premere **Attiva musica**. Passare da Home a Impostazioni, poi alla Piazza, scegliere Hot Take e avviare dalla Regia una volta entrati i partecipanti. Al primo gesto la TV sblocca Web Audio. La pausa del menu riguarda la navigazione. Per azzerare la musica anche in gioco usare il cursore Musica e applicare.

Luca ha messo in secondo piano presentatore e battute. Il gioco mantiene le impostazioni storiche nei dati e non usa sintesi, nomi parlati o commenti. I vecchi provini restano nei rapporti [T06-A](T06-A-esito.md) e [T06-B](T06-B-esito.md).

## Cosa cambia

- Home e Piazza. Le icone si muovono con ritmi sfalsati. Le tessere rispondono al puntatore e al focus. La selezione di un gioco porta la sua icona nella sala. Le istruzioni dei sei giochi con scheda condivisa usano il relativo set con un movimento di camera, una barra del tempo e lo stesso stile della domanda. Il Prezzo conserva il negozio 3D e il Logo A. Nessun tempo aggiunto alle risposte.
- Musica. *Pausa pranzo* continua tra menu e sala e torna agli intervalli. *In piazza* accompagna Alto o basso e il finale. *Affari di famiglia* accompagna il negozio. Quattro temi dedicati per Hot Take, Sfumature, Bicchieri matti e Mente alveare. Tema comune per Slot e Casse. Cambio del primo posto senza parità e premiazioni usano estratti di *Sei posizioni*. Effetti brevi per comandi, arrivi e rivelazioni. Gli ingressi ravvicinati sono raggruppati.
- Mix. Musica, effetti e quiz hanno volumi distinti. Fade tra i temi, pausa con ripresa dalla posizione salvata e annullamento delle riproduzioni in ritardo. Durante il quiz e il karaoke i temi e gli effetti vengono interrotti, incluso il test remoto. Il quiz utilizza il suo canale. Nessuna dipendenza audio esterna durante la partita.
- Registrazione. Un’unica sessione di Edge a 1280 × 720 con audio catturato dal gioco, sei profili simulati, QR sostituito e orologio reale del server. Il video ha un guadagno di 9 dB e una dissolvenza finale. La cattura a frequenza variabile è esportata a 30 fps. Il video documenta il percorso e non misura la fluidità della TV 4K.

## File

In `app/clients/tv/` sono cambiati `main.ts`, `audio.ts`, `soundtrack.ts`, `navigation.ts`, `navigation.css` e `sounds/`. Le dieci risorse locali occupano 4.381.593 byte. Derivano dal prototipo *Pausa pranzo*, dai provini musicali di T06-A e dalle nuove registrazioni strumentali e di effetti Sound, con regolazione dei livelli, brevi dissolvenze ed esportazione MP3. Le frasi di gioco e i contratti restano compatibili. Aggiunto `app/tests/t06.test.ts`.

Aggiornati la build e i file TV nel pacchetto portatile, controllando gli hash delle risorse e preservando i dati. Aggiornata anche la guida rapida. La riserva T05 resta disponibile. Le procedure di rigenerazione e pulizia T05 agiscono sulla cartella di destinazione. Usare una copia di prova senza dati della serata.

## Verifiche

| Prova | Atteso | Osservato |
| --- | --- | --- |
| Da app, `npm.cmd run check:all` | Tipi, audit, compilazione, test | Superata. 76/76 in 17 file. Tutte le 36 clip disponibili. |
| Da app, `npm.cmd run simulate -- --players 18` | Classifica finale | Superata con 18 client simulati. |
| `node turni/prove-T02-A/tempi.mjs` | Tempi invariati | Superata. Giro breve a timer pieni di 874,84 s. |
| `node turni/prove-T04.2/verifica.mjs` | Pausa e reazioni | Superata in Edge. |
| `node turni/prove-T06-C/verifica.mjs` | Muto, ripresa, effetti, movimento ridotto, file offline | Superata in Edge con la build portatile, database in memoria, dieci audio decodificati. |
| Ripresa di Hot Take | Due avvii di tema lungo il percorso | Superata. Una sola partenza di Pausa pranzo e una del tema del gioco. |
| Secondo PC, TV 4K, rete della festa e telefoni fisici | Sessione lunga, leggibilità, volumi, recupero | Non eseguita. T07. |

La prova del quiz in T06 copre la logica di isolamento. Per ascolto, canto e voto effettivi con più persone usare la scaletta di [PIANO.md](../PIANO.md). Restano da valutare anche la ripetitività dei loop di 14–24 secondi e il movimento delle schermate dal divano.
