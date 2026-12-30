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
  paginateRollGallery,
  ROLL_GAME_ID,
  ROLL_MIN_PHOTOS,
  ROLL_MIN_PLAYERS,
  ROLL_PAGE_SIZE,
  ROLL_UPLOAD_DURATION_MS,
  ROLL_VOTE_DURATION_MS,
  type RollBoardView,
  type RollGalleryPhotoPublic,
  type RollInput,
  type RollPrompt,
  type RollRevealData,
  type RollRevealEntry,
  type RollStepName,
} from './public.js'

export interface RollQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  prompt: string
  category: string
  [key: string]: Json
}

/** Associazione privata foto -> autore: tenuta SOLO sul server fino al reveal. */
export interface RollPhotoInternal {
  photoNumber: number
  photoId: string
  url: string
  authorPlayerId: PlayerId
  [key: string]: Json
}

export interface RollState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: RollQuestionPrivate
  stepName: RollStepName
  draws: number[]
  /** Foto confermate in fase upload (1 per giocatore). */
  uploads: Record<PlayerId, string>
  /** Giocatori che hanno scelto di passare (possono comunque votare!). */
  passedPlayerIds: PlayerId[]
  /** Galleria mescolata con numeri stabili 1..N creata al passaggio a 'vote'. */
  gallery: RollPhotoInternal[]
  /** Voto singolo per giocatore (photoNumber), autovoto vietato. */
  votes: Record<PlayerId, number>
  cancelledInsufficientPhotos: boolean
  resolved: boolean
  [key: string]: Json
}

function deterministicShuffle<T>(items: readonly T[], draws: readonly number[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const seed = draws[i % Math.max(1, draws.length)] ?? 0.5
    const normalized = Number.isFinite(seed) ? Math.abs(seed % 1) : 0.5
    const j = Math.floor(normalized * (i + 1)) % (i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

function buildShuffledGallery(state: RollState): RollPhotoInternal[] {
  const entries = Object.entries(state.uploads).map(([authorPlayerId, url]) => ({
    authorPlayerId,
    url,
  }))
  const shuffled = deterministicShuffle(entries, state.draws)
  return shuffled.map((entry, idx) => ({
    photoNumber: idx + 1,
    photoId: `photo-${idx + 1}`,
    url: entry.url,
    authorPlayerId: entry.authorPlayerId,
  }))
}

function toPublicGallery(gallery: readonly RollPhotoInternal[]): RollGalleryPhotoPublic[] {
  return gallery.map((g) => ({
    photoNumber: g.photoNumber,
    photoId: g.photoId,
    url: g.url,
  }))
}

function buildReveal(state: RollState): RollRevealData {
  if (state.cancelledInsufficientPhotos) {
    return {
      cancelledInsufficientPhotos: true,
      entries: [],
      winnerPlayerIds: [],
      maxVotes: 0,
      isDemo: state.question.isDemo,
    }
  }

  const voteCounts = new Map<number, number>()
  for (const photo of state.gallery) voteCounts.set(photo.photoNumber, 0)
  for (const votedNumber of Object.values(state.votes)) {
    if (voteCounts.has(votedNumber)) {
      voteCounts.set(votedNumber, (voteCounts.get(votedNumber) ?? 0) + 1)
    }
  }

  let maxVotes = 0
  for (const count of voteCounts.values()) {
    if (count > maxVotes) maxVotes = count
  }

  const entries: RollRevealEntry[] = state.gallery.map((photo) => {
    const votes = voteCounts.get(photo.photoNumber) ?? 0
    const fraction = maxVotes > 0 ? Number((votes / maxVotes).toFixed(4)) : 0
    return {
      photoNumber: photo.photoNumber,
      photoId: photo.photoId,
      url: photo.url,
      authorPlayerId: photo.authorPlayerId,
      votes,
      fraction,
    }
  })

  entries.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes
    return a.photoNumber - b.photoNumber
  })

  const winnerPlayerIds =
    maxVotes > 0 ? entries.filter((e) => e.votes === maxVotes).map((e) => e.authorPlayerId) : []

  return {
    cancelledInsufficientPhotos: false,
    entries,
    winnerPlayerIds,
    maxVotes,
    isDemo: state.question.isDemo,
  }
}

function transitionFromUpload(state: RollState): Step<RollState> {
  const uploadCount = Object.keys(state.uploads).length
  if (uploadCount < ROLL_MIN_PHOTOS) {
    return {
      state: {
        ...state,
        cancelledInsufficientPhotos: true,
        resolved: true,
      },
      action: 'resolve',
    }
  }
  const gallery = buildShuffledGallery(state)
  return {
    state: {
      ...state,
      stepName: 'vote',
      gallery,
    },
    action: 'nextStep',
  }
}

export const rollGameModule = {
  id: ROLL_GAME_ID,
  minimumPlayers: ROLL_MIN_PLAYERS,
  uploadDurationMs: ROLL_UPLOAD_DURATION_MS,
  voteDurationMs: ROLL_VOTE_DURATION_MS,

  create(context: Context, content: RollQuestionPrivate): RollState {
    if (context.active.length < ROLL_MIN_PLAYERS) {
      throw new Error(`Roll requires at least ${ROLL_MIN_PLAYERS} active players`)
    }
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      stepName: 'upload',
      draws: [...context.draws],
      uploads: {},
      passedPlayerIds: [],
      gallery: [],
      votes: {},
      cancelledInsufficientPhotos: false,
      resolved: false,
    }
  },

  board(state: RollState, phase: Phase): RollBoardView {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const publicGallery = toPublicGallery(state.gallery)
    const pages = paginateRollGallery(publicGallery, ROLL_PAGE_SIZE)
    return {
      kind: 'roll',
      questionId: state.question.id,
      prompt: state.question.prompt,
      category: state.question.category,
      isDemo: state.question.isDemo,
      stepName: state.stepName,
      submittedCount: Object.keys(state.uploads).length,
      passedCount: state.passedPlayerIds.length,
      eligibleCount: state.eligible.length,
      gallery: publicGallery,
      pages,
      totalPages: pages.length,
      votedCount: Object.keys(state.votes).length,
      cancelledInsufficientPhotos: state.cancelledInsufficientPhotos,
      reveal: showReveal ? buildReveal(state) : null,
    }
  },

  prompt(state: RollState, id: PlayerId): RollPrompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Entrerai nel gioco dalla prossima sfida.' }
    }
    if (state.resolved) {
      return { kind: 'wait', message: 'Risultato sulla TV!' }
    }
    if (state.stepName === 'upload') {
      if (state.uploads[id] !== undefined) {
        return { kind: 'wait', message: 'Foto inviata! Attendi la galleria sulla TV.' }
      }
      if (state.passedPlayerIds.includes(id)) {
        return { kind: 'wait', message: 'Hai passato: potrai comunque votare la foto migliore!' }
      }
      return {
        kind: 'rollUpload',
        prompt: state.question.prompt,
        allowPass: true,
      }
    }
    // stepName === 'vote'
    if (state.votes[id] !== undefined) {
      return { kind: 'wait', message: 'Voto registrato! Attendi il verdetto.' }
    }
    // Esclude la propria foto dalle scelte votabili (senza mai esporre gli autori altrui!)
    const choices = state.gallery
      .filter((p) => p.authorPlayerId !== id)
      .map((p) => ({ photoNumber: p.photoNumber, photoId: p.photoId, url: p.url }))
    return { kind: 'rollVote', choices }
  },

  validate(state: RollState, id: PlayerId, data: unknown): data is RollInput {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (typeof data !== 'object' || data === null) return false
    const obj = data as Record<string, unknown>

    if (state.stepName === 'upload') {
      if (state.uploads[id] !== undefined || state.passedPlayerIds.includes(id)) return false
      if (obj.pass === true && obj.photoUrl === undefined) return true
      if (typeof obj.photoUrl === 'string' && obj.photoUrl.trim().length > 0 && obj.photoUrl.length <= 256) {
        // Accetta solo URL locali del media store di roll (o demo)
        return obj.photoUrl.startsWith('/media/roll/') || obj.photoUrl.startsWith('/assets/demo/')
      }
      return false
    }

    // stepName === 'vote'
    if (state.votes[id] !== undefined) return false
    const num = obj.votePhotoNumber
    if (typeof num !== 'number' || !Number.isInteger(num)) return false
    const target = state.gallery.find((p) => p.photoNumber === num)
    if (!target) return false
    // Autovoto vietato lato server!
    if (target.authorPlayerId === id) return false
    return true
  },

  answer(state: RollState, id: PlayerId, data: RollInput): Step<RollState> {
    if (!this.validate(state, id, data)) return { state, action: 'stay' }

    if (state.stepName === 'upload') {
      let nextState: RollState
      if ('pass' in data && data.pass) {
        nextState = {
          ...state,
          passedPlayerIds: [...state.passedPlayerIds, id],
        }
      } else if ('photoUrl' in data) {
        nextState = {
          ...state,
          uploads: { ...state.uploads, [id]: data.photoUrl.trim() },
        }
      } else {
        return { state, action: 'stay' }
      }

      const allDone = nextState.eligible.every(
        (pid) => nextState.uploads[pid] !== undefined || nextState.passedPlayerIds.includes(pid),
      )
      return allDone ? transitionFromUpload(nextState) : { state: nextState, action: 'stay' }
    }

    // stepName === 'vote'
    if (!('votePhotoNumber' in data)) return { state, action: 'stay' }
    const nextVotes: Record<PlayerId, number> = {
      ...state.votes,
      [id]: data.votePhotoNumber,
    }
    const allVoted = state.eligible.length > 0 && state.eligible.every((pid) => nextVotes[pid] !== undefined)
    const nextState: RollState = {
      ...state,
      votes: nextVotes,
      resolved: allVoted,
    }
    return { state: nextState, action: allVoted ? 'resolve' : 'stay' }
  },

  tick(state: RollState, event: Tick): Step<RollState> {
    if (state.resolved) return { state, action: 'stay' }

    if (event.kind === 'deadline') {
      if (state.stepName === 'upload') {
        return transitionFromUpload(state)
      }
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }

    if (event.kind === 'left') {
      const nextEligible = state.eligible.filter((pid) => pid !== event.playerId)
      const nextState: RollState = { ...state, eligible: nextEligible }
      if (state.stepName === 'upload') {
        const allDone = nextEligible.every(
          (pid) => nextState.uploads[pid] !== undefined || nextState.passedPlayerIds.includes(pid),
        )
        return allDone ? transitionFromUpload(nextState) : { state: nextState, action: 'stay' }
      }
      const allVoted = nextEligible.length > 0 && nextEligible.every((pid) => nextState.votes[pid] !== undefined)
      return allVoted
        ? { state: { ...nextState, resolved: true }, action: 'resolve' }
        : { state: nextState, action: 'stay' }
    }

    return { state, action: 'stay' }
  },

  score(state: RollState): Outcome {
    const reveal = buildReveal(state)
    const fractions: Record<PlayerId, number> = {}
    if (!reveal.cancelledInsufficientPhotos && reveal.maxVotes > 0) {
      for (const entry of reveal.entries) {
        if (entry.fraction > 0) {
          fractions[entry.authorPlayerId] = entry.fraction
        }
      }
    }
    const facts: { id: string; data: Json }[] = [
      {
        id: 'roll_result',
        data: {
          questionId: state.question.id,
          cancelledInsufficientPhotos: reveal.cancelledInsufficientPhotos,
          winnerPlayerIds: reveal.winnerPlayerIds,
          maxVotes: reveal.maxVotes,
        },
      },
    ]
    return { fractions, facts, reveal }
  },
}
