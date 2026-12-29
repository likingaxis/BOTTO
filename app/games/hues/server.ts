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
  computeHueDistance,
  computeHueFractionFromDistance,
  formatHueCoord,
  HUES_COLS,
  HUES_GAME_ID,
  HUES_GRID_SRGB,
  HUES_MIN_PLAYERS,
  HUES_ROWS,
  type HuesBoardView,
  type HuesGuessEntry,
  type HuesRevealData,
  type HuesStepName,
} from './public.js'

export interface HuesQuestionPrivate {
  id: string
  roundIndex: number
  /** Facoltativi per test deterministici (es. bersaglio d'angolo 0,0) */
  fixedTargetRow: number | null
  fixedTargetCol: number | null
  fixedClueGiverIndex: number | null
  [key: string]: Json
}

export interface HuesState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  clueGiverId: PlayerId
  targetRow: number
  targetCol: number
  reassignedOnce: boolean
  altTargetRow: number
  altTargetCol: number
  stepName: HuesStepName
  clueConfirmed: boolean
  cancelledNoClue: boolean
  guesses: Record<PlayerId, { row: number, col: number }>
  resolved: boolean
  [key: string]: Json
}

function pickCellFromDraw(draw: number): { row: number, col: number } {
  const total = HUES_ROWS * HUES_COLS
  const idx = Math.abs(Math.floor(draw * total)) % total
  return { row: Math.floor(idx / HUES_COLS), col: idx % HUES_COLS }
}

function cloneGrid(): string[][] {
  return HUES_GRID_SRGB.map((row) => [...row])
}

function buildReveal(state: HuesState): HuesRevealData {
  const targetSwatch = HUES_GRID_SRGB[state.targetRow]![state.targetCol]!
  const targetCoord = formatHueCoord(state.targetRow, state.targetCol)

  if (state.cancelledNoClue) {
    return {
      cancelledNoClue: true,
      clueGiverId: state.clueGiverId,
      targetRow: state.targetRow,
      targetCol: state.targetCol,
      targetCoord,
      targetSwatch,
      guesses: [],
      clueGiverFraction: 0,
    }
  }

  const guesses: HuesGuessEntry[] = Object.entries(state.guesses)
    .filter(([pid]) => pid !== state.clueGiverId)
    .map(([playerId, g]) => {
      const distance = computeHueDistance(g.row, g.col, state.targetRow, state.targetCol)
      return {
        playerId,
        row: g.row,
        col: g.col,
        coord: formatHueCoord(g.row, g.col),
        distance,
        fraction: computeHueFractionFromDistance(distance),
      }
    })
    .sort((a, b) => a.distance - b.distance || a.playerId.localeCompare(b.playerId))

  const clueGiverFraction =
    guesses.length > 0
      ? guesses.reduce((sum, g) => sum + g.fraction, 0) / guesses.length
      : 0

  return {
    cancelledNoClue: false,
    clueGiverId: state.clueGiverId,
    targetRow: state.targetRow,
    targetCol: state.targetCol,
    targetCoord,
    targetSwatch,
    guesses,
    clueGiverFraction,
  }
}

function reassignClueGiver(state: HuesState): Step<HuesState> {
  if (state.reassignedOnce || state.eligible.length < 2) {
    return {
      state: { ...state, cancelledNoClue: true, resolved: true },
      action: 'resolve',
    }
  }
  const curIdx = state.eligible.indexOf(state.clueGiverId)
  const nextGiver = state.eligible[(curIdx + 1) % state.eligible.length]!
  // Garantisce un colore diverso dal precedente
  let nextRow = state.altTargetRow
  let nextCol = state.altTargetCol
  if (nextRow === state.targetRow && nextCol === state.targetCol) {
    nextCol = (nextCol + 1) % HUES_COLS
  }
  return {
    state: {
      ...state,
      clueGiverId: nextGiver,
      targetRow: nextRow,
      targetCol: nextCol,
      reassignedOnce: true,
      stepName: 'clue',
      clueConfirmed: false,
    },
    action: 'nextStep',
  }
}

export const huesGameModule: GameModule<'hues', HuesState, HuesQuestionPrivate> = {
  id: HUES_GAME_ID,
  minimumPlayers: HUES_MIN_PLAYERS,

  create(context: Context, content: HuesQuestionPrivate): HuesState {
    if (context.active.length < HUES_MIN_PLAYERS) {
      throw new Error('Sfumature richiede almeno 3 giocatori')
    }
    const giverIdx =
      content.fixedClueGiverIndex !== null
        ? content.fixedClueGiverIndex % context.active.length
        : content.roundIndex % context.active.length
    const clueGiverId = context.active[giverIdx]!

    const primary = pickCellFromDraw(context.draws[0] ?? 0.27)
    const alt = pickCellFromDraw(context.draws[1] ?? 0.73)

    const targetRow = content.fixedTargetRow ?? primary.row
    const targetCol = content.fixedTargetCol ?? primary.col

    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      clueGiverId,
      targetRow,
      targetCol,
      reassignedOnce: false,
      altTargetRow: alt.row,
      altTargetCol: alt.col,
      stepName: 'clue',
      clueConfirmed: false,
      cancelledNoClue: false,
      guesses: {},
      resolved: false,
    }
  },

  board(state: HuesState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const guessersEligible = state.eligible.filter((id) => id !== state.clueGiverId).length

    // MAI esporre targetRow, targetCol o targetSwatch nella board pubblica prima del reveal!
    const view: HuesBoardView = {
      kind: 'hues',
      stepName: state.stepName,
      clueGiverId: state.clueGiverId,
      swatches: cloneGrid(),
      questionPrompt:
        state.stepName === 'clue'
          ? 'Il suggeritore guarda il suo colore e dice 1 o 2 parole a voce!'
          : 'Tocca la casella del colore più vicino all’indizio!',
      screenNote: 'Gli schermi possono mostrare le sfumature in modo leggermente diverso.',
      answeredCount: Object.keys(state.guesses).length,
      guessersEligible,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: HuesState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: giochi dal prossimo turno di Sfumature.' }
    }
    if (state.stepName === 'clue') {
      if (id === state.clueGiverId) {
        return {
          kind: 'clue',
          swatch: HUES_GRID_SRGB[state.targetRow]![state.targetCol]!,
        }
      }
      return { kind: 'wait', message: 'Ascolta l’indizio a voce! Tra poco scegli il colore.' }
    }

    // stepName === 'guess'
    if (id === state.clueGiverId) {
      return { kind: 'wait', message: 'Indizio dato! Gli altri stanno scegliendo il colore…' }
    }
    if (id in state.guesses) {
      return { kind: 'wait', message: 'Casella scelta! Guarda la TV.' }
    }
    return {
      kind: 'grid',
      swatches: cloneGrid(),
    }
  },

  validate(state: HuesState, id: PlayerId, data: unknown): data is InputMap['hues'] {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (typeof data !== 'object' || data === null) return false

    if (state.stepName === 'clue') {
      if (id !== state.clueGiverId || state.clueConfirmed) return false
      return (data as { clueReady?: unknown }).clueReady === true
    }

    // stepName === 'guess'
    if (id === state.clueGiverId || id in state.guesses) return false
    const row = (data as { row?: unknown }).row
    const col = (data as { col?: unknown }).col
    return (
      typeof row === 'number' &&
      Number.isInteger(row) &&
      row >= 0 &&
      row < HUES_ROWS &&
      typeof col === 'number' &&
      Number.isInteger(col) &&
      col >= 0 &&
      col < HUES_COLS
    )
  },

  answer(state: HuesState, id: PlayerId, data: InputMap['hues']): Step<HuesState> {
    if (state.stepName === 'clue' && id === state.clueGiverId && 'clueReady' in data && data.clueReady) {
      return {
        state: { ...state, clueConfirmed: true, stepName: 'guess' },
        action: 'nextStep',
      }
    }

    if (state.stepName === 'guess' && id !== state.clueGiverId && 'row' in data && 'col' in data) {
      if (id in state.guesses) return { state, action: 'stay' }
      const nextGuesses = { ...state.guesses, [id]: { row: data.row, col: data.col } }
      const guessers = state.eligible.filter((pid) => pid !== state.clueGiverId)
      const allGuessed = guessers.every((pid) => pid in nextGuesses)
      return {
        state: { ...state, guesses: nextGuesses, resolved: allGuessed },
        action: allGuessed ? 'resolve' : 'stay',
      }
    }

    return { state, action: 'stay' }
  },

  tick(state: HuesState, event: Tick): Step<HuesState> {
    if (event.kind === 'deadline') {
      if (state.stepName === 'clue') {
        return reassignClueGiver(state)
      }
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }

    if (event.kind === 'left') {
      if (event.playerId === state.clueGiverId && state.stepName === 'clue') {
        return reassignClueGiver(state)
      }
      // Se il suggeritore esce DOPO aver confermato l'indizio, la votazione continua normalmente
      return { state, action: 'stay' }
    }

    return { state, action: 'stay' }
  },

  score(state: HuesState): Outcome {
    const fractions: Record<PlayerId, number> = {}
    for (const pid of state.eligible) fractions[pid] = 0

    const reveal = buildReveal(state)
    const facts: { id: string, data: Json }[] = []

    if (state.cancelledNoClue) {
      facts.push({ id: 'hues.cancelled', data: { reason: 'noClue' } })
      return { fractions, facts, reveal: reveal as unknown as Json }
    }

    for (const g of reveal.guesses) {
      fractions[g.playerId] = g.fraction
      if (g.distance === 0) {
        facts.push({ id: 'hues.bullseye', data: { playerId: g.playerId, coord: reveal.targetCoord } })
      }
    }
    fractions[state.clueGiverId] = reveal.clueGiverFraction

    return {
      fractions,
      facts,
      reveal: reveal as unknown as Json,
    }
  },
}
