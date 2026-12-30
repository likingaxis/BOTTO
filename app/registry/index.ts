import type { GameId, GameModule, Json, PlayableId } from '../shared/contracts.js'
import { priceGameModule, type PriceQuestionPrivate, type PriceState } from '../games/price/server.js'
import { PRICE_MIN_PLAYERS } from '../games/price/public.js'
import { higherGameModule, type HigherQuestionPrivate, type HigherState } from '../games/higher/server.js'
import { HIGHER_MIN_PLAYERS } from '../games/higher/public.js'
import { takesGameModule, type TakesQuestionPrivate, type TakesState } from '../games/takes/server.js'
import { TAKES_MIN_PLAYERS } from '../games/takes/public.js'
import { herdGameModule, type HerdQuestionPrivate, type HerdState } from '../games/herd/server.js'
import { HERD_MIN_PLAYERS } from '../games/herd/public.js'
import {
  filterAvailableSongQuestions,
  songGameModule,
  type SongQuestionPrivate,
  type SongState,
} from '../games/song/server.js'
import { SONG_MIN_PLAYERS } from '../games/song/public.js'
import { loadLocalSongQuestions } from '../games/song/demo-content.js'
import { huesGameModule, type HuesQuestionPrivate, type HuesState } from '../games/hues/server.js'
import { HUES_MIN_PLAYERS } from '../games/hues/public.js'
import { cupsGameModule, type CupsRoundPrivate, type CupsState } from '../games/cups/server.js'
import { CUPS_MIN_PLAYERS } from '../games/cups/public.js'
import { yearGameModule, type YearQuestionPrivate, type YearState } from '../games/year/server.js'
import { loadYearPack } from '../games/year/content.js'
import { rollGameModule, type RollQuestionPrivate, type RollState } from '../games/roll/server.js'
import { ROLL_MIN_PLAYERS } from '../games/roll/public.js'
import { loadRollPack } from '../games/roll/content.js'
import { sketchGameModule, type SketchQuestionPrivate, type SketchState } from '../games/sketch/server.js'
import { SKETCH_MIN_PLAYERS } from '../games/sketch/public.js'
import { loadSketchPack } from '../games/sketch/content.js'
import { ageGameModule, type AgeQuestionPrivate, type AgeState } from '../games/age/server.js'
import { loadAgePack } from '../games/age/content.js'
import { framesGameModule, type FramesQuestionPrivate, type FramesState } from '../games/frames/server.js'
import { loadFramesPack } from '../games/frames/content.js'
import { bandSlotIntermezzoModule } from '../games/intermezzo/band-slot-server.js'
import { INTERMEZZO_MIN_PLAYERS } from '../games/intermezzo/public.js'

export interface RegisteredGameEntry<K extends GameId = GameId> {
  id: K
  playable: boolean
  title: string
  subtitle: string
  minimumPlayers: number
  iconPath: string
  isReady: () => boolean
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  module: GameModule<any, any, any>
}

/**
 * Unico punto centrale di registrazione dei moduli di gioco.
 * Un modulo senza contenuti pronti (es. `song` senza clip audio locali) viene
 * nascosto automaticamente dalla Piazza pubblica.
 */
export const GAME_REGISTRY: Partial<Record<GameId, RegisteredGameEntry>> = {
  higher: {
    id: 'higher',
    playable: true,
    title: 'Alto o basso',
    subtitle: 'Quale termine è più cercato? Rispondi al volo.',
    minimumPlayers: HIGHER_MIN_PLAYERS,
    iconPath: '/assets/icons/higher.svg',
    isReady: () => true,
    module: higherGameModule as GameModule<'higher', HigherState, HigherQuestionPrivate>,
  },
  price: {
    id: 'price',
    playable: true,
    title: 'Il prezzo giusto',
    subtitle: 'Quanto chiede il venditore? Vince chi si avvicina di più.',
    minimumPlayers: PRICE_MIN_PLAYERS,
    iconPath: '/assets/icons/price.svg',
    isReady: () => true,
    module: priceGameModule as GameModule<'price', PriceState, PriceQuestionPrivate>,
  },
  takes: {
    id: 'takes',
    playable: true,
    title: 'Hot Take',
    subtitle: 'Vota in anonimo e indovina cosa pensa la stanza.',
    minimumPlayers: TAKES_MIN_PLAYERS,
    iconPath: '/assets/icons/takes.svg',
    isReady: () => true,
    module: takesGameModule as GameModule<'takes', TakesState, TakesQuestionPrivate>,
  },
  herd: {
    id: 'herd',
    playable: true,
    title: 'Mente alveare',
    subtitle: 'Pensa come il gregge oppure centra una coppia esatta.',
    minimumPlayers: HERD_MIN_PLAYERS,
    iconPath: '/assets/icons/herd.svg',
    isReady: () => true,
    module: herdGameModule as GameModule<'herd', HerdState, HerdQuestionPrivate>,
  },
  hues: {
    id: 'hues',
    playable: true,
    title: 'Sfumature',
    subtitle: 'Ascolta l’indizio a voce e scegli la sfumatura esatta.',
    minimumPlayers: HUES_MIN_PLAYERS,
    iconPath: '/assets/icons/hues.svg',
    isReady: () => true,
    module: huesGameModule as GameModule<'hues', HuesState, HuesQuestionPrivate>,
  },
  cups: {
    id: 'cups',
    playable: true,
    title: 'Bicchieri matti',
    subtitle: 'Segui i bicchieri sul tavolo da casinò e indovina dove sono i punti!',
    minimumPlayers: CUPS_MIN_PLAYERS,
    iconPath: '/assets/icons/cups.svg',
    isReady: () => true,
    module: cupsGameModule as GameModule<'cups', CupsState, CupsRoundPrivate>,
  },
  song: {
    id: 'song',
    playable: true,
    title: 'Indovina la canzone',
    subtitle: 'Scrivi il titolo per primo e canta per il bonus.',
    minimumPlayers: SONG_MIN_PLAYERS,
    iconPath: '/assets/icons/song.svg',
    isReady: () => filterAvailableSongQuestions(loadLocalSongQuestions()).length > 0,
    module: songGameModule as GameModule<'song', SongState, SongQuestionPrivate>,
  },
  year: {
    id: 'year',
    playable: true,
    title: 'Indovina l’anno',
    subtitle: 'Piazza l’evento sulla linea del tempo: vince chi ci va più vicino.',
    minimumPlayers: 2,
    iconPath: '/assets/icons/year.svg',
    isReady: () => loadYearPack().length > 0,
    module: yearGameModule as unknown as GameModule<'year', YearState, YearQuestionPrivate>,
  },
  roll: {
    id: 'roll',
    playable: true,
    title: 'Sfida Rullino',
    subtitle: 'Scegli una foto dalla galleria sul tema e vota la migliore in anonimo.',
    minimumPlayers: ROLL_MIN_PLAYERS,
    iconPath: '/assets/icons/roll.svg',
    isReady: () => loadRollPack().length > 0,
    module: rollGameModule as unknown as GameModule<'roll', RollState, RollQuestionPrivate>,
  },
  sketch: {
    id: 'sketch',
    playable: true,
    title: 'Un tratto di troppo',
    subtitle: 'Una linea a testa sullo stesso foglio: smaschera l’infiltrato!',
    minimumPlayers: SKETCH_MIN_PLAYERS,
    iconPath: '/assets/icons/sketch.svg',
    isReady: () => loadSketchPack().length > 0,
    module: sketchGameModule as unknown as GameModule<'sketch', SketchState, SketchQuestionPrivate>,
  },
  age: {
    id: 'age',
    playable: true,
    title: 'Indovina l’età',
    subtitle: 'Scegli la fascia giusta all’epoca della foto: blocca subito o aspetta l’indizio.',
    minimumPlayers: 2,
    iconPath: '/assets/icons/age.svg',
    isReady: () => loadAgePack().length > 0,
    module: ageGameModule as unknown as GameModule<'age', AgeState, AgeQuestionPrivate>,
  },
  frames: {
    id: 'frames',
    playable: true,
    title: 'Fotogrammi',
    subtitle: 'Tre fotogrammi progressivi per riconoscere l’opera prima degli altri.',
    minimumPlayers: 2,
    iconPath: '/assets/icons/frames.svg',
    isReady: () => loadFramesPack().length > 0,
    module: framesGameModule as unknown as GameModule<'frames', FramesState, FramesQuestionPrivate>,
  },
  cards: {
    id: 'cards',
    playable: false,
    title: 'Intermezzo',
    subtitle: 'La slot delle bande o Casse (solo in Serata).',
    minimumPlayers: INTERMEZZO_MIN_PLAYERS,
    iconPath: '/assets/icons/prezzo.svg',
    isReady: () => true,
    module: bandSlotIntermezzoModule,
  },
}

// Mantiene l'icona di price coerente con il file assets/icons/prezzo.svg
GAME_REGISTRY.price!.iconPath = '/assets/icons/prezzo.svg'

export function getRegisteredGame(id: GameId): RegisteredGameEntry | null {
  return GAME_REGISTRY[id] ?? null
}

export function listAvailablePlayableGames(
  songQuestionsOverride?: readonly SongQuestionPrivate[],
): {
  id: PlayableId
  title: string
  subtitle: string
  minimumPlayers: number
  iconPath: string
}[] {
  return Object.values(GAME_REGISTRY)
    .filter((entry): entry is RegisteredGameEntry => {
      if (!entry || !entry.playable || entry.id === 'cards') return false
      if (entry.id === 'song' && songQuestionsOverride !== undefined) {
        return filterAvailableSongQuestions(songQuestionsOverride).length > 0
      }
      return entry.isReady()
    })
    .map((entry) => ({
      id: entry.id as PlayableId,
      title: entry.title,
      subtitle: entry.subtitle,
      minimumPlayers: entry.minimumPlayers,
      iconPath: entry.iconPath,
    }))
}

export type AnyGameModule = GameModule<GameId, Json, Json>
