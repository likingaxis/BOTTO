import { HIGHER_INTRO_DURATION_MS } from '../../games/higher/public.js'
import type { PlayableId } from '../../shared/contracts.js'

export const ALL_PARTY_GAMES: PlayableId[] = [
  'higher',
  'price',
  'takes',
  'herd',
  'hues',
  'song',
  'cups',
  'year',
  'roll',
  'sketch',
  'age',
  'frames',
]

export const GAME_TITLES: Record<string, string> = {
  higher: 'Alto o basso',
  price: 'Il prezzo giusto',
  takes: 'Hot Take',
  herd: 'Mente alveare',
  hues: 'Sfumature',
  song: 'Indovina la canzone',
  cups: 'Bicchieri matti',
  year: 'Indovina l’anno',
  roll: 'Sfida Rullino',
  sketch: 'Un tratto di troppo',
  age: 'Indovina l’età',
  frames: 'Fotogrammi',
  cards: 'Intermezzo',
}

export const GAME_ICONS: Record<string, string> = {
  higher: '/assets/icons/higher.svg',
  price: '/assets/icons/prezzo.svg',
  takes: '/assets/icons/takes.svg',
  herd: '/assets/icons/herd.svg',
  hues: '/assets/icons/hues.svg',
  song: '/assets/icons/song.svg',
  cups: '/assets/icons/cups.svg',
  year: '/assets/icons/year.svg',
  roll: '/assets/icons/roll.svg',
  sketch: '/assets/icons/sketch.svg',
  age: '/assets/icons/age.svg',
  frames: '/assets/icons/frames.svg',
  cards: '/assets/icons/prezzo.svg',
}

export type LessonId = PlayableId | 'bandSlot' | 'chests'
export interface Lesson {
  headline: string
  steps: [string, string]
  recall: string
  /** Durata di riferimento del primo incontro (allineata al motore). */
  durationMs: number
  /** Aggancio audio facoltativo per Codex T10 (mai caricato automaticamente a runtime). */
  audioClip?: string
  /** Frase-gesto sintetica per il momento della scelta. */
  gestureHint?: string
  /** Etichetta dell'esempio dimostrativo inventato (zero spoiler del mazzo reale). */
  demoTag?: string
}

export const GAME_TUTORIAL_SLOTS: Record<LessonId, Lesson> = {
  higher: {
    headline: 'Guarda il primo numero.',
    steps: ['Il secondo sarà più alto o più basso?', 'Scegli sul telefono.'],
    recall: 'Il secondo valore è più alto o più basso?',
    durationMs: HIGHER_INTRO_DURATION_MS,
    audioClip: 'lesson-higher.mp3',
    gestureHint: 'Scegli per il secondo chiosco',
    demoTag: 'Gelati venduti ieri · Chiosco Sole vs Chiosco Luna',
  },
  price: {
    headline: 'Quanto chiede il venditore?',
    steps: ['Scrivi il prezzo sul telefono e conferma.', 'Più ti avvicini, più punti fai.'],
    recall: 'Stima il prezzo e conferma.',
    durationMs: 10_000,
    audioClip: 'tutorial/price-b.wav',
    gestureHint: 'Scrivi il prezzo → Conferma stima',
    demoTag: 'Telefono a hamburger (item-23 riservato)',
  },
  takes: {
    headline: 'Quanti diranno di sì?',
    steps: [
      'Vota in segreto. Poi stima la percentuale di sì fra i voti ricevuti.',
      'Più ti avvicini, più punti fai.',
    ],
    recall: 'Prima vota. Poi stima la percentuale di sì.',
    durationMs: 12_000,
    audioClip: 'tutorial/takes.wav',
    gestureHint: '1. Voto anonimo Sì/No → 2. Slider %',
    demoTag: 'Le patatine degli altri sono più buone',
  },
  herd: {
    headline: 'Pensa come gli altri.',
    steps: [
      'Scrivi una risposta breve, senza dirla.',
      'Gregge? Cerca la maggioranza. Gemello? Devi essere in coppia.',
    ],
    recall: 'Gregge, la risposta più comune. Gemello, in due.',
    durationMs: 8_000,
    audioClip: 'tutorial/herd.wav',
    gestureHint: 'Scrivi in segreto → Invia · Occhio alla regola!',
    demoTag: 'Cosa sparisce per primo dal buffet?',
  },
  hues: {
    headline: 'Che colore ti viene in mente?',
    steps: [
      'Chi vede il colore dà un indizio a voce, in una o due parole.',
      'Gli altri toccano la casella più vicina.',
    ],
    recall: 'Un indizio a voce. Gli altri scelgono il colore.',
    durationMs: 8_000,
    audioClip: 'tutorial/hues.wav',
    gestureHint: 'Un colore? Parla e conferma. Griglia? Tocca!',
    demoTag: 'Colore dimostrativo C2 · Indizio «Limone!»',
  },
  song: {
    headline: 'Riconosci il brano?',
    steps: ['Scrivi il titolo per primo.', 'Se canti, gli altri votano la tua esibizione.'],
    recall: 'Scrivi il titolo. Chi indovina per primo può cantare.',
    durationMs: 7_000,
    audioClip: 'tutorial/song.wav',
    gestureHint: 'Titolo → Invia · Canto facoltativo → Voto sala',
    demoTag: 'Il calzino spaziale (brano fittizio)',
  },
  cups: {
    headline: 'Segui la coppa!',
    steps: ['Guarda sotto quale bicchiere si nasconde.', 'Dopo gli scambi, scegli il numero sul telefono.'],
    recall: 'Segui la coppa e scegli il bicchiere.',
    durationMs: 6_000,
    audioClip: 'tutorial/cups.wav',
    gestureHint: 'Segui lo scambio · Scegli solo allo stop',
    demoTag: 'Coppa sotto 1 · Scambio 1↔2 · Stop',
  },
  year: {
    headline: 'In che anno è successo?',
    steps: ['Scrivi l’anno a 4 cifre sul telefono e conferma.', 'Più ti avvicini, più punti fai.'],
    recall: 'Scrivi l’anno e conferma.',
    durationMs: 7_000,
    audioClip: 'tutorial/year.wav',
    gestureHint: '4 cifre → Conferma anno',
    demoTag: 'Primo pizza-drone nello spazio (demo)',
  },
  roll: {
    headline: 'Scegli una foto dalla galleria!',
    steps: ['Invia una foto sul tema (o passa).', 'Poi vota in anonimo la migliore: vietato votarsi!'],
    recall: 'Invia una foto e poi vota la migliore.',
    durationMs: 9_000,
    audioClip: 'tutorial/roll.wav',
    gestureHint: 'Scegli foto → Conferma foto → Vota',
    demoTag: 'Il calzino spaiato più epico (demo)',
  },
  sketch: {
    headline: 'Una linea a testa: trova l’infiltrato!',
    steps: ['Tutti tranne uno conoscono la parola segreta.', 'Disegna una sola linea al tuo turno, poi accusate l’infiltrato!'],
    recall: 'Una linea a turno, poi smaschera l’infiltrato.',
    durationMs: 11_000,
    audioClip: 'tutorial/sketch.wav',
    gestureHint: 'Traccia 1 linea → Discuti → Accusa',
    demoTag: 'Moka spaziale (demo)',
  },
  age: {
    headline: 'Quanti anni aveva nella foto?',
    steps: ['Blocca subito la fascia per il 100% dei punti.', 'Oppure aspetta l’indizio per l’80%!'],
    recall: 'Blocca subito (100%) o aspetta l’indizio (80%).',
    durationMs: 8_000,
    audioClip: 'tutorial/age.wav',
    gestureHint: 'Età nella foto · Scegli fascia → Blocca',
    demoTag: 'Zia Pina (personaggio fittizio)',
  },
  frames: {
    headline: 'Riconosci l’opera dai fotogrammi!',
    steps: ['Tre immagini progressive, un tentativo ciascuna.', 'Prima indovini, più punti prendi!'],
    recall: '3 fotogrammi, 1 tentativo a testa.',
    durationMs: 8_000,
    audioClip: 'tutorial/frames.wav',
    gestureHint: 'Indizio 1→2→3 · Scrivi titolo → Invia',
    demoTag: 'Avventura sul tetto di gelatina (demo)',
  },
  bandSlot: {
    headline: 'Qual è la tua banda?',
    steps: [
      'Tocca «Scopri» sul telefono. Chi ha la leva fa girare i rulli.',
      'La banda col simbolo ripetuto vince 5 punti a testa. Tris? 10!',
    ],
    recall: 'Scopri la tua banda. Due simboli uguali valgono 5 punti, tre ne valgono 10.',
    durationMs: 10_000,
    audioClip: 'tutorial/band-slot.wav',
    gestureHint: 'Gratta o tocca Scopri · Solo chi ha la leva gira i rulli',
    demoTag: 'Biglietto banda + leva rulli',
  },
  chests: {
    headline: 'Quale cassa apriamo?',
    steps: [
      'Consigliate una cassa a voce.',
      'Solo chi vede le tre casse sul telefono sceglie e prende il bonus che trova.',
    ],
    recall: 'Consigliate a voce. Chi ha le casse sul telefono ne sceglie una.',
    durationMs: 7_000,
    audioClip: 'tutorial/chests.wav',
    gestureHint: 'Consigliate a voce · Tocca la cassa sul telefono',
    demoTag: 'Consigli della sala · Tre casse chiuse',
  },
}

export const LESSON_NAMES: Record<string, string> = {
  ...GAME_TITLES,
  bandSlot: 'Slot delle bande',
  chests: 'Le tre casse',
}
