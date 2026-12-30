import type { Json, PlayerId, Snapshot } from '../../shared/contracts.js'

type ExtractSnapshot<R extends Snapshot['role']> = Extract<Snapshot, { role: R }>

export const PRICE_GAME_ID = 'price' as const
export const PRICE_MIN_PLAYERS = 2
export const PRICE_MAX_CENTS = 100_000_000 // 1.000.000,00 €
export const PRICE_OPEN_DURATION_MS = 18_000
export const PRICE_EXAMPLE_MS = 10_000
export const PRICE_INTRO_DURATION_MS = 5_000
export const PRICE_DRAW_DURATION_MS = 4_300
export const PRICE_REVEAL_DURATION_MS = 7_000
export const PRICE_REVEAL_DRAMATIC_DURATION_MS = 11_000
export const PRICE_STANDINGS_DURATION_MS = 8_000

export type AspectRatioKind = 'landscape' | 'portrait'

export interface PriceRevealEntry {
  playerId: PlayerId
  cents: number
  diffCents: number
  fraction: number
}

export interface PriceRevealData {
  targetPriceCents: number
  currency: 'EUR'
  estimates: PriceRevealEntry[]
  closestPlayerIds: PlayerId[]
  isDemo: boolean
  sourceLabel: string
}

export interface PriceBoardView {
  kind: 'price'
  isDemo: boolean
  questionPrompt: string
  itemTitle: string
  assetUrl: string
  aspectRatio: AspectRatioKind
  answeredCount: number
  eligibleCount: number
  preview?: { playerId: PlayerId; cents: number }[]
  reveal: PriceRevealData | null
}

/**
 * Converte una stringa inserita dal telefono (con virgola o punto) in centesimi interi.
 * Restituisce null se vuota, negativa, zero, con più di 2 decimali o oltre il massimo consentito.
 */
export function parseEuroInputToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/€/g, '').replace(/\s+/g, '')
  if (!cleaned) return null
  if (cleaned.startsWith('-') || cleaned.startsWith('+')) return null

  const normalized = cleaned.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null
  }

  const [wholePart, fracPart = ''] = normalized.split('.')
  if (!wholePart) return null

  const euros = Number.parseInt(wholePart, 10)
  const paddedFrac = (fracPart + '00').slice(0, 2)
  const centsPart = Number.parseInt(paddedFrac, 10)

  if (!Number.isSafeInteger(euros) || !Number.isSafeInteger(centsPart)) {
    return null
  }

  const totalCents = euros * 100 + centsPart
  if (!Number.isSafeInteger(totalCents) || totalCents < 1 || totalCents > PRICE_MAX_CENTS) {
    return null
  }
  return totalCents
}

export function formatCentsEur(cents: number): string {
  const abs = Math.abs(Math.trunc(cents))
  const euros = Math.floor(abs / 100)
  const rem = abs % 100
  const formattedInt = euros.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const sign = cents < 0 ? '-' : ''
  return `${sign}${formattedInt},${rem.toString().padStart(2, '0')} €`
}

/**
 * Calcola la frazione in [0, 1] per Il prezzo giusto:
 * max(0, 1 - abs(S - P) / P)
 */
export function computePriceFraction(estimateCents: number, targetPriceCents: number): number {
  if (targetPriceCents <= 0 || estimateCents <= 0) return 0
  return Math.max(0, 1 - Math.abs(estimateCents - targetPriceCents) / targetPriceCents)
}

/**
 * Fixture pubbliche di stato per Codex (T02) e modalità sviluppo TV (?dev=1).
 * Non includono segreti di produzione né prezzi di annunci reali.
 */
export function createPriceDevFixtures(lanUrl = 'http://192.168.1.10:3000'): Record<string, ExtractSnapshot<'tv'>> {
  const now = Date.now()
  const basePlayers = [
    { playerId: 'p-1', name: 'Luca', avatarId: 'smile', selfieUrl: null, connected: true, spectator: false, points: 100, lastDelta: 100, rank: 1 },
    { playerId: 'p-2', name: 'Giulia', avatarId: 'wink', selfieUrl: null, connected: true, spectator: false, points: 80, lastDelta: 80, rank: 2 },
    { playerId: 'p-3', name: 'Marco', avatarId: 'joy', selfieUrl: null, connected: true, spectator: false, points: 80, lastDelta: 80, rank: 2 },
  ]
  const common = {
    role: 'tv' as const,
    sessionId: 'dev-fixture',
    mode: { kind: 'single' as const, game: 'price' as const },
    revision: 1,
    game: 'price' as const,
    roundId: 'round-dev-1',
    stepId: 'step-dev-1',
    stepName: 'estimate',
    serverNowMs: now,
    paused: false,
    cues: [],
    minimumPlayers: PRICE_MIN_PLAYERS,
    questionIndex: 1,
    questionTotal: 1,
    lanUrl,
    qrSvg: '',
    showQr: false,
  }

  const baseBoard: PriceBoardView = {
    kind: 'price',
    isDemo: true,
    questionPrompt: 'Quanto chiede il venditore?',
    itemTitle: 'Lampada da tavolo a forma di papera (Demo)',
    assetUrl: '/media/price/demo-01',
    aspectRatio: 'landscape',
    answeredCount: 2,
    eligibleCount: 3,
    reveal: null,
  }

  return {
    lobby: {
      ...common,
      phase: 'lobby',
      game: null,
      roundId: null,
      stepId: null,
      stepName: null,
      closesAtMs: null,
      remainingMs: null,
      board: null,
      players: basePlayers.map((p) => ({ ...p, points: 0, lastDelta: 0, rank: 1 })),
    },
    draw: {
      ...common,
      phase: 'draw',
      closesAtMs: now + 2500,
      remainingMs: 2500,
      board: null,
      players: basePlayers.map((p) => ({ ...p, points: 0, lastDelta: 0, rank: 1 })),
    },
    intro: {
      ...common,
      phase: 'intro',
      closesAtMs: now + 5000,
      remainingMs: 5000,
      board: { ...baseBoard, answeredCount: 0 } as unknown as Json,
      players: basePlayers.map((p) => ({ ...p, points: 0, lastDelta: 0, rank: 1 })),
    },
    open: {
      ...common,
      phase: 'open',
      closesAtMs: now + 15000,
      remainingMs: 15000,
      board: baseBoard as unknown as Json,
      players: basePlayers.map((p) => ({ ...p, points: 0, lastDelta: 0, rank: 1 })),
    },
    locked: {
      ...common,
      phase: 'locked',
      closesAtMs: null,
      remainingMs: 0,
      board: { ...baseBoard, answeredCount: 3 } as unknown as Json,
      players: basePlayers.map((p) => ({ ...p, points: 0, lastDelta: 0, rank: 1 })),
    },
    reveal: {
      ...common,
      phase: 'reveal',
      closesAtMs: now + 6000,
      remainingMs: 6000,
      board: {
        ...baseBoard,
        answeredCount: 3,
        reveal: {
          targetPriceCents: 5000,
          currency: 'EUR',
          isDemo: true,
          sourceLabel: 'Contenuto dimostrativo locale',
          closestPlayerIds: ['p-1'],
          estimates: [
            { playerId: 'p-1', cents: 5000, diffCents: 0, fraction: 1 },
            { playerId: 'p-2', cents: 4000, diffCents: -1000, fraction: 0.8 },
            { playerId: 'p-3', cents: 6000, diffCents: 1000, fraction: 0.8 },
          ],
        },
      } as unknown as Json,
      players: basePlayers,
    },
    standings: {
      ...common,
      phase: 'standings',
      closesAtMs: now + 6000,
      remainingMs: 6000,
      board: { ...baseBoard, answeredCount: 3 } as unknown as Json,
      players: basePlayers,
    },
    end: {
      ...common,
      phase: 'end',
      closesAtMs: null,
      remainingMs: null,
      board: { ...baseBoard, answeredCount: 3 } as unknown as Json,
      players: basePlayers,
    },
  }
}
