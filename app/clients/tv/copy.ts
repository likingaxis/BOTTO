import type { PlayableId } from '../../shared/contracts.js'

export const ALL_PARTY_GAMES: PlayableId[] = ['higher', 'price', 'takes', 'herd', 'hues', 'song', 'cups']

export const GAME_TITLES: Record<string, string> = {
  higher: 'Alto o basso',
  price: 'Il prezzo giusto',
  takes: 'Hot Take',
  herd: 'Mente alveare',
  hues: 'Sfumature',
  song: 'Indovina la canzone',
  cups: 'Bicchieri matti',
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
  cards: '/assets/icons/prezzo.svg',
}

export type LessonId = PlayableId | 'bandSlot' | 'chests'
export interface Lesson {
  headline: string
  steps: [string, string]
  recall: string
}
export const GAME_TUTORIAL_SLOTS: Record<LessonId, Lesson> = {
  higher: {
    headline: 'Guarda il primo numero.',
    steps: ['Il secondo sarà più alto o più basso?', 'Scegli sul telefono.'],
    recall: 'Il secondo valore è più alto o più basso?',
  },
  price: {
    headline: 'Quanto chiede il venditore?',
    steps: ['Scrivi il prezzo sul telefono e conferma.', 'Più ti avvicini, più punti fai.'],
    recall: 'Stima il prezzo e conferma.',
  },
  takes: {
    headline: 'Quanti diranno di sì?',
    steps: [
      'Vota in segreto. Poi stima la percentuale di sì fra i voti ricevuti.',
      'Più ti avvicini, più punti fai.',
    ],
    recall: 'Prima vota. Poi stima la percentuale di sì.',
  },
  herd: {
    headline: 'Pensa come gli altri.',
    steps: [
      'Scrivi una risposta breve, senza dirla.',
      'Gregge? Cerca la maggioranza. Gemello? Devi essere in coppia.',
    ],
    recall: 'Gregge, la risposta più comune. Gemello, in due.',
  },
  hues: {
    headline: 'Che colore ti viene in mente?',
    steps: [
      'Chi vede il colore dà un indizio a voce, in una o due parole.',
      'Gli altri toccano la casella più vicina.',
    ],
    recall: 'Un indizio a voce. Gli altri scelgono il colore.',
  },
  song: {
    headline: 'Riconosci il brano?',
    steps: ['Scrivi il titolo per primo.', 'Se canti, gli altri votano la tua esibizione.'],
    recall: 'Scrivi il titolo. Chi indovina per primo può cantare.',
  },
  cups: {
    headline: 'Segui la coppa!',
    steps: ['Guarda sotto quale bicchiere si nasconde.', 'Dopo gli scambi, scegli il numero sul telefono.'],
    recall: 'Segui la coppa e scegli il bicchiere.',
  },
  bandSlot: {
    headline: 'Qual è la tua banda?',
    steps: [
      'Tocca «Scopri» sul telefono. Chi ha la leva fa girare i rulli.',
      'La banda col simbolo ripetuto vince 5 punti a testa. Tris? 10!',
    ],
    recall: 'Scopri la tua banda. Due simboli uguali valgono 5 punti, tre ne valgono 10.',
  },
  chests: {
    headline: 'Quale cassa apriamo?',
    steps: [
      'Consigliate una cassa a voce.',
      'Solo chi vede le tre casse sul telefono sceglie e prende il bonus che trova.',
    ],
    recall: 'Consigliate a voce. Chi ha le casse sul telefono ne sceglie una.',
  },
}
export const LESSON_NAMES: Record<string, string> = {
  ...GAME_TITLES,
  bandSlot: 'Slot delle bande',
  chests: 'Le tre casse',
}
