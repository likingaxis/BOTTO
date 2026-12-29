import { randomInt } from 'node:crypto'
import type { CupsPrizeKind } from './public.js'
import type { CupsRoundPrivate } from './server.js'

function shufflePrizes(prizes: readonly CupsPrizeKind[]): CupsPrizeKind[] {
  const arr = [...prizes]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

/**
 * Genera una sequenza di scambi [slotA, slotB] mai ridondante
 * (evita di fare lo stesso scambio due volte di fila così il movimento resta sempre imprevedibile).
 */
export function generateCupsSwaps(cupCount: number, swapCount: number): [number, number][] {
  const swaps: [number, number][] = []
  let prevKey = ''

  for (let i = 0; i < swapCount; i += 1) {
    let a = 0
    let b = 1
    let key = ''
    for (let attempt = 0; attempt < 12; attempt += 1) {
      a = randomInt(0, cupCount)
      b = randomInt(0, cupCount - 1)
      if (b >= a) b += 1
      const lo = Math.min(a, b)
      const hi = Math.max(a, b)
      key = `${lo}-${hi}`
      if (key !== prevKey) break
    }
    prevKey = key
    swaps.push([a, b])
  }
  return swaps
}

interface CupsPreset {
  id: string
  roundTitle: string
  cupCount: number
  prizes: CupsPrizeKind[]
  swapCount: number
  swapDurationMs: number
}

const CUPS_PRESETS: readonly CupsPreset[] = [
  {
    id: 'cups-r1',
    roundTitle: 'Riscaldamento · 3 bicchieri',
    cupCount: 3,
    prizes: ['jackpot', 'medium', 'empty'],
    swapCount: 6,
    swapDurationMs: 560,
  },
  {
    id: 'cups-r2',
    roundTitle: 'Tutto o niente! · 1 solo bicchiere pieno',
    cupCount: 3,
    prizes: ['jackpot', 'empty', 'empty'],
    swapCount: 9,
    swapDurationMs: 420,
  },
  {
    id: 'cups-r3',
    roundTitle: 'Quattro bicchieri · livello casinò',
    cupCount: 4,
    prizes: ['jackpot', 'medium', 'empty', 'empty'],
    swapCount: 10,
    swapDurationMs: 390,
  },
  {
    id: 'cups-r4',
    roundTitle: 'CAOS TOTALE · velocità turbo!',
    cupCount: 4,
    prizes: ['jackpot', 'medium', 'empty', 'empty'],
    swapCount: 13,
    swapDurationMs: 300,
  },
  {
    id: 'cups-r5',
    roundTitle: 'Mano d’oro · 4 bicchieri, 1 solo Jackpot',
    cupCount: 4,
    prizes: ['jackpot', 'empty', 'empty', 'empty'],
    swapCount: 14,
    swapDurationMs: 280,
  },
  {
    id: 'cups-r6',
    roundTitle: 'Gran Casinò · finale lampo',
    cupCount: 4,
    prizes: ['jackpot', 'medium', 'medium', 'empty'],
    swapCount: 16,
    swapDurationMs: 255,
  },
]

export function loadCupsRounds(): CupsRoundPrivate[] {
  return CUPS_PRESETS.map((preset) => ({
    id: preset.id,
    version: 1,
    language: 'it',
    reviewStatus: 'verified',
    isDemo: false,
    roundTitle: preset.roundTitle,
    cupCount: preset.cupCount,
    initialPrizes: shufflePrizes(preset.prizes),
    swaps: generateCupsSwaps(preset.cupCount, preset.swapCount),
    swapDurationMs: preset.swapDurationMs,
  }))
}
