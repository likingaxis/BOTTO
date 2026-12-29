import type {
  Context,
  GameModule,
  InputMap,
  Json,
  Outcome,
  Phase,
  PlayerId,
  Prompt,
  Step,
  Tick,
} from '../../shared/contracts.js'
import {
  CARDS_GAME_ID,
  INTERMEZZO_MIN_PLAYERS,
  selectLastPlaceCandidate,
  type ChestsBoardView,
  type ChestsRevealData,
} from './public.js'

export interface ChestsContentPrivate {
  variant: 'chests'
  priorIntermezzoCounts: Record<PlayerId, number>
  [key: string]: Json
}

export interface ChestsState {
  sessionId: string
  roundId: string
  variant: 'chests'
  eligible: PlayerId[]
  chosenPlayerId: PlayerId
  prizes: [0 | 25 | 50, 0 | 25 | 50, 0 | 25 | 50]
  selectedSlot: 0 | 1 | 2 | null
  resolved: boolean
  [key: string]: Json
}

function shufflePrizes(draws: readonly number[]): [0 | 25 | 50, 0 | 25 | 50, 0 | 25 | 50] {
  const arr: (0 | 25 | 50)[] = [0, 25, 50]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const r = draws[i] ?? 0.5
    const j = Math.abs(Math.floor(r * (i + 1))) % (i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return [arr[0]!, arr[1]!, arr[2]!]
}

function buildReveal(state: ChestsState): ChestsRevealData {
  const awardedPoints: 0 | 25 | 50 =
    state.selectedSlot !== null ? state.prizes[state.selectedSlot]! : 0
  return {
    chosenPlayerId: state.chosenPlayerId,
    selectedSlot: state.selectedSlot,
    prizes: state.prizes,
    awardedPoints,
  }
}

export const chestsIntermezzoModule: GameModule<'cards', ChestsState, ChestsContentPrivate> = {
  id: CARDS_GAME_ID,
  minimumPlayers: INTERMEZZO_MIN_PLAYERS,

  create(context: Context, content: ChestsContentPrivate): ChestsState {
    if (context.active.length < INTERMEZZO_MIN_PLAYERS) {
      throw new Error('Casse richiede almeno 3 giocatori attivi')
    }
    const chosen = selectLastPlaceCandidate({
      eligible: context.active,
      priorScores: context.priorScores,
      priorIntermezzoCounts: content.priorIntermezzoCounts,
      drawSeed: context.draws[0] ?? 0.25,
    })
    if (!chosen) throw new Error('Nessun candidato per Casse')

    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      variant: 'chests',
      eligible: [...context.active],
      chosenPlayerId: chosen,
      prizes: shufflePrizes(context.draws.slice(1)),
      selectedSlot: null,
      resolved: false,
    }
  },

  board(state: ChestsState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const view: ChestsBoardView = {
      kind: 'cards',
      variant: 'chests',
      chosenPlayerId: state.chosenPlayerId,
      questionPrompt: 'Tre casse: scegli quale aprire! Gli altri consigliano a voce.',
      selectedSlot: state.selectedSlot,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: ChestsState, id: PlayerId): Prompt {
    if (id === state.chosenPlayerId && state.selectedSlot === null) {
      return { kind: 'cards' }
    }
    if (id === state.chosenPlayerId) {
      return { kind: 'wait', message: 'Cassa scelta! Guarda la TV.' }
    }
    return { kind: 'wait', message: 'Consiglia a voce quale cassa aprire!' }
  },

  validate(state: ChestsState, id: PlayerId, data: unknown): data is InputMap['cards'] {
    if (state.resolved || state.selectedSlot !== null) return false
    if (id !== state.chosenPlayerId) return false
    if (typeof data !== 'object' || data === null) return false
    const slot = (data as { slot?: unknown }).slot
    return slot === 0 || slot === 1 || slot === 2
  },

  answer(state: ChestsState, id: PlayerId, data: InputMap['cards']): Step<ChestsState> {
    if (id !== state.chosenPlayerId || state.selectedSlot !== null || !('slot' in data)) {
      return { state, action: 'stay' }
    }
    return {
      state: { ...state, selectedSlot: data.slot, resolved: true },
      action: 'resolve',
    }
  },

  tick(state: ChestsState, event: Tick): Step<ChestsState> {
    if (event.kind === 'deadline') {
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }
    return { state, action: 'stay' }
  },

  score(state: ChestsState): Outcome {
    const reveal = buildReveal(state)
    return {
      fractions: {},
      cardBonus: {
        playerId: state.chosenPlayerId,
        points: reveal.awardedPoints,
      },
      facts: [
        {
          id: 'cards.opened',
          data: {
            playerId: state.chosenPlayerId,
            slot: state.selectedSlot,
            points: reveal.awardedPoints,
          },
        },
      ],
      reveal: reveal as unknown as Json,
    }
  },
}
