import { describe, expect, it } from 'vitest'
import {
  computePriceFraction,
  formatCentsEur,
  parseEuroInputToCents,
} from '../games/price/public.js'
import { priceGameModule, type PriceQuestionPrivate } from '../games/price/server.js'
import {
  filterAvailablePriceQuestions,
  loadDemoPriceQuestions,
} from '../games/price/demo-content.js'

const sampleLamp: PriceQuestionPrivate = {
  id: 'test-lamp',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  itemTitle: 'Lampada da tavolo (Test)',
  assetId: 'demo-01',
  assetPath: '/tmp/lamp.svg',
  aspectRatio: 'landscape',
  currency: 'EUR',
  priceCents: 5000,
  sourceLabel: 'Demo',
  sourceUrl: 'https://example.com/secret-listing-50-eur',
  verificationDate: '2026-12-28',
  tags: ['lamp'],
}

describe('price public helpers', () => {
  it('converts comma and dot euro strings into integer cents safely', () => {
    expect(parseEuroInputToCents('50')).toBe(5000)
    expect(parseEuroInputToCents('50,00')).toBe(5000)
    expect(parseEuroInputToCents('50.00')).toBe(5000)
    expect(parseEuroInputToCents('39,90')).toBe(3990)
    expect(parseEuroInputToCents('39.90 €')).toBe(3990)
    expect(parseEuroInputToCents('0,01')).toBe(1)
    expect(parseEuroInputToCents('0.01')).toBe(1)
  })

  it('rejects zero, negative, symbolic, malformed or out-of-range inputs', () => {
    expect(parseEuroInputToCents('')).toBeNull()
    expect(parseEuroInputToCents('0')).toBeNull()
    expect(parseEuroInputToCents('0,00')).toBeNull()
    expect(parseEuroInputToCents('-5')).toBeNull()
    expect(parseEuroInputToCents('12,345')).toBeNull()
    expect(parseEuroInputToCents('abc')).toBeNull()
    expect(parseEuroInputToCents('999999999')).toBeNull()
  })

  it('formats cents in Italian EUR notation', () => {
    expect(formatCentsEur(5000)).toBe('50,00 €')
    expect(formatCentsEur(3990)).toBe('39,90 €')
    expect(formatCentsEur(1)).toBe('0,01 €')
    expect(formatCentsEur(125050)).toBe('1.250,50 €')
  })

  it('computes symmetric fractions max(0, 1 - |S - P| / P)', () => {
    expect(computePriceFraction(5000, 5000)).toBe(1)
    expect(computePriceFraction(4000, 5000)).toBeCloseTo(0.8, 6)
    expect(computePriceFraction(6000, 5000)).toBeCloseTo(0.8, 6)
    expect(computePriceFraction(10000, 5000)).toBe(0)
    expect(computePriceFraction(20000, 5000)).toBe(0)
  })
})

describe('priceGameModule pure rules & privacy', () => {
  it('scores 50,00 / 40 / 60 on 50 € as 1.0 / 0.8 / 0.8 (100, 80, 80)', () => {
    let state = priceGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3'],
        mode: { kind: 'single', game: 'price' },
        priorScores: { p1: 0, p2: 0, p3: 0 },
        draws: [0],
      },
      sampleLamp,
    )

    const s1 = priceGameModule.answer(state, 'p1', { cents: 5000 })
    expect(s1.action).toBe('stay')
    state = s1.state

    const s2 = priceGameModule.answer(state, 'p2', { cents: 4000 })
    expect(s2.action).toBe('stay')
    state = s2.state

    const s3 = priceGameModule.answer(state, 'p3', { cents: 6000 })
    expect(s3.action).toBe('resolve')
    state = s3.state

    const outcome = priceGameModule.score(state)
    expect(Math.round(100 * outcome.fractions.p1!)).toBe(100)
    expect(Math.round(100 * outcome.fractions.p2!)).toBe(80)
    expect(Math.round(100 * outcome.fractions.p3!)).toBe(80)
    expect(outcome.facts.some((f) => f.id === 'price.exact')).toBe(true)
  })

  it('keeps a single estimate private and hides the solution until reveal', () => {
    let state = priceGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2'],
        mode: { kind: 'party' },
        priorScores: { p1: 0, p2: 0 },
        draws: [0],
      },
      sampleLamp,
    )
    state = priceGameModule.answer(state, 'p1', { cents: 4200 }).state

    for (const phase of ['lobby', 'draw', 'intro', 'open', 'locked'] as const) {
      const boardJson = JSON.stringify(priceGameModule.board(state, phase))
      expect(boardJson).not.toContain('5000')
      expect(boardJson).not.toContain('secret-listing')
      expect(boardJson).not.toContain('4200')
      expect(boardJson).toContain('"reveal":null')
    }

    state = priceGameModule.answer(state, 'p2', { cents: 100000000 }).state
    expect(priceGameModule.board(state, 'open')).not.toHaveProperty('preview')
    const locked = priceGameModule.board(state, 'locked')
    expect(locked).toMatchObject({
      reveal: null,
      preview: [{ playerId: 'p1', cents: 4200 }, { playerId: 'p2', cents: 100000000 }],
    })
    expect(JSON.stringify(locked)).not.toMatch(/5000|secret-listing|diffCents|closestPlayerIds/)

    const revealBoard = JSON.stringify(priceGameModule.board(state, 'reveal'))
    expect(revealBoard).toContain('"targetPriceCents":5000')
    expect(revealBoard).toContain('4200')
    expect(revealBoard).not.toContain('secret-listing')
  })

  it('handles zero-answer deadline cleanly and tags lamp 10x overestimate', () => {
    const emptyState = priceGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2'],
        mode: { kind: 'single', game: 'price' },
        priorScores: { p1: 0, p2: 0 },
        draws: [0],
      },
      sampleLamp,
    )
    const tick = priceGameModule.tick(emptyState, { kind: 'deadline' })
    expect(tick.action).toBe('resolve')
    const out = priceGameModule.score(tick.state)
    expect(out.fractions.p1).toBe(0)
    expect(out.fractions.p2).toBe(0)

    const overState = priceGameModule.answer(emptyState, 'p1', { cents: 55000 }).state
    const overOutcome = priceGameModule.score(overState)
    expect(overOutcome.facts.some((f) => f.id === 'price.overestimate')).toBe(true)
  })

  it('loads local demo pack with both portrait and landscape images and filters missing files', () => {
    const demo = loadDemoPriceQuestions()
    expect(demo.length).toBeGreaterThanOrEqual(2)
    expect(demo.some((q) => q.aspectRatio === 'portrait')).toBe(true)
    expect(demo.some((q) => q.aspectRatio === 'landscape')).toBe(true)

    const available = filterAvailablePriceQuestions([
      ...demo,
      { ...sampleLamp, id: 'missing-asset', assetPath: '/nonexistent/missing-photo.jpg' },
    ])
    expect(available.some((q) => q.id === 'missing-asset')).toBe(false)
    expect(available.length).toBe(demo.length)
  })
})
