# T10-B · Alto o basso al belvedere

[Video con audio, TV e telefono](prove-T10-B/partita/BOTTO-Alto-o-basso.mp4) · [Confronti prima/dopo](prove-T10-B/index.html) · [Anteprima](prove-T10-B/anteprima.png)

## Cosa guardare

Il filmato di 35,72 secondi mostra la Piazza, la sala, l’estrazione, la dimostrazione dei chioschi, la domanda sul contenuto d’acqua, la conferma, il verdetto e l’ingresso in classifica. Si vedono i client reali della build su Edge. Il server di prova avvia una Serata con un solo confronto, usando le durate standard. Il QR rimanda al server di test su localhost. La scelta della domanda e le risposte sono programmate per mostrare il caso di un unico vincitore. Quattro selfie inventati per il collaudo e due faccine di riserva. Solo il telefono di Luca è visualizzato, gli altri cinque sono client Socket.IO.

La traccia stereo è quella della TV con il livello alzato di 7 dB solo nell’esportazione. Il tutorial di questo titolo è visivo, con la manina e senza voce. La cattura a intervalli variabili è esportata a 25 fps e non misura la fluidità della TV fisica. Ultime modifiche dopo il filmato limitate all’isolamento degli stili sugli altri giochi e al vincolo della ricevuta al profilo attivo.

## Intervento

- Piazza conservata, canale riconoscibile dal belvedere, selezione tratteggiata, testi più leggibili. La prova locale mostra 11 canali perché il test non abilita brani personali.
- TV con due cartoline, foto locali intere e dato mancante ben visibile. Nessun personaggio durante la risposta. Al verdetto compaiono valore, gruppi e corona se c’è una sola risposta esatta. Numero e contrasto restano leggibili in pausa e con movimento ridotto.
- Telefono con comandi verde acqua e corallo, ricevuta della scelta in memoria per profilo e domanda, confronto finale, punti e mancata risposta. Dopo una ricarica la conferma può restare generica fino al verdetto. La scelta non viene ricostruita se il dispositivo non l’ha vista.
- File in app/clients/tv e phone, con i due fogli belvedere.css e il fondale locale app/assets/icons/party/belvedere.webp. Nessun cambio a server, contenuti, regole, classifiche o copie portatili.

## Verifiche

- npm run check:all in app, 31 file e 115 test superati. [Log](prove-T10-B/check.log).
- [2 persone](prove-T10-B/2.log) con risposta mancante, movimento ridotto del browser e finestra 1024 × 768. [6 persone](prove-T10-B/6.log) con telefono 390 × 844. [15 persone](prove-T10-B/15.log) con telefono 360 × 680, nome lungo, pari merito, pausa e tasto Q. Nessun errore pagina o risposta HTTP in errore nei tre giri. La prova con due persone aspetta la scadenza naturale perché il salto dalla regia annulla la domanda.
- Per ripetere da BOTTO dopo la build, con Node 24, Edge e ffmpeg disponibili, eseguire `node turni/prove-T10-B/giro.mjs replica 6 16 --film`. Per le prove brevi usare cartelle distinte e gli argomenti `prova2 2 17`, `prova6 6 14`, `prova15 15 18` al posto di `replica 6 16 --film`. Le prove brevi saltano l’introduzione e allungano la sosta sul risultato per le verifiche.
- Rimangono la verifica con persone vere, la lettura dal divano e il Wi-Fi in T11. Per T10-C partire da Sfida Rullino e Un tratto di troppo, lasciando ai giocatori il centro della scena nei verdetti e ai contenuti il centro durante la domanda.
