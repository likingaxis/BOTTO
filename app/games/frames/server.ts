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
  computeFramesFraction,
  FRAMES_GAME_ID,
  FRAMES_MAX_TITLE_LENGTH,
  FRAMES_MIN_PLAYERS,
  FRAMES_STEP_DURATION_MS,
  matchesFrameTitle,
  type FramesBoardView,
  type FramesInput,
  type FramesPrompt,
  type FramesRevealData,
  type FramesRevealEntry,
  type FramesStepName,
} from './public.js'

/**
 * Scheda privata lato server per Fotogrammi.
 * `title`, `aliases` e `year` non devono MAI essere esposti prima del reveal.
 */
export interface FramesQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  title: string
  year: number | null
  category: string
  aliases: string[]
  assetIds: string[]
  assetPaths: string[]
  sourceUrl: string
  license: string
  [key: string]: Json
}

export interface FramesState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: FramesQuestionPrivate
  stepName: FramesStepName
  /** Passo in cui ciascun giocatore ha indovinato (solo i vincitori presenti). */
  solvedAtStep: Record<PlayerId, FramesStepName>
  /** Giocatori che hanno già usato il proprio tentativo nel passo corrente (non pubblica mai il testo!). */
  attemptedByStep: Record<FramesStepName, PlayerId[]>
  resolved: boolean
  [key: string]: Json
}

const STEP_ORDER: readonly FramesStepName[] = ['frame1', 'frame2', 'frame3']

function stepToIndex(step: FramesStepName): 1 | 2 | 3 {
  if (step === 'frame1') return 1
  if (step === 'frame2') return 2
  return 3
}

function nextStepName(step: FramesStepName): FramesStepName | null {
  if (step === 'frame1') return 'frame2'
  if (step === 'frame2') return 'frame3'
  return null
}

function buildReveal(state: FramesState): FramesRevealData {
  const entries: FramesRevealEntry[] = state.eligible.map((playerId) => {
    const solvedAtStep = state.solvedAtStep[playerId] ?? null
    return {
      playerId,
      solvedAtStep,
      fraction: computeFramesFraction(solvedAtStep),
    }
  })

  entries.sort((a, b) => {
    if (b.fraction !== a.fraction) return b.fraction - a.fraction
    return a.playerId.localeCompare(b.playerId)
  })

  const maxFraction = entries.length > 0 ? entries[0]!.fraction : 0
  const winnerPlayerIds =
    maxFraction > 0 ? entries.filter((e) => e.fraction === maxFraction).map((e) => e.playerId) : []

  return {
    title: state.question.title,
    year: state.question.year,
    category: state.question.category,
    assetUrls: state.question.assetIds.map((aid) => `/media/frames/${aid}`),
    entries,
    winnerPlayerIds,
    isDemo: state.question.isDemo,
  }
}

function advanceOrResolve(state: FramesState): Step<FramesState> {
  const allSolved = state.eligible.length > 0 && state.eligible.every((pid) => state.solvedAtStep[pid] !== undefined)
  if (allSolved) {
    // Salta gli indizi residui se tutti gli aventi diritto hanno indovinato!
    return { state: { ...state, resolved: true }, action: 'resolve' }
  }
  const next = nextStepName(state.stepName)
  if (!next) {
    return { state: { ...state, resolved: true }, action: 'resolve' }
  }
  return { state: { ...state, stepName: next }, action: 'nextStep' }
}

export const framesGameModule = {
  id: FRAMES_GAME_ID,
  minimumPlayers: FRAMES_MIN_PLAYERS,
  stepDurationMs: FRAMES_STEP_DURATION_MS,

  create(context: Context, content: FramesQuestionPrivate): FramesState {
    if (content.assetIds.length !== 3 || content.assetPaths.length !== 3) {
      throw new Error(`Frames question ${content.id} must have exactly 3 frames`)
    }
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      stepName: 'frame1',
      solvedAtStep: {},
      attemptedByStep: { frame1: [], frame2: [], frame3: [] },
      resolved: false,
    }
  },

  board(state: FramesState, phase: Phase): FramesBoardView {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const frameIndex = stepToIndex(state.stepName)
    const visibleCount = showReveal ? 3 : frameIndex
    return {
      kind: 'frames',
      questionId: state.question.id,
      category: state.question.category,
      stepName: state.stepName,
      frameIndex,
      visibleAssetUrls: state.question.assetIds.slice(0, visibleCount).map((aid) => `/media/frames/${aid}`),
      solvedCount: Object.keys(state.solvedAtStep).length,
      attemptedCount: state.attemptedByStep[state.stepName].length,
      eligibleCount: state.eligible.length,
      isDemo: state.question.isDemo,
      reveal: showReveal ? buildReveal(state) : null,
    }
  },

  prompt(state: FramesState, id: PlayerId): FramesPrompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Entrerai nel gioco dal prossimo fotogramma.' }
    }
    if (state.resolved) {
      return { kind: 'wait', message: 'Soluzione sulla TV!' }
    }
    if (state.solvedAtStep[id] !== undefined) {
      return {
        kind: 'wait',
        message: 'Titolo indovinato! Attendi gli altri giocatori.',
        solved: true,
      }
    }
    if (state.attemptedByStep[state.stepName].includes(id)) {
      return {
        kind: 'wait',
        message:
          state.stepName === 'frame3'
            ? 'Tentativo usato! Attendi il verdetto.'
            : 'Non è questo: riprova con il prossimo fotogramma!',
        solved: false,
      }
    }
    return {
      kind: 'framesGuess',
      stepName: state.stepName,
      frameIndex: stepToIndex(state.stepName),
      maxLength: FRAMES_MAX_TITLE_LENGTH,
    }
  },

  validate(state: FramesState, id: PlayerId, data: unknown): data is FramesInput {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (state.solvedAtStep[id] !== undefined) return false
    if (state.attemptedByStep[state.stepName].includes(id)) return false
    if (typeof data !== 'object' || data === null) return false
    const obj = data as Record<string, unknown>
    if (obj.step !== undefined && obj.step !== state.stepName) return false
    if (typeof obj.title !== 'string') return false
    const trimmed = obj.title.trim()
    return trimmed.length > 0 && trimmed.length <= FRAMES_MAX_TITLE_LENGTH
  },

  answer(state: FramesState, id: PlayerId, data: FramesInput): Step<FramesState> {
    if (!this.validate(state, id, data)) return { state, action: 'stay' }

    const isCorrect = matchesFrameTitle(data.title, state.question.title, state.question.aliases)
    const nextAttempted: Record<FramesStepName, PlayerId[]> = {
      ...state.attemptedByStep,
      [state.stepName]: [...state.attemptedByStep[state.stepName], id],
    }
    const nextSolved: Record<PlayerId, FramesStepName> = isCorrect
      ? { ...state.solvedAtStep, [id]: state.stepName }
      : state.solvedAtStep

    const nextState: FramesState = {
      ...state,
      solvedAtStep: nextSolved,
      attemptedByStep: nextAttempted,
    }

    const allSolved = nextState.eligible.every((pid) => nextState.solvedAtStep[pid] !== undefined)
    if (allSolved) {
      return { state: { ...nextState, resolved: true }, action: 'resolve' }
    }

    const allDoneThisStep = nextState.eligible.every(
      (pid) => nextState.solvedAtStep[pid] !== undefined || nextAttempted[state.stepName].includes(pid),
    )
    if (allDoneThisStep) {
      return advanceOrResolve(nextState)
    }

    return { state: nextState, action: 'stay' }
  },

  tick(state: FramesState, event: Tick): Step<FramesState> {
    if (state.resolved) return { state, action: 'stay' }

    if (event.kind === 'deadline') {
      return advanceOrResolve(state)
    }

    if (event.kind === 'left') {
      const nextEligible = state.eligible.filter((pid) => pid !== event.playerId)
      const nextState: FramesState = { ...state, eligible: nextEligible }
      if (nextEligible.length === 0) {
        return { state: { ...nextState, resolved: true }, action: 'resolve' }
      }
      const allSolved = nextEligible.every((pid) => nextState.solvedAtStep[pid] !== undefined)
      if (allSolved) {
        return { state: { ...nextState, resolved: true }, action: 'resolve' }
      }
      const allDone = nextEligible.every(
        (pid) => nextState.solvedAtStep[pid] !== undefined || nextState.attemptedByStep[state.stepName].includes(pid),
      )
      return allDone ? advanceOrResolve(nextState) : { state: nextState, action: 'stay' }
    }

    return { state, action: 'stay' }
  },

  score(state: FramesState): Outcome {
    const reveal = buildReveal(state)
    const fractions: Record<PlayerId, number> = {}
    for (const entry of reveal.entries) {
      if (entry.fraction > 0) {
        fractions[entry.playerId] = entry.fraction
      }
    }
    const facts: { id: string; data: Json }[] = [
      {
        id: 'frames_result',
        data: {
          questionId: state.question.id,
          stepsUsed: STEP_ORDER.indexOf(state.stepName) + 1,
          winnerPlayerIds: reveal.winnerPlayerIds,
        },
      },
    ]
    return { fractions, facts, reveal }
  },
}
