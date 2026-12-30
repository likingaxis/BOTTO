import type { Json, PlayerId } from '../../shared/contracts.js'

export const FRAMES_GAME_ID = 'frames' as const
export const FRAMES_MIN_PLAYERS = 1
export const FRAMES_STEP_DURATION_MS = 7_000
export const FRAMES_MAX_TITLE_LENGTH = 80

export type FramesStepName = 'frame1' | 'frame2' | 'frame3'

export interface FramesInput {
  title: string
  step?: FramesStepName
}

export type FramesPrompt =
  | { kind: 'wait'; message: string; solved?: boolean }
  | { kind: 'framesGuess'; stepName: FramesStepName; frameIndex: 1 | 2 | 3; maxLength: number }

export interface FramesRevealEntry {
  playerId: PlayerId
  solvedAtStep: FramesStepName | null
  fraction: number
  [key: string]: Json
}

export interface FramesRevealData {
  title: string
  year: number | null
  category: string
  assetUrls: string[]
  entries: FramesRevealEntry[]
  winnerPlayerIds: PlayerId[]
  isDemo: boolean
  [key: string]: Json
}

export interface FramesBoardView {
  kind: 'frames'
  questionId: string
  category: string
  stepName: FramesStepName
  frameIndex: 1 | 2 | 3
  visibleAssetUrls: string[]
  solvedCount: number
  attemptedCount: number
  eligibleCount: number
  isDemo: boolean
  reveal: FramesRevealData | null
  [key: string]: Json
}

const ROMAN_TO_ARABIC: Record<string, string> = {
  ii: '2',
  iii: '3',
  iv: '4',
  v: '5',
  vi: '6',
  vii: '7',
  viii: '8',
  ix: '9',
  x: '10',
}

/**
 * Normalizza spazi, punteggiatura, maiuscole e accenti preservando i numeri/sequel
 * (es. "Rocky II" -> "rocky 2", ma "Toy Story" !== "Toy Story 2").
 */
export function normalizeFrameTitle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''
  return cleaned
    .split(' ')
    .map((tok) => ROMAN_TO_ARABIC[tok] ?? tok)
    .join(' ')
}

export function matchesFrameTitle(
  guess: string,
  title: string,
  aliases: readonly string[],
): boolean {
  const normGuess = normalizeFrameTitle(guess)
  if (!normGuess) return false
  const accepted = new Set<string>([normalizeFrameTitle(title), ...aliases.map((a) => normalizeFrameTitle(a))])
  accepted.delete('')
  return accepted.has(normGuess)
}

/**
 * Regola T08-E (Espansioni.md):
 * Valori 3, 2, 1 tradotti in frazioni 1, 2/3, 1/3.
 */
export function computeFramesFraction(solvedAtStep: FramesStepName | null): number {
  switch (solvedAtStep) {
    case 'frame1':
      return 1
    case 'frame2':
      return Number((2 / 3).toFixed(4))
    case 'frame3':
      return Number((1 / 3).toFixed(4))
    default:
      return 0
  }
}
