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
  computeTakesFraction,
  TAKES_GAME_ID,
  TAKES_MIN_PLAYERS,
  TAKES_MIN_VALID_VOTES,
  type TakesBoardView,
  type TakesRevealData,
  type TakesRevealEstimate,
  type TakesStepName,
} from './public.js'

export interface TakesQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  statement: string
  isGuestSubmitted: boolean
  [key: string]: Json
}

/**
 * Per tutelare l'anonimato:
 * - `votedPlayerIds` registra solo CHI ha votato (per impedire doppi voti e tenere il denominatore).
 * - `yesVotes` e `noVotes` conservano esclusivamente i contatori aggregati (mai il voto del singolo giocatore).
 * - `estimates` conserva le stime percentuali (passo 2) usate per i punti.
 */
export interface TakesState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: TakesQuestionPrivate
  stepName: TakesStepName
  votedPlayerIds: PlayerId[]
  yesVotes: number
  noVotes: number
  estimates: Record<PlayerId, number>
  cancelledInsufficientVotes: boolean
  resolved: boolean
  [key: string]: Json
}

function buildReveal(state: TakesState): TakesRevealData {
  const totalVotes = state.yesVotes + state.noVotes
  if (state.cancelledInsufficientVotes || totalVotes < TAKES_MIN_VALID_VOTES) {
    return {
      cancelledInsufficientVotes: true,
      validVotes: totalVotes,
      yesCount: null,
      noCount: null,
      exactYesPercent: null,
      estimates: [],
      isDemo: state.question.isDemo,
    }
  }

  const exactYesPercent = (state.yesVotes / totalVotes) * 100
  const estimates: TakesRevealEstimate[] = Object.entries(state.estimates).map(([playerId, percent]) => ({
    playerId,
    percent,
    diffPercent: percent - exactYesPercent,
    fraction: computeTakesFraction(percent, exactYesPercent),
  }))

  estimates.sort((a, b) => {
    const diff = Math.abs(a.diffPercent) - Math.abs(b.diffPercent)
    if (diff !== 0) return diff
    return a.playerId.localeCompare(b.playerId)
  })

  return {
    cancelledInsufficientVotes: false,
    validVotes: totalVotes,
    yesCount: state.yesVotes,
    noCount: state.noVotes,
    exactYesPercent,
    estimates,
    isDemo: state.question.isDemo,
  }
}

export const takesGameModule: GameModule<'takes', TakesState, TakesQuestionPrivate> = {
  id: TAKES_GAME_ID,
  minimumPlayers: TAKES_MIN_PLAYERS,

  create(context: Context, content: TakesQuestionPrivate): TakesState {
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      stepName: 'vote',
      votedPlayerIds: [],
      yesVotes: 0,
      noVotes: 0,
      estimates: {},
      cancelledInsufficientVotes: false,
      resolved: false,
    }
  },

  board(state: TakesState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const answeredCount =
      state.stepName === 'vote'
        ? state.votedPlayerIds.length
        : Object.keys(state.estimates).length

    // Mai esporre yesVotes / noVotes / percentuali prima del reveal finale
    const view: TakesBoardView = {
      kind: 'takes',
      isDemo: state.question.isDemo,
      stepName: state.stepName,
      statement: state.question.statement,
      ...(typeof state.question.highlight === 'string' && state.question.highlight
        ? { highlight: state.question.highlight }
        : {}),
      questionPrompt:
        state.stepName === 'vote'
          ? 'Sei d’accordo? Vota in anonimo!'
          : 'Secondo te, che percentuale della stanza ha detto SÌ?',
      answeredCount,
      eligibleCount: state.eligible.length,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: TakesState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: giochi dal prossimo Hot Take.' }
    }
    if (state.stepName === 'vote') {
      if (state.votedPlayerIds.includes(id)) {
        return { kind: 'wait', message: 'Voto anonimo ricevuto. Attendi il passo 2…' }
      }
      return {
        kind: 'buttons',
        title: state.question.statement,
        choices: [
          { id: 'yes', label: 'Sì, sono d’accordo' },
          { id: 'no', label: 'No, non sono d’accordo' },
        ],
      }
    }

    if (id in state.estimates) {
      return { kind: 'wait', message: 'Previsione ricevuta. Guarda la TV!' }
    }
    return {
      kind: 'percent',
      title: 'Quanti in sala hanno detto SÌ? (0–100%)',
    }
  },

  validate(state: TakesState, id: PlayerId, data: unknown): data is InputMap['takes'] {
    if (!state.eligible.includes(id)) return false
    if (typeof data !== 'object' || data === null) return false

    if (state.stepName === 'vote') {
      if (state.votedPlayerIds.includes(id)) return false
      return typeof (data as { vote?: unknown }).vote === 'boolean'
    }

    if (id in state.estimates) return false
    const pct = (data as { percent?: unknown }).percent
    return typeof pct === 'number' && Number.isInteger(pct) && pct >= 0 && pct <= 100
  },

  answer(state: TakesState, id: PlayerId, data: InputMap['takes']): Step<TakesState> {
    if (!state.eligible.includes(id)) return { state, action: 'stay' }

    if (state.stepName === 'vote' && 'vote' in data) {
      if (state.votedPlayerIds.includes(id)) return { state, action: 'stay' }
      const nextVoted = [...state.votedPlayerIds, id]
      const nextYes = state.yesVotes + (data.vote ? 1 : 0)
      const nextNo = state.noVotes + (data.vote ? 0 : 1)
      const nextState: TakesState = {
        ...state,
        votedPlayerIds: nextVoted,
        yesVotes: nextYes,
        noVotes: nextNo,
      }
      const allVoted =
        nextState.eligible.length > 0 &&
        nextState.eligible.every((pid) => nextVoted.includes(pid))
      if (allVoted) {
        if (nextYes + nextNo < TAKES_MIN_VALID_VOTES) {
          return {
            state: { ...nextState, cancelledInsufficientVotes: true, resolved: true },
            action: 'resolve',
          }
        }
        return {
          state: { ...nextState, stepName: 'estimate' },
          action: 'nextStep',
        }
      }
      return { state: nextState, action: 'stay' }
    }

    if (state.stepName === 'estimate' && 'percent' in data) {
      if (id in state.estimates) return { state, action: 'stay' }
      const nextEstimates: Record<PlayerId, number> = {
        ...state.estimates,
        [id]: data.percent,
      }
      const nextState: TakesState = { ...state, estimates: nextEstimates }
      const allEstimated =
        nextState.eligible.length > 0 &&
        nextState.eligible.every((pid) => pid in nextEstimates)
      return { state: nextState, action: allEstimated ? 'resolve' : 'stay' }
    }

    return { state, action: 'stay' }
  },

  tick(state: TakesState, event: Tick): Step<TakesState> {
    if (event.kind === 'deadline') {
      if (state.stepName === 'vote') {
        const totalVotes = state.yesVotes + state.noVotes
        if (totalVotes < TAKES_MIN_VALID_VOTES) {
          return {
            state: { ...state, cancelledInsufficientVotes: true, resolved: true },
            action: 'resolve',
          }
        }
        return {
          state: { ...state, stepName: 'estimate' },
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

  score(state: TakesState): Outcome {
    const fractions: Record<PlayerId, number> = {}
    const facts: { id: string, data: Json }[] = []
    const totalVotes = state.yesVotes + state.noVotes

    if (state.cancelledInsufficientVotes || totalVotes < TAKES_MIN_VALID_VOTES) {
      for (const pid of state.eligible) fractions[pid] = 0
      facts.push({ id: 'takes.cancelled', data: { validVotes: totalVotes } })
      return {
        fractions,
        facts,
        reveal: buildReveal(state) as unknown as Json,
      }
    }

    const exactYesPercent = (state.yesVotes / totalVotes) * 100
    for (const pid of state.eligible) {
      const est = state.estimates[pid]
      fractions[pid] = typeof est === 'number' ? computeTakesFraction(est, exactYesPercent) : 0
    }

    if (state.yesVotes === totalVotes || state.noVotes === totalVotes) {
      facts.push({ id: 'takes.unanimous', data: { yes: state.yesVotes === totalVotes } })
    }

    return {
      fractions,
      facts,
      reveal: buildReveal(state) as unknown as Json,
    }
  },
}
