import type {
  Context,
  Json,
  Outcome,
  Phase,
  PlayerId,
  Step,
  Tick,
} from '../../shared/contracts.js'
import {
  computeYearFraction,
  YEAR_GAME_ID,
  YEAR_MAX_VALUE,
  YEAR_MIN_PLAYERS,
  YEAR_MIN_VALUE,
  YEAR_OPEN_DURATION_MS,
  type YearBoardView,
  type YearInput,
  type YearOffEraHighlight,
  type YearPrompt,
  type YearRevealData,
  type YearRevealEntry,
} from './public.js'

/**
 * Scheda privata lato server per Indovina l'anno.
 * `year` e `sourceLabel` non devono MAI essere esposti prima del reveal.
 */
export interface YearQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  event: string
  year: number
  category: string
  sourceLabel: string
  assetId: string | null
  assetPath: string | null
  [key: string]: Json
}

export interface YearState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: YearQuestionPrivate
  estimates: Record<PlayerId, number>
  resolved: boolean
  [key: string]: Json
}

function buildReveal(state: YearState): YearRevealData {
  const target = state.question.year
  const entries: YearRevealEntry[] = Object.entries(state.estimates).map(([playerId, estimatedYear]) => {
    const diffYears = estimatedYear - target
    const absDiffYears = Math.abs(diffYears)
    return {
      playerId,
      estimatedYear,
      diffYears,
      absDiffYears,
      fraction: computeYearFraction(estimatedYear, target),
    }
  })

  entries.sort((a, b) => {
    if (a.absDiffYears !== b.absDiffYears) return a.absDiffYears - b.absDiffYears
    return a.playerId.localeCompare(b.playerId)
  })

  const minAbsDiff = entries.length > 0 ? entries[0]!.absDiffYears : null
  const closestPlayerIds =
    minAbsDiff === null
      ? []
      : entries.filter((e) => e.absDiffYears === minAbsDiff).map((e) => e.playerId)

  // Stima più fuori epoca (solo se almeno una stima ha distanza > 0 e si distingue dal vincitore)
  let mostOffEra: YearOffEraHighlight | null = null
  if (entries.length > 0) {
    const farthest = entries[entries.length - 1]!
    if (farthest.absDiffYears > 0 && (entries.length === 1 || farthest.absDiffYears > (minAbsDiff ?? 0))) {
      mostOffEra = {
        playerId: farthest.playerId,
        estimatedYear: farthest.estimatedYear,
        diffYears: farthest.diffYears,
        absDiffYears: farthest.absDiffYears,
      }
    }
  }

  return {
    targetYear: target,
    sourceLabel: state.question.sourceLabel,
    isDemo: state.question.isDemo,
    entries,
    closestPlayerIds,
    mostOffEra,
  }
}

export const yearGameModule = {
  id: YEAR_GAME_ID,
  minimumPlayers: YEAR_MIN_PLAYERS,
  openDurationMs: YEAR_OPEN_DURATION_MS,

  create(context: Context, content: YearQuestionPrivate): YearState {
    if (!Number.isInteger(content.year) || content.year < YEAR_MIN_VALUE || content.year > YEAR_MAX_VALUE) {
      throw new Error(`Year question ${content.id} has invalid target year`)
    }
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      estimates: {},
      resolved: false,
    }
  },

  board(state: YearState, phase: Phase): YearBoardView {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const answeredIds = Object.keys(state.estimates)
    return {
      kind: 'year',
      questionId: state.question.id,
      event: state.question.event,
      category: state.question.category,
      assetUrl: state.question.assetId ? `/media/year/${state.question.assetId}` : null,
      isDemo: state.question.isDemo,
      answeredCount: answeredIds.length,
      eligibleCount: state.eligible.length,
      answeredPlayerIds: answeredIds,
      previewYears: phase === 'locked' ? Object.values(state.estimates).sort((a,b) => a-b) : null,
      reveal: showReveal ? buildReveal(state) : null,
    }
  },

  prompt(state: YearState, id: PlayerId): YearPrompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Entrerai nel gioco dalla prossima domanda.' }
    }
    if (state.resolved) {
      return { kind: 'wait', message: 'Risultato sulla TV!' }
    }
    if (state.estimates[id] !== undefined) {
      return { kind: 'wait', message: 'Anno registrato! Attendi gli altri giocatori.' }
    }
    return {
      kind: 'year',
      minYear: YEAR_MIN_VALUE,
      maxYear: YEAR_MAX_VALUE,
      title: 'In che anno è successo?',
    }
  },

  validate(state: YearState, id: PlayerId, data: unknown): data is YearInput {
    if (state.resolved) return false
    if (!state.eligible.includes(id)) return false
    if (state.estimates[id] !== undefined) return false
    if (typeof data !== 'object' || data === null) return false
    const year = (data as Record<string, unknown>).year
    return typeof year === 'number' && Number.isInteger(year) && year >= YEAR_MIN_VALUE && year <= YEAR_MAX_VALUE
  },

  answer(state: YearState, id: PlayerId, data: YearInput): Step<YearState> {
    if (state.resolved || !state.eligible.includes(id) || state.estimates[id] !== undefined) {
      return { state, action: 'stay' }
    }
    const nextEstimates: Record<PlayerId, number> = {
      ...state.estimates,
      [id]: data.year,
    }
    const allAnswered = state.eligible.length > 0 && state.eligible.every((pid) => nextEstimates[pid] !== undefined)
    const nextState: YearState = {
      ...state,
      estimates: nextEstimates,
      resolved: allAnswered,
    }
    return { state: nextState, action: allAnswered ? 'resolve' : 'stay' }
  },

  tick(state: YearState, event: Tick): Step<YearState> {
    if (state.resolved) return { state, action: 'stay' }
    if (event.kind === 'deadline') {
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }
    if (event.kind === 'left') {
      const nextEligible = state.eligible.filter((pid) => pid !== event.playerId)
      const allAnswered = nextEligible.length > 0 && nextEligible.every((pid) => state.estimates[pid] !== undefined)
      const nextState: YearState = {
        ...state,
        eligible: nextEligible,
        resolved: allAnswered,
      }
      return { state: nextState, action: allAnswered ? 'resolve' : 'stay' }
    }
    return { state, action: 'stay' }
  },

  score(state: YearState): Outcome {
    const reveal = buildReveal(state)
    const fractions: Record<PlayerId, number> = {}
    for (const entry of reveal.entries) {
      fractions[entry.playerId] = entry.fraction
    }
    const facts: { id: string; data: Json }[] = [
      {
        id: 'year_result',
        data: {
          questionId: state.question.id,
          targetYear: reveal.targetYear,
          closestPlayerIds: reveal.closestPlayerIds,
          mostOffEra: reveal.mostOffEra,
        },
      },
    ]
    return { fractions, facts, reveal }
  },
}
