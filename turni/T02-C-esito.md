# T02-C · Dalla Home alla prima risposta

**Codex · 28 dicembre 2026 · Completato sulla build locale** in `Desktop/The game/BOTTO`. Base [T03](T03-esito.md) di Neon. [Apri le 18 immagini](prove-T02-C/index.html) · [Prova ripetibile](prove-T02-C/verifica.mjs) · [Collaudo per Antigravity](QA-T02-C-Antigravity.md).

## Cosa si può provare

Dalla radice BOTTO avvia `./Avvia-BOTTO.bat` sul PC predisposto. La Home su `/tv` propone **Serata** oppure **Un gioco solo**. La Piazza mostra sette giochi, con il minimo di giocatori su ogni tessera. **Come si gioca?** apre le nove schede prima della partita. Impostazioni è accessibile anche dalla Piazza. Per giocare, apri la sala, entra dal telefono, abbina la Regia col codice del terminale e premi **Avvia partita**.

- **Sala, A3.** A 15 persone la TV mostra tre file di cinque. A 18 mostra tre file di sei. QR e indirizzo hanno uno spazio dedicato. Il selfie resta prioritario. Per chi lo salta ho disegnato sei televisori con espressioni diverse, condivisi fra ingresso, sala e Regia. Il cambio di blocco tiene il QR separato dalla frase.
- **Telefono, A2.** Gli invii degli altri aggiornano le informazioni senza ricostruire il comando attivo. Un cambio di domanda, ruolo, pausa, conferma o rivelazione del biglietto aggiorna l’interazione. Il pannello Regia si apre sopra il gioco, la bozza rimane. In Regia tocca un nome per le azioni individuali. Su telefono la lista scorre.
- **Istruzioni, A5.** Nella prima introduzione il server concede 6 s a Prezzo, Alto o basso e Bicchieri, 7 s alla musica, 8 s a Mente alveare e Sfumature, 12 s a Hot Take. L’esempio mostra sei sì su dieci e il cursore al 60%. Nei blocchi successivi il richiamo dura 3,5 s. Prezzo conserva il negozio e il testo sta nel suo pannello. Casse e Slot mostrano le regole all’azione, senza aggiungere una fase o ridurre il tempo disponibile.
- **Direzione visiva.** Il Logo A · Cartellino approvato da Luca è già il predefinito. Il negozio, le foto, i loghi di confronto e il controller dedicato del Prezzo sono conservati. Le nuove schermate e le sei espressioni sono proposte da valutare. Le icone della Piazza restano SVG su tessere in rilievo. Le scene 3D degli altri giochi sono previste nel turno successivo.

## Modifiche

Percorsi sotto `app/`. Nessuna modifica al motore, alle durate, ai contratti, ai contenuti o ai salvataggi. Nessuna migrazione o nuova dipendenza di produzione.

| Area | File |
| --- | --- |
| TV, menu, sala, pausa e regole | `clients/tv/main.ts`, `deck.css`, `copy.ts`, `lessons.ts`, `game-stages.ts` |
| Telefono e pagina di regia | `clients/phone/main.ts`, `clients/phone/interaction.ts`, `clients/admin/main.ts` |
| Risorse comuni | `clients/shared/avatars.ts`, `clients/shared/regia-ui.ts`, `clients/shared/styles/handset.css` |
| Regressioni | `tests/t02c.test.ts` con 11 casi |
| Documenti nella radice BOTTO | [Guida](../GUIDA-SERATA.md), [Piano](../PIANO.md), [Stato](../STATO.md), questo esito, consegna QA e `turni/prove-T02-C/` |

## Verifiche

Dalla radice entra in `app` con `Set-Location app` per i due comandi npm. Torna nella radice con `Set-Location ..` per le sonde Node.

| Prova | Atteso | Osservato | Esito |
| --- | --- | --- | --- |
| `npm.cmd run check:all` | Tipi, audit, musica, build e test | 0 errori di audit, 36/36 clip, 65/65 test in 15 file. Vite segnala un pacchetto oltre 500 kB | Superato |
| `npm.cmd run simulate -- --players 18` | Arrivo alla classifica | 18 profili in classifica | Superato |
| `node turni/prove-T02-A/tempi.mjs` | Conservare A1 e delta | 0 spettatori dopo 2 errori audio, delta 100, giro breve 874,84 s | Superato |
| `node turni/prove-T03/durata-ora.mjs` | Blocchi ed estensione senza duplicare l’intermezzo | 2.598,6 s e 3.339,9 s di timer, un intermezzo per partita | Superato |
| `node turni/prove-T02-C/verifica.mjs` · Edge | Navigazione, 9 schede, prima volta e richiamo distinti, pausa leggibile | [Esempio](prove-T02-C/takes.png), [richiamo](prove-T02-C/recall.png), [QR separato](prove-T02-C/break.png) e [Regia](prove-T02-C/extend.png) | Superato |
| Stessa prova · TV emulata | Tutti i partecipanti nella sala | [15](prove-T02-C/sala-15.png) e [18](prove-T02-C/sala-18.png) a 720p. Controllo dei limiti dei nomi anche a [3840 × 2160](prove-T02-C/sala-4k.png) con 18 | Superato |
| Stessa prova · telefono emulato | Gesto e selezione stabili sotto invii concorrenti | Il trascinamento continua con 17 invii, poi [63%](prove-T02-C/slider.png) conservato attraverso Regia. Selezione 3–5 conservata con 8 e 9 invii a [390](prove-T02-C/text-390.png) e [320](prove-T02-C/text-320.png) px | Superato |
| Tastiere native, rete della festa, TV fisica e comprensione da parte degli ospiti | Prova dal divano senza suggerimenti | Da fare con persone e dispositivi reali | Non eseguito |

La sonda richiede Edge e `playwright-core` disponibile a Node su questo PC. Usa profili fittizi, DB in memoria e timer controllati. Scrive in una nuova cartella temporanea, con QR e URL sostituiti per la prova. Il test di interazione nel browser copre Hot Take e Mente alveare. I nove tipi di controllo hanno anche test unitari. L’altezza ridotta simula l’ingombro della tastiera.

## Prossima consegna

1. **Neon con Helium Medium** esegue il [collaudo mirato](QA-T02-C-Antigravity.md) quando Luca lo avvia. Il rapporto dovrà distinguere emulazione e prove fisiche. Nessun blocco di partita osservato nei percorsi eseguiti.
2. **Codex T04** parte dal rapporto e dai commenti di Luca. Chiudere A3 sulla schermata dei risultati di Mente alveare con 15 risposte distinte, poi lavorare su estrazione, giochi, intermezzi e classifica. Tenere due prove di comprensione dal vivo.
3. **T05–T07** restano ottimizzazione e pacchetto Windows, voce ed effetti con le relative impostazioni, poi collaudo hardware e offline. Le impostazioni audio visibili non certificano la produzione delle voci o delle musiche.
