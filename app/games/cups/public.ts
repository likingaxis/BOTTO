import type { PlayerId } from '../../shared/contracts.js'

export const CUPS_GAME_ID = 'cups' as const
export const CUPS_MIN_PLAYERS = 2
export const CUPS_INTRO_DURATION_MS = 4_000
export const CUPS_PEEK_DURATION_MS = 3_200
export const CUPS_PICK_DURATION_MS = 8_500

export const CUPS_SETTLE_MS = 900
export function cupsShuffleElapsed(count:number, duration:number, remaining:number) {
  return Math.max(0, count * duration + CUPS_SETTLE_MS - remaining)
}

export type CupsStepName = 'peek' | 'shuffle' | 'pick'
export type CupsPrizeKind = 'jackpot' | 'medium' | 'empty'

export interface CupsPrizeInfo {
  kind: CupsPrizeKind
  fraction: number
  label: string
  emoji: string
}

export const CUPS_PRIZE_META: Record<CupsPrizeKind, CupsPrizeInfo> = {
  jackpot: { kind: 'jackpot', fraction: 1, label: 'Jackpot 100%', emoji: '🏆' },
  medium: { kind: 'medium', fraction: 0.5, label: 'Premio 50%', emoji: '⭐' },
  empty: { kind: 'empty', fraction: 0, label: 'Vuoto', emoji: '💨' },
}

export interface CupsRevealData {
  finalPrizes: CupsPrizeKind[]
  picksBySlot: Record<number, PlayerId[]>
  winnerPlayerIds: PlayerId[]
  roundTitle: string
  isDemo: boolean
}

export interface CupsBoardView {
  kind: 'cups'
  isDemo: boolean
  stepName: CupsStepName
  roundTitle: string
  cupCount: number
  /** Premi iniziali visibili SOLO durante peek */
  initialPrizes: CupsPrizeKind[]
  lockedPicks?: Record<number, PlayerId[]>
  /** Sequenza deterministica di scambi [slotA, slotB] eseguita dalla TV */
  swaps: [number, number][]
  swapDurationMs: number
  /** Timestamp server di avvio della fase shuffle per sincronia animazione 60fps */
  shuffleStartedAtMs: number | null
  questionPrompt: string
  answeredCount: number
  eligibleCount: number
  reveal: CupsRevealData | null
}

/**
 * Calcola in modo deterministico l'ordine finale dei premi dopo tutti gli scambi [slotA, slotB].
 * Usata sia dal server per il punteggio sia dalla TV per la coreografia: zero divergenze possibili!
 */
export function computeFinalCupsPrizes(
  initialPrizes: readonly CupsPrizeKind[],
  swaps: readonly [number, number][],
): CupsPrizeKind[] {
  const arr = [...initialPrizes]
  for (const [a, b] of swaps) {
    if (a < 0 || b < 0 || a >= arr.length || b >= arr.length || a === b) continue
    const tmp = arr[a]!
    arr[a] = arr[b]!
    arr[b] = tmp
  }
  return arr
}

export interface CupAnimatedPose {
  cupId: number
  /** Posizione orizzontale normalizzata in unità slot (0 .. cupCount - 1) */
  slotX: number
  /** Offset arco verticale normalizzato (-1 .. +1) durante lo scambio */
  arcY: number
  /** Indice finale dello slot attuale (0 .. cupCount - 1) */
  currentSlot: number
}


/**
 * Calcola la posa animata di ogni bicchiere fisico a un dato elapsedMs dall'inizio dello shuffle.
 */
export function computeCupsPosesAtElapsed(
  cupCount: number,
  swaps: readonly [number, number][],
  swapDurationMs: number,
  elapsedMs: number,
): CupAnimatedPose[] {
  const cupAtSlot = Array.from({ length: cupCount }, (_, i) => i)
  const safeDur = Math.max(80, swapDurationMs)
  const clampedElapsed = Math.max(0, elapsedMs)
  const totalCompleted = Math.min(swaps.length, Math.floor(clampedElapsed / safeDur))

  for (let i = 0; i < totalCompleted; i += 1) {
    const [a, b] = swaps[i]!
    const tmp = cupAtSlot[a]!
    cupAtSlot[a] = cupAtSlot[b]!
    cupAtSlot[b] = tmp
  }

  const slotOfCup = new Array<number>(cupCount)
  for (let slot = 0; slot < cupCount; slot += 1) {
    slotOfCup[cupAtSlot[slot]!] = slot
  }

  const poses: CupAnimatedPose[] = Array.from({ length: cupCount }, (_, cupId) => ({
    cupId,
    slotX: slotOfCup[cupId]!,
    arcY: 0,
    currentSlot: slotOfCup[cupId]!,
  }))

  if (totalCompleted < swaps.length) {
    const [a, b] = swaps[totalCompleted]!
    const localMs = clampedElapsed - totalCompleted * safeDur
    const u = Math.max(0, Math.min(1, localMs / safeDur))
    // Lower peak speed at the crossing while keeping zero velocity at each dock.
    const e = u * u * (3 - 2 * u)
    const arc = Math.sin(Math.PI * u)

    const cupA = cupAtSlot[a]!
    const cupB = cupAtSlot[b]!

    poses[cupA] = {
      cupId: cupA,
      slotX: a + (b - a) * e,
      arcY: -arc,
      currentSlot: u < 0.5 ? a : b,
    }
    poses[cupB] = {
      cupId: cupB,
      slotX: b + (a - b) * e,
      arcY: arc,
      currentSlot: u < 0.5 ? b : a,
    }
  }

  return poses
}
