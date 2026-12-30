import type { Json, PlayerId } from '../../shared/contracts.js'

export const YEAR_GAME_ID = 'year' as const
export const YEAR_MIN_PLAYERS = 1
export const YEAR_OPEN_DURATION_MS = 12_000
export const YEAR_MIN_VALUE = 1800
export const YEAR_MAX_VALUE = 2026
export const YEAR_TOLERANCE_YEARS = 10

export interface YearInput {
  year: number
}

export type YearPrompt =
  | { kind: 'wait'; message: string }
  | { kind: 'year'; minYear: number; maxYear: number; title?: string }

export interface YearRevealEntry {
  playerId: PlayerId
  estimatedYear: number
  /** estimatedYear - targetYear (negativo = troppo presto, positivo = troppo tardi) */
  diffYears: number
  absDiffYears: number
  fraction: number
  [key: string]: Json
}

export interface YearOffEraHighlight {
  playerId: PlayerId
  estimatedYear: number
  diffYears: number
  absDiffYears: number
  [key: string]: Json
}

export interface YearRevealData {
  targetYear: number
  sourceLabel: string
  isDemo: boolean
  entries: YearRevealEntry[]
  closestPlayerIds: PlayerId[]
  mostOffEra: YearOffEraHighlight | null
  [key: string]: Json
}

export interface YearBoardView {
  kind: 'year'
  questionId: string
  event: string
  category: string
  assetUrl: string | null
  isDemo: boolean
  answeredCount: number
  eligibleCount: number
  answeredPlayerIds: PlayerId[]
  previewYears: number[] | null
  reveal: YearRevealData | null
  [key: string]: Json
}

/**
 * Regola T08-A (Espansioni.md):
 * Per una stima a distanza `d` anni: frazione = max(0, 1 - d / 10).
 * Nessun bonus velocità; stime simmetriche (±d) ottengono lo stesso identico punteggio.
 */
export function computeYearFraction(estimatedYear: number, targetYear: number): number {
  if (!Number.isInteger(estimatedYear) || !Number.isInteger(targetYear)) return 0
  const d = Math.abs(estimatedYear - targetYear)
  if (d >= YEAR_TOLERANCE_YEARS) return 0
  return Math.max(0, Number((1 - d / YEAR_TOLERANCE_YEARS).toFixed(4)))
}
