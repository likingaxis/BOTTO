import type { PlayerId } from '../../shared/contracts.js'

export const HUES_GAME_ID = 'hues' as const
export const HUES_MIN_PLAYERS = 3
export const HUES_ROWS = 6
export const HUES_COLS = 6
export const HUES_CLUE_DURATION_MS = 15_000
export const HUES_GUESS_DURATION_MS = 12_000
export const HUES_INTRO_DURATION_MS = 10_000

export const HUES_COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
export const HUES_ROW_LABELS = ['1', '2', '3', '4', '5', '6'] as const

/**
 * Griglia sRGB 6x6 condivisa in modo identico fra TV e telefoni (nessun filtro o luce 3D).
 * Colonne A–F (tonalità), righe 1–6 (chiarezza / saturazione).
 */
export const HUES_GRID_SRGB: readonly (readonly string[])[] = [
  ['#FFB3C1', '#FFD1A9', '#FFF2A6', '#B7F0B1', '#A8E4FF', '#D7C0FF'],
  ['#FF7A94', '#FFAE6B', '#FFE066', '#7BE07A', '#5CC8FF', '#B58CFF'],
  ['#F24468', '#FF842B', '#F7C41F', '#3DC25B', '#1DA1F2', '#8B5CF6'],
  ['#D61F48', '#E05A00', '#D49B00', '#1E9B47', '#0077CC', '#6D28D9'],
  ['#A31234', '#A83F00', '#9E7000', '#146E33', '#005099', '#4C1D95'],
  ['#6B0B23', '#6E2800', '#694900', '#0C4721', '#003060', '#2E1065'],
] as const

export type HuesStepName = 'clue' | 'guess'

export interface HuesGuessEntry {
  playerId: PlayerId
  row: number
  col: number
  coord: string
  distance: number
  fraction: number
}

export interface HuesRevealData {
  cancelledNoClue: boolean
  clueGiverId: PlayerId
  targetRow: number
  targetCol: number
  targetCoord: string
  targetSwatch: string
  guesses: HuesGuessEntry[]
  clueGiverFraction: number
}

export interface HuesBoardView {
  kind: 'hues'
  stepName: HuesStepName
  clueGiverId: PlayerId
  swatches: string[][]
  questionPrompt: string
  screenNote: string
  answeredCount: number
  guessersEligible: number
  reveal: HuesRevealData | null
}

export function formatHueCoord(row: number, col: number): string {
  return `${HUES_COL_LABELS[col] ?? '?'}${HUES_ROW_LABELS[row] ?? '?'}`
}

export function computeHueDistance(r1: number, c1: number, r2: number, c2: number): number {
  return Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2))
}

export function computeHueFractionFromDistance(distance: number): number {
  if (distance === 0) return 1
  if (distance === 1) return 0.6
  if (distance === 2) return 0.25
  return 0
}
