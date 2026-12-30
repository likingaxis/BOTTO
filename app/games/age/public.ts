import type { Json, PlayerId } from '../../shared/contracts.js'

export const AGE_GAME_ID = 'age' as const
export const AGE_MIN_PLAYERS = 1
export const AGE_FIRST_DURATION_MS = 8_000
export const AGE_CLUE_DURATION_MS = 6_000
export const AGE_DEFAULT_BAND_WIDTH = 5
export const AGE_DEFAULT_CLUE_FACTOR = 0.8

export type AgeStepName = 'first' | 'clue'

export interface AgeBand {
  index: number
  min: number
  max: number | null
  label: string
  [key: string]: Json
}

export interface AgeConfig {
  bandWidth: number
  clueFactor: number
  minAge: number
  maxBandStart: number
  [key: string]: Json
}

export const DEFAULT_AGE_CONFIG: AgeConfig = {
  bandWidth: AGE_DEFAULT_BAND_WIDTH,
  clueFactor: AGE_DEFAULT_CLUE_FACTOR,
  minAge: 15,
  maxBandStart: 85,
}

export interface AgeInput {
  bandIndex: number
  step?: AgeStepName
}

export type AgePrompt =
  | { kind: 'wait'; message: string; lockedBandLabel?: string | null }
  | {
      kind: 'ageBand'
      clueLimit: number
      stepName: AgeStepName
      title: string
      clueText: string | null
      bands: AgeBand[]
      maxScorePercent: number
    }

export interface AgeRevealEntry {
  playerId: PlayerId
  bandIndex: number
  bandLabel: string
  lockedInStep: AgeStepName
  bandDistance: number
  fraction: number
  [key: string]: Json
}

export interface AgeRevealData {
  personName: string
  ageAtPhoto: number
  photoDate: string
  birthDate: string
  targetBandIndex: number
  targetBandLabel: string
  clue: string
  sourceUrl: string
  license: string
  isDemo: boolean
  entries: AgeRevealEntry[]
  winnerPlayerIds: PlayerId[]
  [key: string]: Json
}

export interface AgeBoardView {
  kind: 'age'
  questionId: string
  assetUrl: string
  clueLimit: number
  promptLabel: 'Età nella foto'
  stepName: AgeStepName
  clueText: string | null
  bands: AgeBand[]
  lockedCount: number
  eligibleCount: number
  lockedPlayerIds: PlayerId[]
  isDemo: boolean
  reveal: AgeRevealData | null
  [key: string]: Json
}

export function buildAgeBands(config: Partial<AgeConfig> = {}): AgeBand[] {
  const width = Math.max(1, config.bandWidth ?? DEFAULT_AGE_CONFIG.bandWidth)
  const minAge = config.minAge ?? DEFAULT_AGE_CONFIG.minAge
  const maxStart = config.maxBandStart ?? DEFAULT_AGE_CONFIG.maxBandStart
  const bands: AgeBand[] = []
  let idx = 0
  for (let start = minAge; start < maxStart; start += width) {
    const end = start + width - 1
    bands.push({ index: idx++, min: start, max: end, label: `${start}–${end}` })
  }
  bands.push({ index: idx, min: maxStart, max: null, label: `${maxStart}+` })
  return bands
}

export function getAgeBandIndex(age: number, bands: readonly AgeBand[]): number {
  if (bands.length === 0) return 0
  if (age < bands[0]!.min) return 0
  for (const b of bands) {
    if (b.max === null) {
      if (age >= b.min) return b.index
    } else if (age >= b.min && age <= b.max) {
      return b.index
    }
  }
  return bands[bands.length - 1]!.index
}

function parseStrictIsoDate(iso: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!match) return null
  const y = Number.parseInt(match[1]!, 10)
  const m = Number.parseInt(match[2]!, 10)
  const d = Number.parseInt(match[3]!, 10)
  if (m < 1 || m > 12 || d < 1 || d > 31) return null
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null
  }
  return { y, m, d }
}

/**
 * Calcola l'età esatta alla data dello scatto (YYYY-MM-DD).
 * Gestisce correttamente giorno prima/dopo il compleanno e 29 febbraio (anche negli anni non bisestili).
 * Restituisce null se una delle due date è incerta, invalida o photoDate < birthDate.
 */
export function calculateAgeAtDate(birthDateIso: string, photoDateIso: string): number | null {
  const birth = parseStrictIsoDate(birthDateIso)
  const photo = parseStrictIsoDate(photoDateIso)
  if (!birth || !photo) return null
  let age = photo.y - birth.y
  const hadBirthday = photo.m > birth.m || (photo.m === birth.m && photo.d >= birth.d)
  if (!hadBirthday) age -= 1
  if (age < 0 || age > 130) return null
  return age
}

/**
 * Regola T08-D (Espansioni.md):
 * fascia giusta = 1.0, confinante = 0.6, a 2 fasce = 0.2, altrimenti 0.
 * Se confermato al passo 2 (con indizio), moltiplica per clueFactor (default 0.8).
 */
export function computeAgeFraction(
  bandIndex: number,
  targetBandIndex: number,
  lockedInStep: AgeStepName,
  clueFactor = AGE_DEFAULT_CLUE_FACTOR,
): number {
  const dist = Math.abs(bandIndex - targetBandIndex)
  const base = dist === 0 ? 1 : dist === 1 ? 0.6 : dist === 2 ? 0.2 : 0
  if (base === 0) return 0
  const factor = lockedInStep === 'clue' ? clueFactor : 1
  return Number((base * factor).toFixed(4))
}
