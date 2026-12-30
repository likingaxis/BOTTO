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
  AGE_CLUE_DURATION_MS,
  AGE_FIRST_DURATION_MS,
  AGE_GAME_ID,
  AGE_MIN_PLAYERS,
  buildAgeBands,
  calculateAgeAtDate,
  computeAgeFraction,
  DEFAULT_AGE_CONFIG,
  getAgeBandIndex,
  type AgeBand,
  type AgeBoardView,
  type AgeConfig,
  type AgeInput,
  type AgePrompt,
  type AgeRevealData,
  type AgeRevealEntry,
  type AgeStepName,
} from './public.js'

/**
 * Scheda privata lato server per Indovina l'età.
 * `personName`, `birthDate`, `photoDate`, `ageAtPhoto` non vanno mai esposti prima del reveal;
 * `clue` viene esposto solo dal passo 2 ('clue').
 */
export interface AgeQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  personName: string
  birthDate: string
  photoDate: string
  ageAtPhoto: number
  assetId: string
  assetPath: string
  clue: string
  sourceUrl: string
  license: string
  [key: string]: Json
}

export interface AgeLockedAnswer {
  bandIndex: number
  step: AgeStepName
  [key: string]: Json
}

export interface AgeState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: AgeQuestionPrivate
  config: AgeConfig
  bands: AgeBand[]
  stepName: AgeStepName
  answers: Record<PlayerId, AgeLockedAnswer>
  resolved: boolean
  [key: string]: Json
}

function buildReveal(state: AgeState): AgeRevealData {
  const targetBandIndex = getAgeBandIndex(state.question.ageAtPhoto, state.bands)
  const targetBandLabel = state.bands[targetBandIndex]?.label ?? String(state.question.ageAtPhoto)

  const entries: AgeRevealEntry[] = Object.entries(state.answers).map(([playerId, ans]) => {
    const bandLabel = state.bands[ans.bandIndex]?.label ?? `#${ans.bandIndex}`
    const bandDistance = Math.abs(ans.bandIndex - targetBandIndex)
    const fraction = computeAgeFraction(
      ans.bandIndex,
      targetBandIndex,
      ans.step,
      state.config.clueFactor,
    )
    return {
      playerId,
      bandIndex: ans.bandIndex,
      bandLabel,
      lockedInStep: ans.step,
      bandDistance,
      fraction,
    }
  })

  entries.sort((a, b) => {
    if (b.fraction !== a.fraction) return b.fraction - a.fraction
    if (a.bandDistance !== b.bandDistance) return a.bandDistance - b.bandDistance
    return a.playerId.localeCompare(b.playerId)
  })

  const maxFraction = entries.length > 0 ? entries[0]!.fraction : 0
  const winnerPlayerIds =
    maxFraction > 0 ? entries.filter((e) => e.fraction === maxFraction).map((e) => e.playerId) : []

  return {
    personName: state.question.personName,
    ageAtPhoto: state.question.ageAtPhoto,
    photoDate: state.question.photoDate,
    birthDate: state.question.birthDate,
    targetBandIndex,
    targetBandLabel,
    clue: state.question.clue,
    sourceUrl: state.question.sourceUrl,
    license: state.question.license,
    isDemo: state.question.isDemo,
    entries,
    winnerPlayerIds,
  }
}

export const ageGameModule = {
  id: AGE_GAME_ID,
  minimumPlayers: AGE_MIN_PLAYERS,
  firstDurationMs: AGE_FIRST_DURATION_MS,
  clueDurationMs: AGE_CLUE_DURATION_MS,

  create(
    context: Context,
    content: AgeQuestionPrivate,
    configOverrides: Partial<AgeConfig> = {},
  ): AgeState {
    const verifiedAge = calculateAgeAtDate(content.birthDate, content.photoDate)
    if (verifiedAge === null || verifiedAge !== content.ageAtPhoto) {
      throw new Error(`Age question ${content.id} has uncertain or inconsistent dates`)
    }
    const config: AgeConfig = {
      bandWidth: configOverrides.bandWidth ?? DEFAULT_AGE_CONFIG.bandWidth,
      clueFactor: configOverrides.clueFactor ?? DEFAULT_AGE_CONFIG.clueFactor,
      minAge: configOverrides.minAge ?? DEFAULT_AGE_CONFIG.minAge,
      maxBandStart: configOverrides.maxBandStart ?? DEFAULT_AGE_CONFIG.maxBandStart,
    }
    const bands = buildAgeBands(config)
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      config,
      bands,
      stepName: 'first',
      answers: {},
      resolved: false,
    }
  },

  board(state: AgeState, phase: Phase): AgeBoardView {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const lockedIds = Object.keys(state.answers)
    return {
      kind: 'age',
      questionId: state.question.id,
      assetUrl: `/media/age/${state.question.assetId}`,
      promptLabel: 'Età nella foto',
      clueLimit: Math.round(state.config.clueFactor * 100),
      stepName: state.stepName,
      clueText: state.stepName === 'clue' || showReveal ? state.question.clue : null,
      bands: state.bands,
      lockedCount: lockedIds.length,
      eligibleCount: state.eligible.length,
      lockedPlayerIds: lockedIds,
      isDemo: state.question.isDemo,
      reveal: showReveal ? buildReveal(state) : null,
    }
  },

  prompt(state: AgeState, id: PlayerId): AgePrompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Entrerai nel gioco dalla prossima foto.' }
    }
    if (state.resolved) {
      return { kind: 'wait', message: 'Risultato sulla TV!' }
    }
    const locked = state.answers[id]
    if (locked) {
      return {
        kind: 'wait',
        message: 'Fascia bloccata! Attendi il verdetto.',
        lockedBandLabel: state.bands[locked.bandIndex]?.label ?? null,
      }
    }
    return {
      kind: 'ageBand',
      clueLimit: Math.round(state.config.clueFactor * 100),
      stepName: state.stepName,
      title: 'Età nella foto',
      clueText: state.stepName === 'clue' ? state.question.clue : null,
      bands: state.bands,
      maxScorePercent: state.stepName === 'clue' ? Math.round(state.config.clueFactor * 100) : 100,
    }
  },

  validate(state: AgeState, id: PlayerId, data: unknown): data is AgeInput {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (state.answers[id] !== undefined) return false
    if (typeof data !== 'object' || data === null) return false
    const obj = data as Record<string, unknown>
    if (obj.step !== undefined && obj.step !== state.stepName) return false
    const bandIndex = obj.bandIndex
    return (
      typeof bandIndex === 'number' &&
      Number.isInteger(bandIndex) &&
      bandIndex >= 0 &&
      bandIndex < state.bands.length
    )
  },

  answer(state: AgeState, id: PlayerId, data: AgeInput): Step<AgeState> {
    if (!this.validate(state, id, data)) return { state, action: 'stay' }
    const nextAnswers: Record<PlayerId, AgeLockedAnswer> = {
      ...state.answers,
      [id]: { bandIndex: data.bandIndex, step: state.stepName },
    }
    const allLocked = state.eligible.length > 0 && state.eligible.every((pid) => nextAnswers[pid] !== undefined)
    const nextState: AgeState = {
      ...state,
      answers: nextAnswers,
      resolved: allLocked,
    }
    return { state: nextState, action: allLocked ? 'resolve' : 'stay' }
  },

  tick(state: AgeState, event: Tick): Step<AgeState> {
    if (state.resolved) return { state, action: 'stay' }

    if (event.kind === 'deadline') {
      if (state.stepName === 'first') {
        const allLocked =
          state.eligible.length > 0 && state.eligible.every((pid) => state.answers[pid] !== undefined)
        if (allLocked) {
          return { state: { ...state, resolved: true }, action: 'resolve' }
        }
        return { state: { ...state, stepName: 'clue' }, action: 'nextStep' }
      }
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }

    if (event.kind === 'left') {
      const nextEligible = state.eligible.filter((pid) => pid !== event.playerId)
      const allLocked = nextEligible.length > 0 && nextEligible.every((pid) => state.answers[pid] !== undefined)
      return {
        state: { ...state, eligible: nextEligible, resolved: allLocked },
        action: allLocked ? 'resolve' : 'stay',
      }
    }

    return { state, action: 'stay' }
  },

  score(state: AgeState): Outcome {
    const reveal = buildReveal(state)
    const fractions: Record<PlayerId, number> = {}
    for (const entry of reveal.entries) {
      fractions[entry.playerId] = entry.fraction
    }
    const facts: { id: string; data: Json }[] = [
      {
        id: 'age_result',
        data: {
          questionId: state.question.id,
          ageAtPhoto: reveal.ageAtPhoto,
          targetBandLabel: reveal.targetBandLabel,
          winnerPlayerIds: reveal.winnerPlayerIds,
        },
      },
    ]
    return { fractions, facts, reveal }
  },
}
