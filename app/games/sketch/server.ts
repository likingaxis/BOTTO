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
  isValidSketchPoint,
  SKETCH_COLORS,
  SKETCH_DISCUSS_DURATION_MS,
  SKETCH_GAME_ID,
  SKETCH_MAX_POINTS,
  SKETCH_MIN_PLAYERS,
  SKETCH_MIN_POINTS,
  SKETCH_TURN_DURATION_MS,
  SKETCH_VOTE_DURATION_MS,
  type SketchBoardView,
  type SketchInput,
  type SketchOutcomeKind,
  type SketchPrompt,
  type SketchRevealData,
  type SketchStepName,
  type SketchStroke,
} from './public.js'

/**
 * Scheda privata lato server per Un tratto di troppo.
 * `word` non deve MAI essere esposta su TV o all'infiltrato prima del reveal.
 */
export interface SketchQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  category: string
  word: string
  [key: string]: Json
}

export interface SketchState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: SketchQuestionPrivate
  infiltratorPlayerId: PlayerId
  playerColors: Record<PlayerId, string>
  drawOrder: PlayerId[]
  currentTurnIndex: number
  strokes: SketchStroke[]
  skippedPlayerIds: PlayerId[]
  stepName: SketchStepName
  votes: Record<PlayerId, PlayerId>
  runoffCandidates: PlayerId[]
  runoffVotes: Record<PlayerId, PlayerId>
  outcome: SketchOutcomeKind | null
  accusedPlayerId: PlayerId | null
  cancelledInfiltratorLeft: boolean
  resolved: boolean
  [key: string]: Json
}

function advanceDrawTurn(state: SketchState): Step<SketchState> {
  let nextIdx = state.currentTurnIndex + 1
  while (nextIdx < state.drawOrder.length && !state.eligible.includes(state.drawOrder[nextIdx]!)) {
    nextIdx += 1
  }
  if (nextIdx >= state.drawOrder.length) {
    return {
      state: {
        ...state,
        currentTurnIndex: nextIdx,
        stepName: 'discuss',
      },
      action: 'nextStep',
    }
  }
  return {
    state: {
      ...state,
      currentTurnIndex: nextIdx,
    },
    action: 'nextStep',
  }
}

function tallyVotes(votes: Record<PlayerId, PlayerId>, allowedCandidates: readonly PlayerId[]): {
  topCandidates: PlayerId[]
  maxVotes: number
} {
  const counts = new Map<PlayerId, number>()
  for (const cand of allowedCandidates) counts.set(cand, 0)
  for (const target of Object.values(votes)) {
    if (counts.has(target)) {
      counts.set(target, (counts.get(target) ?? 0) + 1)
    }
  }
  let maxVotes = 0
  for (const c of counts.values()) {
    if (c > maxVotes) maxVotes = c
  }
  if (maxVotes === 0) return { topCandidates: [], maxVotes: 0 }
  const topCandidates = [...counts.entries()]
    .filter(([, c]) => c === maxVotes)
    .map(([pid]) => pid)
    .sort()
  return { topCandidates, maxVotes }
}

function resolveVotingRound(state: SketchState): Step<SketchState> {
  const isRunoff = state.stepName === 'runoff'
  const activeVotes = isRunoff ? state.runoffVotes : state.votes
  const candidates = isRunoff ? state.runoffCandidates : state.eligible
  const { topCandidates, maxVotes } = tallyVotes(activeVotes, candidates)

  if (maxVotes === 0) {
    return {
      state: {
        ...state,
        outcome: 'no_votes',
        accusedPlayerId: null,
        resolved: true,
      },
      action: 'resolve',
    }
  }

  if (topCandidates.length > 1) {
    if (!isRunoff) {
      // Prima parità -> ballottaggio unico tra i pari al primo posto
      return {
        state: {
          ...state,
          stepName: 'runoff',
          runoffCandidates: topCandidates,
          runoffVotes: {},
        },
        action: 'nextStep',
      }
    }
    // Seconda parità -> nessun premio
    return {
      state: {
        ...state,
        outcome: 'tie_no_award',
        accusedPlayerId: null,
        resolved: true,
      },
      action: 'resolve',
    }
  }

  const accused = topCandidates[0]!
  const caught = accused === state.infiltratorPlayerId
  return {
    state: {
      ...state,
      outcome: caught ? 'infiltrator_caught' : 'infiltrator_escaped',
      accusedPlayerId: accused,
      resolved: true,
    },
    action: 'resolve',
  }
}

function computeWinnersAndFractions(state: SketchState): {
  fractions: Record<PlayerId, number>
  winnerPlayerIds: PlayerId[]
} {
  const fractions: Record<PlayerId, number> = {}
  if (state.outcome === 'infiltrator_caught') {
    const finalVotes = state.runoffCandidates.length > 0 ? state.runoffVotes : state.votes
    const winners: PlayerId[] = []
    for (const [voterId, targetId] of Object.entries(finalVotes)) {
      if (targetId === state.infiltratorPlayerId) {
        fractions[voterId] = 1
        winners.push(voterId)
      }
    }
    return { fractions, winnerPlayerIds: winners.sort() }
  }
  if (state.outcome === 'infiltrator_escaped') {
    fractions[state.infiltratorPlayerId] = 1
    return { fractions, winnerPlayerIds: [state.infiltratorPlayerId] }
  }
  return { fractions, winnerPlayerIds: [] }
}

function buildReveal(state: SketchState): SketchRevealData {
  const { winnerPlayerIds } = computeWinnersAndFractions(state)
  return {
    outcome: state.outcome ?? 'no_votes',
    category: state.question.category,
    word: state.question.word,
    infiltratorPlayerId: state.infiltratorPlayerId,
    accusedPlayerId: state.accusedPlayerId,
    votes: { ...state.votes },
    runoffVotes: state.runoffCandidates.length > 0 ? { ...state.runoffVotes } : null,
    winnerPlayerIds,
    isDemo: state.question.isDemo,
  }
}

export const sketchGameModule = {
  id: SKETCH_GAME_ID,
  minimumPlayers: SKETCH_MIN_PLAYERS,
  turnDurationMs: SKETCH_TURN_DURATION_MS,
  discussDurationMs: SKETCH_DISCUSS_DURATION_MS,
  voteDurationMs: SKETCH_VOTE_DURATION_MS,

  create(context: Context, content: SketchQuestionPrivate): SketchState {
    if (context.active.length < SKETCH_MIN_PLAYERS) {
      throw new Error(`Sketch requires at least ${SKETCH_MIN_PLAYERS} active players`)
    }
    const eligible = [...context.active]
    const rawDraw = context.draws[0] ?? 0
    const normalized = Number.isFinite(rawDraw) ? Math.abs(rawDraw % 1) : 0
    const infiltratorIdx = Math.floor(normalized * eligible.length) % eligible.length
    const infiltratorPlayerId = eligible[infiltratorIdx]!

    const playerColors: Record<PlayerId, string> = {}
    for (let i = 0; i < eligible.length; i += 1) {
      playerColors[eligible[i]!] = SKETCH_COLORS[i % SKETCH_COLORS.length]!
    }

    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible,
      question: content,
      infiltratorPlayerId,
      playerColors,
      drawOrder: [...eligible],
      currentTurnIndex: 0,
      strokes: [],
      skippedPlayerIds: [],
      stepName: 'draw',
      votes: {},
      runoffCandidates: [],
      runoffVotes: {},
      outcome: null,
      accusedPlayerId: null,
      cancelledInfiltratorLeft: false,
      resolved: false,
    }
  },

  board(state: SketchState, phase: Phase): SketchBoardView {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const currentDrawerId =
      state.stepName === 'draw' && state.currentTurnIndex < state.drawOrder.length
        ? state.drawOrder[state.currentTurnIndex]!
        : null
    const activeVotes = state.stepName === 'runoff' ? state.runoffVotes : state.votes
    return {
      kind: 'sketch',
      questionId: state.question.id,
      category: state.question.category,
      isDemo: state.question.isDemo,
      stepName: state.stepName,
      currentDrawerId,
      currentTurnIndex: state.currentTurnIndex,
      totalTurns: state.drawOrder.length,
      strokes: state.strokes,
      playerColors: state.playerColors,
      votedCount: Object.keys(activeVotes).length,
      eligibleCount: state.eligible.length,
      runoffCandidates: state.runoffCandidates,
      cancelledInfiltratorLeft: state.cancelledInfiltratorLeft,
      reveal: showReveal ? buildReveal(state) : null,
    }
  },

  prompt(state: SketchState, id: PlayerId): SketchPrompt {
    if (!state.eligible.includes(id)) {
      return {
        kind: 'wait',
        message: 'Entrerai nel gioco dalla prossima mano.',
        category: state.question.category,
        secretWord: null,
      }
    }
    const secretWord = id === state.infiltratorPlayerId ? null : state.question.word

    if (state.resolved) {
      return {
        kind: 'wait',
        message: 'Risultato sulla TV!',
        category: state.question.category,
        secretWord,
      }
    }

    if (state.stepName === 'draw') {
      const currentDrawerId = state.drawOrder[state.currentTurnIndex]
      if (currentDrawerId === id) {
        return {
          kind: 'sketchDraw',
          category: state.question.category,
          secretWord,
          color: state.playerColors[id] ?? SKETCH_COLORS[0],
          maxPoints: SKETCH_MAX_POINTS,
          strokes: state.strokes,
        }
      }
      return {
        kind: 'wait',
        message: 'Guarda la lavagna sulla TV: attendi il tuo turno.',
        category: state.question.category,
        secretWord,
      }
    }

    if (state.stepName === 'discuss') {
      return {
        kind: 'wait',
        message: 'Osservate il disegno e scoprite chi non conosceva la parola!',
        category: state.question.category,
        secretWord,
      }
    }

    // 'vote' | 'runoff'
    const isRunoff = state.stepName === 'runoff'
    const activeVotes = isRunoff ? state.runoffVotes : state.votes
    if (activeVotes[id] !== undefined) {
      return {
        kind: 'wait',
        message: 'Accusa registrata! Attendi gli altri voti.',
        category: state.question.category,
        secretWord,
      }
    }
    const baseCandidates = isRunoff ? state.runoffCandidates : state.eligible
    const candidates = baseCandidates.filter((pid) => pid !== id)
    return {
      kind: 'sketchVote',
      category: state.question.category,
      isRunoff,
      candidates,
    }
  },

  validate(state: SketchState, id: PlayerId, data: unknown): data is SketchInput {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (typeof data !== 'object' || data === null) return false
    const obj = data as Record<string, unknown>

    if (state.stepName === 'draw') {
      if (state.drawOrder[state.currentTurnIndex] !== id) return false
      if (state.strokes.some((s) => s.playerId === id)) return false
      if (!Array.isArray(obj.points)) return false
      if (obj.points.length < SKETCH_MIN_POINTS || obj.points.length > SKETCH_MAX_POINTS) return false
      return obj.points.every((pt) => isValidSketchPoint(pt))
    }

    if (state.stepName === 'vote' || state.stepName === 'runoff') {
      const isRunoff = state.stepName === 'runoff'
      const activeVotes = isRunoff ? state.runoffVotes : state.votes
      if (activeVotes[id] !== undefined) return false
      if (typeof obj.accusePlayerId !== 'string') return false
      if (obj.accusePlayerId === id) return false
      const allowed = isRunoff ? state.runoffCandidates : state.eligible
      return allowed.includes(obj.accusePlayerId)
    }

    return false
  },

  answer(state: SketchState, id: PlayerId, data: SketchInput): Step<SketchState> {
    if (!this.validate(state, id, data)) return { state, action: 'stay' }

    if (state.stepName === 'draw' && 'points' in data) {
      const stroke: SketchStroke = {
        playerId: id,
        color: state.playerColors[id] ?? SKETCH_COLORS[0],
        turnIndex: state.currentTurnIndex,
        points: data.points.map((p) => ({
          x: Number(p.x.toFixed(4)),
          y: Number(p.y.toFixed(4)),
        })),
      }
      const nextState: SketchState = {
        ...state,
        strokes: [...state.strokes, stroke],
      }
      return advanceDrawTurn(nextState)
    }

    if ((state.stepName === 'vote' || state.stepName === 'runoff') && 'accusePlayerId' in data) {
      const isRunoff = state.stepName === 'runoff'
      if (isRunoff) {
        const nextRunoffVotes: Record<PlayerId, PlayerId> = {
          ...state.runoffVotes,
          [id]: data.accusePlayerId,
        }
        const nextState: SketchState = { ...state, runoffVotes: nextRunoffVotes }
        const allVoted = nextState.eligible.every((pid) => nextRunoffVotes[pid] !== undefined)
        return allVoted ? resolveVotingRound(nextState) : { state: nextState, action: 'stay' }
      }
      const nextVotes: Record<PlayerId, PlayerId> = {
        ...state.votes,
        [id]: data.accusePlayerId,
      }
      const nextState: SketchState = { ...state, votes: nextVotes }
      const allVoted = nextState.eligible.every((pid) => nextVotes[pid] !== undefined)
      return allVoted ? resolveVotingRound(nextState) : { state: nextState, action: 'stay' }
    }

    return { state, action: 'stay' }
  },

  tick(state: SketchState, event: Tick): Step<SketchState> {
    if (state.resolved) return { state, action: 'stay' }

    if (event.kind === 'deadline') {
      if (state.stepName === 'draw') {
        const currentDrawerId = state.drawOrder[state.currentTurnIndex]
        const nextSkipped =
          currentDrawerId && !state.skippedPlayerIds.includes(currentDrawerId)
            ? [...state.skippedPlayerIds, currentDrawerId]
            : state.skippedPlayerIds
        return advanceDrawTurn({ ...state, skippedPlayerIds: nextSkipped })
      }
      if (state.stepName === 'discuss') {
        return {
          state: { ...state, stepName: 'vote' },
          action: 'nextStep',
        }
      }
      if (state.stepName === 'vote' || state.stepName === 'runoff') {
        return resolveVotingRound(state)
      }
      return { state, action: 'stay' }
    }

    if (event.kind === 'left') {
      // Se l'infiltrato lascia e non torna -> annulla la mano senza punti!
      if (event.playerId === state.infiltratorPlayerId) {
        return {
          state: {
            ...state,
            eligible: state.eligible.filter((pid) => pid !== event.playerId),
            cancelledInfiltratorLeft: true,
            outcome: 'cancelled_infiltrator_left',
            resolved: true,
          },
          action: 'resolve',
        }
      }
      const nextEligible = state.eligible.filter((pid) => pid !== event.playerId)
      const nextState: SketchState = { ...state, eligible: nextEligible }
      if (state.stepName === 'draw' && state.drawOrder[state.currentTurnIndex] === event.playerId) {
        return advanceDrawTurn(nextState)
      }
      if (state.stepName === 'vote') {
        const allVoted = nextEligible.length > 0 && nextEligible.every((pid) => nextState.votes[pid] !== undefined)
        return allVoted ? resolveVotingRound(nextState) : { state: nextState, action: 'stay' }
      }
      if (state.stepName === 'runoff') {
        const allVoted =
          nextEligible.length > 0 && nextEligible.every((pid) => nextState.runoffVotes[pid] !== undefined)
        return allVoted ? resolveVotingRound(nextState) : { state: nextState, action: 'stay' }
      }
      return { state: nextState, action: 'stay' }
    }

    return { state, action: 'stay' }
  },

  score(state: SketchState): Outcome {
    const reveal = buildReveal(state)
    const { fractions } = computeWinnersAndFractions(state)
    const facts: { id: string; data: Json }[] = [
      {
        id: 'sketch_result',
        data: {
          questionId: state.question.id,
          outcome: reveal.outcome,
          infiltratorPlayerId: reveal.infiltratorPlayerId,
          accusedPlayerId: reveal.accusedPlayerId,
          winnerPlayerIds: reveal.winnerPlayerIds,
        },
      },
    ]
    return { fractions, facts, reveal }
  },
}
