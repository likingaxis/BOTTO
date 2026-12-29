import type { BandSymbol, IntermezzoVariant, PlayerId } from '../../shared/contracts.js'

export const CARDS_GAME_ID = 'cards' as const
export const INTERMEZZO_MIN_PLAYERS = 3

export const CHESTS_CHOOSE_DURATION_MS = 15_000
export const BAND_SCRATCH_DURATION_MS = 8_000
export const BAND_PULL_DURATION_MS = 5_000
export const BAND_SPIN_DURATION_MS = 3_000

export const BAND_SYMBOLS: readonly BandSymbol[] = ['lemon', 'cherry', 'watermelon']

export const BAND_META: Record<BandSymbol, { label: string, plural: string, emoji: string, color: string }> = {
  lemon: { label: 'Limone', plural: 'Limoni', emoji: '🍋', color: '#ffd84d' },
  cherry: { label: 'Ciliegia', plural: 'Ciliegie', emoji: '🍒', color: '#f36652' },
  watermelon: { label: 'Anguria', plural: 'Angurie', emoji: '🍉', color: '#58c968' },
}

export interface ChestsRevealData {
  chosenPlayerId: PlayerId
  selectedSlot: 0 | 1 | 2 | null
  prizes: [0 | 25 | 50, 0 | 25 | 50, 0 | 25 | 50]
  awardedPoints: 0 | 25 | 50
}

export interface ChestsBoardView {
  kind: 'cards'
  variant: 'chests'
  chosenPlayerId: PlayerId
  questionPrompt: string
  selectedSlot: 0 | 1 | 2 | null
  reveal: ChestsRevealData | null
}

export type BandSlotStepName = 'scratch' | 'pull' | 'spin'

export interface BandSlotRevealData {
  reels: [BandSymbol, BandSymbol, BandSymbol]
  winningBand: BandSymbol
  isTriple: boolean
  pointsPerWinner: 5 | 10
  winnerPlayerIds: PlayerId[]
  spinnerId: PlayerId
  spinnerWon: boolean
}

export interface BandSlotBoardView {
  kind: 'cards'
  variant: 'bandSlot'
  stepName: BandSlotStepName
  questionPrompt: string
  spinnerId: PlayerId
  /** Solo i giocatori che hanno già scoperto il proprio biglietto compaiono nelle 3 insegne */
  revealedByBand: Record<BandSymbol, PlayerId[]>
  totalParticipants: number
  revealedCount: number
  reels: [BandSymbol, BandSymbol, BandSymbol] | null
  reveal: BandSlotRevealData | null
}

export type IntermezzoBoardView = ChestsBoardView | BandSlotBoardView
export type ActiveIntermezzoVariant = Exclude<IntermezzoVariant, 'off'>

/**
 * Seleziona l'ultimo giocatore idoneo in classifica con spareggio deterministico:
 * 1) punteggio più basso
 * 2) minor numero di turni intermezzo già ricevuti
 * 3) draw persistito dal server
 */
export function selectLastPlaceCandidate(params: {
  eligible: readonly PlayerId[]
  priorScores: Readonly<Record<PlayerId, number>>
  priorIntermezzoCounts: Readonly<Record<PlayerId, number>>
  drawSeed: number
}): PlayerId | null {
  if (params.eligible.length === 0) return null

  const minScore = Math.min(...params.eligible.map((id) => params.priorScores[id] ?? 0))
  const lowest = params.eligible.filter((id) => (params.priorScores[id] ?? 0) === minScore)

  const minTurns = Math.min(...lowest.map((id) => params.priorIntermezzoCounts[id] ?? 0))
  const tied = lowest.filter((id) => (params.priorIntermezzoCounts[id] ?? 0) === minTurns)
  tied.sort((a, b) => a.localeCompare(b))

  const idx = Math.abs(Math.floor(params.drawSeed * tied.length)) % tied.length
  return tied[idx] ?? tied[0]!
}
