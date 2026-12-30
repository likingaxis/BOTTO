import { CUPS_SETTLE_MS } from './public.js'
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
  computeFinalCupsPrizes,
  CUPS_GAME_ID,
  CUPS_MIN_PLAYERS,
  CUPS_PRIZE_META,
  type CupsBoardView,
  type CupsPrizeKind,
  type CupsRevealData,
  type CupsStepName,
} from './public.js'

export interface CupsRoundPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  roundTitle: string
  cupCount: number
  initialPrizes: CupsPrizeKind[]
  swaps: [number, number][]
  swapDurationMs: number
  [key: string]: Json
}

export interface CupsState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  round: CupsRoundPrivate
  stepName: CupsStepName
  shuffleStartedAtMs: number | null
  picks: Record<PlayerId, number>
  resolved: boolean
  [key: string]: Json
}

export function computeShuffleTotalMs(round: CupsRoundPrivate): number {
  return round.swaps.length * round.swapDurationMs + CUPS_SETTLE_MS
}

function buildReveal(state: CupsState): CupsRevealData {
  const finalPrizes = computeFinalCupsPrizes(state.round.initialPrizes, state.round.swaps)
  const picksBySlot: Record<number, PlayerId[]> = {}
  for (let i = 0; i < state.round.cupCount; i += 1) {
    picksBySlot[i] = []
  }
  const winnerPlayerIds: PlayerId[] = []
  for (const pid of state.eligible) {
    const chosen = state.picks[pid]
    if (chosen !== undefined && chosen >= 0 && chosen < state.round.cupCount) {
      picksBySlot[chosen]!.push(pid)
      if (finalPrizes[chosen] === 'jackpot') {
        winnerPlayerIds.push(pid)
      }
    }
  }

  return {
    finalPrizes,
    picksBySlot,
    winnerPlayerIds,
    roundTitle: state.round.roundTitle,
    isDemo: state.round.isDemo,
  }
}

export const cupsGameModule: GameModule<'cups', CupsState, CupsRoundPrivate> = {
  id: CUPS_GAME_ID,
  minimumPlayers: CUPS_MIN_PLAYERS,

  create(context: Context, content: CupsRoundPrivate): CupsState {
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      round: content,
      stepName: 'peek',
      shuffleStartedAtMs: null,
      picks: {},
      resolved: false,
    }
  },

  board(state: CupsState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const promptByStep: Record<CupsStepName, string> = {
      peek: 'Occhio alla TV: memorizza dove sono i punti!',
      shuffle: 'Non staccare gli occhi dai bicchieri…',
      pick: 'Dove sono finiti i punti? Scegli sul telefono!',
    }

    const view: CupsBoardView = {
      kind: 'cups',
      isDemo: state.round.isDemo,
      stepName: state.stepName,
      roundTitle: state.round.roundTitle,
      cupCount: state.round.cupCount,
      initialPrizes: phase === 'open' && state.stepName === 'peek' ? [...state.round.initialPrizes] : [],
      ...(phase === 'locked' ? {lockedPicks: buildReveal(state).picksBySlot} : {}),
      swaps: state.stepName === 'shuffle' ? state.round.swaps.map(([a, b]) => [a, b]) : [],
      swapDurationMs: state.round.swapDurationMs,
      shuffleStartedAtMs: state.shuffleStartedAtMs,
      questionPrompt: showReveal ? 'Su i bicchieri: vediamo chi ha l’occhio di falco!' : promptByStep[state.stepName],
      answeredCount: Object.keys(state.picks).length,
      eligibleCount: state.eligible.length,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: CupsState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: giochi dal prossimo giro di bicchieri.' }
    }
    if (state.stepName === 'peek') {
      return { kind: 'wait', message: 'Guarda la TV! Memorizza dove sono nascosti i punti…' }
    }
    if (state.stepName === 'shuffle') {
      return { kind: 'wait', message: 'Segui i bicchieri sulla TV: stanno girando!' }
    }
    if (id in state.picks) {
      return { kind: 'wait', message: `Hai scelto il bicchiere ${state.picks[id]! + 1}. Guarda la TV!` }
    }
    return {
      kind: 'buttons',
      title: 'Dov’è la coppa?',
      choices: Array.from({ length: state.round.cupCount }, (_, i) => ({
        id: String(i),
        label: `Bicchiere ${i + 1}`,
      })),
    }
  },

  validate(state: CupsState, id: PlayerId, data: unknown): data is InputMap['cups'] {
    if (state.resolved || state.stepName !== 'pick') return false
    if (!state.eligible.includes(id) || id in state.picks) return false
    if (typeof data !== 'object' || data === null) return false
    const slot = (data as { slot?: unknown }).slot
    return typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < state.round.cupCount
  },

  answer(state: CupsState, id: PlayerId, data: InputMap['cups']): Step<CupsState> {
    if (state.resolved || state.stepName !== 'pick' || !state.eligible.includes(id) || id in state.picks) {
      return { state, action: 'stay' }
    }
    const nextPicks = { ...state.picks, [id]: data.slot }
    const allPicked = state.eligible.length > 0 && state.eligible.every((pid) => pid in nextPicks)
    return {
      state: { ...state, picks: nextPicks, resolved: allPicked },
      action: allPicked ? 'resolve' : 'stay',
    }
  },

  tick(state: CupsState, event: Tick): Step<CupsState> {
    if (event.kind === 'deadline') {
      if (state.stepName === 'peek') {
        return {
          state: { ...state, stepName: 'shuffle' },
          action: 'nextStep',
        }
      }
      if (state.stepName === 'shuffle') {
        return {
          state: { ...state, stepName: 'pick' },
          action: 'nextStep',
        }
      }
      return {
        state: { ...state, resolved: true },
        action: 'resolve',
      }
    }
    return { state, action: 'stay' }
  },

  score(state: CupsState): Outcome {
    const finalPrizes = computeFinalCupsPrizes(state.round.initialPrizes, state.round.swaps)
    const fractions: Record<PlayerId, number> = {}
    let emptyCount = 0
    let jackpotCount = 0

    for (const pid of state.eligible) {
      const chosen = state.picks[pid]
      if (chosen === undefined || chosen < 0 || chosen >= finalPrizes.length) {
        fractions[pid] = 0
        continue
      }
      const prize = finalPrizes[chosen]!
      fractions[pid] = CUPS_PRIZE_META[prize].fraction
      if (prize === 'jackpot') jackpotCount += 1
      if (prize === 'empty') emptyCount += 1
    }

    const facts: { id: string, data: Json }[] = [
      { id: 'cups.summary', data: { jackpotCount, emptyCount, cupCount: state.round.cupCount } },
    ]
    if (jackpotCount === 0 && Object.keys(state.picks).length > 0) {
      facts.push({ id: 'cups.allFooled', data: { count: Object.keys(state.picks).length } })
    }

    return {
      fractions,
      facts,
      reveal: buildReveal(state) as unknown as Json,
    }
  },
}
