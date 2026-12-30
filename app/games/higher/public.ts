import type { PlayerId } from '../../shared/contracts.js'

export const HIGHER_GAME_ID = 'higher' as const
export const HIGHER_MIN_PLAYERS = 2
export const HIGHER_OPEN_DURATION_MS = 8_000
export const HIGHER_INTRO_DURATION_MS = 13_000

export type HigherPick = 'higher' | 'lower'

export interface HigherRevealData {
  valueB: number
  correctPick: HigherPick
  winnerPlayerIds: PlayerId[]
  picks: Record<PlayerId, HigherPick>
  metricLabel: string
  sourceLabel: string
  isDemo: boolean
}

export interface HigherBoardView {
  kind: 'higher'
  isDemo: boolean
  questionPrompt: string
  termA: string
  valueA: number
  termB: string
  imageUrlA?: string | null
  imageUrlB?: string | null
  metricLabel: string
  periodLabel: string
  answeredCount: number
  eligibleCount: number
  abstainedIds?: PlayerId[]
  lockedPicks?: Record<PlayerId, HigherPick>
  reveal: HigherRevealData | null
}
