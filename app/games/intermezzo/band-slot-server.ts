import type {
  BandSymbol,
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
  BAND_META,
  BAND_SYMBOLS,
  CARDS_GAME_ID,
  INTERMEZZO_MIN_PLAYERS,
  selectLastPlaceCandidate,
  type BandSlotBoardView,
  type BandSlotRevealData,
  type BandSlotStepName,
} from './public.js'

export interface BandSlotContentPrivate {
  variant: 'bandSlot'
  priorIntermezzoCounts: Record<PlayerId, number>
  [key: string]: Json
}

/**
 * Stato privato serializzabile de "La slot delle bande" (Intermezzi.md).
 * Tutte le assegnazioni e l'esito dei rulli sono sorteggiati UNA SOLA VOLTA prima dell'apertura
 * e persistiti in SQLite: nessun riavvio risorteggia e nessun premio anticipato compare nelle viste pubbliche.
 */
export interface BandSlotState {
  sessionId: string
  roundId: string
  variant: 'bandSlot'
  eligible: PlayerId[]
  spinnerId: PlayerId
  assignments: Record<PlayerId, BandSymbol>
  revealedPlayerIds: PlayerId[]
  winningBand: BandSymbol
  isTriple: boolean
  reels: [BandSymbol, BandSymbol, BandSymbol]
  stepName: BandSlotStepName
  spunByPlayer: boolean
  resolved: boolean
  [key: string]: Json
}

function deterministicShuffle<T>(items: readonly T[], draws: readonly number[], offset = 0): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const r = draws[(offset + i) % Math.max(1, draws.length)] ?? 0.5
    const j = Math.abs(Math.floor(r * (i + 1))) % (i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

function buildAssignments(eligible: readonly PlayerId[], draws: readonly number[]): Record<PlayerId, BandSymbol> {
  const shuffledPlayers = deterministicShuffle(eligible, draws, 3)
  const shuffledSymbols = deterministicShuffle(BAND_SYMBOLS, draws, 1)
  const map: Record<PlayerId, BandSymbol> = {}
  for (let i = 0; i < shuffledPlayers.length; i += 1) {
    map[shuffledPlayers[i]!] = shuffledSymbols[i % 3]!
  }
  return map
}

function buildReels(
  winningBand: BandSymbol,
  isTriple: boolean,
  oddPosDraw: number,
  oddSymbolDraw: number,
): [BandSymbol, BandSymbol, BandSymbol] {
  if (isTriple) {
    return [winningBand, winningBand, winningBand]
  }
  const others = BAND_SYMBOLS.filter((s) => s !== winningBand)
  const oddSymbol = others[Math.abs(Math.floor(oddSymbolDraw * others.length)) % others.length]!
  const oddPos = Math.abs(Math.floor(oddPosDraw * 3)) % 3
  const reels: [BandSymbol, BandSymbol, BandSymbol] = [winningBand, winningBand, winningBand]
  reels[oddPos] = oddSymbol
  return reels
}

function buildReveal(state: BandSlotState): BandSlotRevealData {
  const winnerPlayerIds = state.eligible.filter((pid) => state.assignments[pid] === state.winningBand)
  return {
    reels: state.reels,
    winningBand: state.winningBand,
    isTriple: state.isTriple,
    pointsPerWinner: state.isTriple ? 10 : 5,
    winnerPlayerIds,
    spinnerId: state.spinnerId,
    spinnerWon: state.assignments[state.spinnerId] === state.winningBand,
  }
}

export const bandSlotIntermezzoModule: GameModule<'cards', BandSlotState, BandSlotContentPrivate> = {
  id: CARDS_GAME_ID,
  minimumPlayers: INTERMEZZO_MIN_PLAYERS,

  create(context: Context, content: BandSlotContentPrivate): BandSlotState {
    if (context.active.length < INTERMEZZO_MIN_PLAYERS) {
      throw new Error('La slot delle bande richiede almeno 3 partecipanti idonei')
    }

    const draws = context.draws.length >= 6 ? context.draws : [0.17, 0.41, 0.73, 0.29, 0.63, 0.89]
    const spinnerId = selectLastPlaceCandidate({
      eligible: context.active,
      priorScores: context.priorScores,
      priorIntermezzoCounts: content.priorIntermezzoCounts,
      drawSeed: draws[0]!,
    })
    if (!spinnerId) throw new Error('Nessun candidato per la leva')

    const assignments = buildAssignments(context.active, draws)
    const winIdx = Math.abs(Math.floor((draws[1] ?? 0) * 3)) % 3
    const winningBand = BAND_SYMBOLS[winIdx]!
    // 20% tris (+10), 80% coppia (+5)
    const isTriple = (draws[2] ?? 0.5) < 0.2
    const reels = buildReels(winningBand, isTriple, draws[4] ?? 0.3, draws[5] ?? 0.6)

    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      variant: 'bandSlot',
      eligible: [...context.active],
      spinnerId,
      assignments,
      revealedPlayerIds: [],
      winningBand,
      isTriple,
      reels,
      stepName: 'scratch',
      spunByPlayer: false,
      resolved: false,
    }
  },

  board(state: BandSlotState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const revealedByBand: Record<BandSymbol, PlayerId[]> = {
      lemon: [],
      cherry: [],
      watermelon: [],
    }
    for (const pid of state.revealedPlayerIds) {
      const sym = state.assignments[pid]
      if (sym) revealedByBand[sym].push(pid)
    }

    const promptByStep: Record<BandSlotStepName, string> = {
      scratch: 'Gratta il biglietto! Due uguali valgono +5, tre uguali +10.',
      pull: 'Ultimo in classifica, tira la leva! Gli altri tifano per la propria banda.',
      spin: 'I rulli girano… tifa per il tuo simbolo!',
    }

    // MAI esporre winningBand o reels prima della fase spin/reveal (solo in reveal o alla fermata rulli)
    const view: BandSlotBoardView = {
      kind: 'cards',
      variant: 'bandSlot',
      stepName: state.stepName,
      questionPrompt: promptByStep[state.stepName],
      spinnerId: state.spinnerId,
      revealedByBand,
      totalParticipants: state.eligible.length,
      revealedCount: state.revealedPlayerIds.length,
      reels: showReveal ? state.reels : null,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: BandSlotState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: intermezzo La slot delle bande in corso!' }
    }
    const sym = state.assignments[id]!
    const meta = BAND_META[sym]

    if (state.stepName === 'scratch') {
      return {
        kind: 'bandScratch',
        symbol: sym,
        label: meta.label,
        revealed: state.revealedPlayerIds.includes(id),
      }
    }

    if (state.stepName === 'pull') {
      return {
        kind: 'bandSpin',
        symbol: sym,
        label: meta.label,
        canSpin: id === state.spinnerId,
      }
    }

    return {
      kind: 'wait',
      message: `${meta.emoji} Tifa per ${meta.label}! Guarda i rulli sulla TV!`,
    }
  },

  validate(state: BandSlotState, id: PlayerId, data: unknown): data is InputMap['cards'] {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (typeof data !== 'object' || data === null) return false
    const bandAction = (data as { bandAction?: unknown }).bandAction

    if (state.stepName === 'scratch') {
      if (bandAction !== 'reveal') return false
      return !state.revealedPlayerIds.includes(id)
    }

    if (state.stepName === 'pull') {
      if (bandAction !== 'spin') return false
      return id === state.spinnerId && !state.spunByPlayer
    }

    return false
  },

  answer(state: BandSlotState, id: PlayerId, data: InputMap['cards']): Step<BandSlotState> {
    if (!('bandAction' in data)) return { state, action: 'stay' }

    if (state.stepName === 'scratch' && data.bandAction === 'reveal') {
      if (state.revealedPlayerIds.includes(id)) return { state, action: 'stay' }
      const nextRevealed = [...state.revealedPlayerIds, id]
      const allRevealed = state.eligible.every((pid) => nextRevealed.includes(pid))
      return {
        state: {
          ...state,
          revealedPlayerIds: nextRevealed,
          stepName: allRevealed ? 'pull' : 'scratch',
        },
        action: allRevealed ? 'nextStep' : 'stay',
      }
    }

    if (state.stepName === 'pull' && data.bandAction === 'spin' && id === state.spinnerId) {
      return {
        state: {
          ...state,
          spunByPlayer: true,
          stepName: 'spin',
        },
        action: 'nextStep',
      }
    }

    return { state, action: 'stay' }
  },

  tick(state: BandSlotState, event: Tick): Step<BandSlotState> {
    if (event.kind === 'deadline') {
      if (state.stepName === 'scratch') {
        // Alla scadenza si scoprono automaticamente tutti i biglietti rimasti
        return {
          state: {
            ...state,
            revealedPlayerIds: [...state.eligible],
            stepName: 'pull',
          },
          action: 'nextStep',
        }
      }
      if (state.stepName === 'pull') {
        // Giro automatico allo scadere dei 5 secondi
        return {
          state: {
            ...state,
            stepName: 'spin',
          },
          action: 'nextStep',
        }
      }
      if (state.stepName === 'spin') {
        return {
          state: { ...state, resolved: true },
          action: 'resolve',
        }
      }
    }
    return { state, action: 'stay' }
  },

  score(state: BandSlotState): Outcome {
    const reveal = buildReveal(state)
    // MAI emettere cardBonus e groupBonuses insieme (Intermezzi.md §Consegna a Neon)
    return {
      fractions: {},
      groupBonuses: reveal.winnerPlayerIds.map((playerId) => ({
        playerId,
        points: reveal.pointsPerWinner,
        reason: 'intermezzo.bandSlot',
      })),
      facts: [
        {
          id: 'bandSlot.resolved',
          data: {
            winningBand: reveal.winningBand,
            isTriple: reveal.isTriple,
            pointsPerWinner: reveal.pointsPerWinner,
            winnerCount: reveal.winnerPlayerIds.length,
            spinnerId: reveal.spinnerId,
            spinnerWon: reveal.spinnerWon,
          },
        },
      ],
      reveal: reveal as unknown as Json,
    }
  },
}
