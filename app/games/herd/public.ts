import type { PlayerId } from '../../shared/contracts.js'

export const HERD_GAME_ID = 'herd' as const
export const HERD_MIN_PLAYERS = 4
export const HERD_OPEN_DURATION_MS = 15_000
export const HERD_LOCK_MERGE_DURATION_MS = 6_000
export const HERD_INTRO_DURATION_MS = 10_000
export const HERD_MAX_WORD_LENGTH = 32

export type HerdVariant = 'gregge' | 'gemello'

export interface HerdAnonymousGroup {
  groupId: string
  label: string
  count: number
}

export interface HerdRevealGroup {
  groupId: string
  label: string
  playerIds: PlayerId[]
  fraction: number
  isPinkCow: boolean
}

export interface HerdRevealData {
  variant: HerdVariant
  groups: HerdRevealGroup[]
  pinkCowPlayerIds: PlayerId[]
  isDemo: boolean
}

export interface HerdBoardView {
  kind: 'herd'
  isDemo: boolean
  variant: HerdVariant
  promptText: string
  highlight?: string
  ruleHint: string
  answeredCount: number
  eligibleCount: number
  lockedGroups: HerdAnonymousGroup[] | null
  reveal: HerdRevealData | null
}

/**
 * Normalizza una parola/frase breve per Mente alveare:
 * Unicode NFKD (rimuove accenti), minuscolo, apostrofi e punteggiatura ripuliti, spazi compressi.
 */
export function normalizeHerdWord(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`´]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
