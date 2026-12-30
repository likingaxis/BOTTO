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
  HIGHER_GAME_ID,
  HIGHER_MIN_PLAYERS,
  type HigherBoardView,
  type HigherPick,
  type HigherRevealData,
} from './public.js'

export interface HigherQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  termA: string
  valueA: number
  termB: string
  valueB: number
  metricLabel: string
  periodLabel: string
  sourceLabel: string
  verificationDate: string
  [key: string]: Json
}

export interface HigherState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: HigherQuestionPrivate
  picks: Record<PlayerId, HigherPick>
  resolved: boolean
  [key: string]: Json
}

function getCorrectPick(q: HigherQuestionPrivate): HigherPick {
  return q.valueB > q.valueA ? 'higher' : 'lower'
}

function buildReveal(state: HigherState): HigherRevealData {
  const correctPick = getCorrectPick(state.question)
  const winnerPlayerIds = state.eligible.filter((id) => state.picks[id] === correctPick)
  return {
    valueB: state.question.valueB,
    correctPick,
    winnerPlayerIds,
    picks: { ...state.picks },
    metricLabel: state.question.metricLabel,
    sourceLabel: state.question.sourceLabel,
    isDemo: state.question.isDemo,
  }
}

export const higherGameModule: GameModule<'higher', HigherState, HigherQuestionPrivate> = {
  id: HIGHER_GAME_ID,
  minimumPlayers: HIGHER_MIN_PLAYERS,

  create(context: Context, content: HigherQuestionPrivate): HigherState {
    if (content.valueA === content.valueB) {
      throw new Error(`Higher question ${content.id} cannot have equal values`)
    }
    if (content.valueA < 0 || content.valueB < 0) {
      throw new Error(`Higher question ${content.id} cannot have negative values`)
    }
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      picks: {},
      resolved: false,
    }
  },

  board(state: HigherState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const assetIdA = typeof state.question.assetIdA === 'string' && state.question.assetIdA ? state.question.assetIdA : null
    const assetIdB = typeof state.question.assetIdB === 'string' && state.question.assetIdB ? state.question.assetIdB : null
    const view: HigherBoardView = {
      kind: 'higher',
      isDemo: state.question.isDemo,
      questionPrompt: `Confronta (${state.question.metricLabel}): il secondo è più alto o più basso?`,
      termA: state.question.termA,
      valueA: state.question.valueA,
      termB: state.question.termB,
      imageUrlA: assetIdA ? `/media/higher/${encodeURIComponent(assetIdA)}` : null,
      imageUrlB: assetIdB ? `/media/higher/${encodeURIComponent(assetIdB)}` : null,
      metricLabel: state.question.metricLabel,
      periodLabel: state.question.periodLabel,
      answeredCount: Object.keys(state.picks).length,
      eligibleCount: state.eligible.length,
      ...(phase === 'locked' || showReveal ? { abstainedIds: state.eligible.filter(id => !(id in state.picks)) } : {}),
      ...(phase === 'locked' ? { lockedPicks: { ...state.picks } } : {}),
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: HigherState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: giochi dal prossimo confronto.' }
    }
    if (id in state.picks) {
      return { kind: 'wait', message: 'Ricevuta. Guarda la TV.' }
    }
    return {
      kind: 'buttons',
      title: `${state.question.metricLabel}: «${state.question.termB}» rispetto a «${state.question.termA}»`,
      choices: [
        { id: 'higher', label: 'Il secondo è più ALTO' },
        { id: 'lower', label: 'Il secondo è più BASSO' },
      ],
    }
  },

  validate(state: HigherState, id: PlayerId, data: unknown): data is InputMap['higher'] {
    if (!state.eligible.includes(id)) return false
    if (id in state.picks) return false
    if (typeof data !== 'object' || data === null) return false
    const pick = (data as { pick?: unknown }).pick
    return pick === 'higher' || pick === 'lower'
  },

  answer(state: HigherState, id: PlayerId, data: InputMap['higher']): Step<HigherState> {
    if (!state.eligible.includes(id) || id in state.picks) {
      return { state, action: 'stay' }
    }
    const nextPicks: Record<PlayerId, HigherPick> = { ...state.picks, [id]: data.pick }
    const nextState: HigherState = { ...state, picks: nextPicks }
    const allAnswered =
      nextState.eligible.length > 0 && nextState.eligible.every((pid) => pid in nextPicks)
    return { state: nextState, action: allAnswered ? 'resolve' : 'stay' }
  },

  tick(state: HigherState, event: Tick): Step<HigherState> {
    if (event.kind === 'deadline') {
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }
    return { state, action: 'stay' }
  },

  score(state: HigherState): Outcome {
    const correctPick = getCorrectPick(state.question)
    const fractions: Record<PlayerId, number> = {}
    const facts: { id: string, data: Json }[] = []

    const winners: PlayerId[] = []
    for (const pid of state.eligible) {
      const ok = state.picks[pid] === correctPick
      fractions[pid] = ok ? 1 : 0
      if (ok) winners.push(pid)
    }

    const answeredCount = Object.keys(state.picks).length
    if (answeredCount > 0 && winners.length === 0) {
      facts.push({ id: 'higher.allWrong', data: { answeredCount } })
    } else if (winners.length === 1 && answeredCount >= 3) {
      facts.push({ id: 'higher.loneWinner', data: { playerId: winners[0]! } })
    }

    return {
      fractions,
      facts,
      reveal: buildReveal(state) as unknown as Json,
    }
  },
}
