import type { PlayerId } from '../../shared/contracts.js'

export const TAKES_GAME_ID = 'takes' as const
export const TAKES_MIN_PLAYERS = 4
export const TAKES_MIN_VALID_VOTES = 4
export const TAKES_VOTE_DURATION_MS = 8_000
export const TAKES_ESTIMATE_DURATION_MS = 10_000
export const TAKES_INTRO_DURATION_MS = 10_000

export type TakesStepName = 'vote' | 'estimate'

export interface TakesRevealEstimate {
  playerId: PlayerId
  percent: number
  diffPercent: number
  fraction: number
}

export interface TakesRevealData {
  cancelledInsufficientVotes: boolean
  validVotes: number
  yesCount: number | null
  noCount: number | null
  exactYesPercent: number | null
  estimates: TakesRevealEstimate[]
  isDemo: boolean
}

export interface TakesBoardView {
  kind: 'takes'
  isDemo: boolean
  stepName: TakesStepName
  statement: string
  highlight?: string
  questionPrompt: string
  answeredCount: number
  eligibleCount: number
  reveal: TakesRevealData | null
}

export function computeTakesFraction(estimatePercent: number, exactYesPercent: number): number {
  return Math.max(0, 1 - Math.abs(estimatePercent - exactYesPercent) / 100)
}
