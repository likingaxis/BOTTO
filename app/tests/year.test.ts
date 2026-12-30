import { describe, expect, it } from 'vitest'
import type { Context } from '../shared/contracts.js'
import { loadDemoYearQuestions, loadYearPack } from '../games/year/content.js'
import { computeYearFraction, YEAR_OPEN_DURATION_MS } from '../games/year/public.js'
import { yearGameModule, type YearQuestionPrivate } from '../games/year/server.js'

const DEMO_Q: YearQuestionPrivate = {
  id: 'year-test-01',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  event: 'Evento dimostrativo fittizio per test anno',
  year: 2010,
  category: 'Demo',
  sourceLabel: 'Fonte demo BOTTO!',
  assetId: null,
  assetPath: null,
}

function makeCtx(active: string[]): Context {
  return {
    sessionId: 'sess-year',
    roundId: 'r-1',
    active,
    mode: { kind: 'party' },
    priorScores: {},
    draws: [0.25],
  }
}

describe('T08-A · Indovina l’anno (modulo puro year)', () => {
  it('loads 36 playable verified events and 2 separate demo events from app/content/year/pack.json', () => {
    const pack = loadYearPack()
    const demos = loadDemoYearQuestions()
    expect(pack.length).toBe(36)
    expect(pack.every((q) => !q.isDemo && Number.isInteger(q.year))).toBe(true)
    expect(demos.length).toBe(2)
    expect(demos.every((q) => q.isDemo)).toBe(true)
    expect(YEAR_OPEN_DURATION_MS).toBe(12_000)
  })

  it('scores exact year=1, symmetric estimates equally (no speed bonus), >10 years=0, highlights off-era, and hides answer before reveal', () => {
    expect(computeYearFraction(2010, 2010)).toBe(1)
    expect(computeYearFraction(2007, 2010)).toBe(0.7)
    expect(computeYearFraction(2013, 2010)).toBe(0.7)
    expect(computeYearFraction(2000, 2010)).toBe(0)
    expect(computeYearFraction(1985, 2010)).toBe(0)

    let state = yearGameModule.create(makeCtx(['p1', 'p2', 'p3', 'p4']), DEMO_Q)

    // ZERO leak prima del reveal
    const openBoard = yearGameModule.board(state, 'open')
    expect(openBoard.reveal).toBeNull()
    expect(JSON.stringify(openBoard)).not.toContain('2010')
    expect(JSON.stringify(openBoard)).not.toContain('Fonte demo')

    // Validazione input invalidi
    expect(yearGameModule.validate(state, 'p1', { year: 1799 })).toBe(false)
    expect(yearGameModule.validate(state, 'p1', { year: 2027 })).toBe(false)
    expect(yearGameModule.validate(state, 'p1', { year: 2010.5 })).toBe(false)
    expect(yearGameModule.validate(state, 'p1', { year: '2010' })).toBe(false)
    expect(yearGameModule.validate(state, 'outsider', { year: 2010 })).toBe(false)

    // p1: anno esatto (2010), p2: -3 (2007), p3: +3 (2013), p4: molto fuori epoca (1980)
    let step = yearGameModule.answer(state, 'p1', { year: 2010 })
    expect(step.action).toBe('stay')
    state = step.state

    // Idempotenza / blocco doppio invio
    expect(yearGameModule.validate(state, 'p1', { year: 2005 })).toBe(false)
    const dup = yearGameModule.answer(state, 'p1', { year: 2005 })
    expect(dup.state.estimates.p1).toBe(2010)

    state = yearGameModule.answer(state, 'p2', { year: 2007 }).state
    state = yearGameModule.answer(state, 'p3', { year: 2013 }).state
    step = yearGameModule.answer(state, 'p4', { year: 1980 })
    expect(step.action).toBe('resolve')
    state = step.state

    const outcome = yearGameModule.score(state)
    expect(outcome.fractions).toEqual({
      p1: 1,
      p2: 0.7,
      p3: 0.7,
      p4: 0,
    })

    const revealBoard = yearGameModule.board(state, 'reveal')
    expect(revealBoard.reveal).not.toBeNull()
    expect(revealBoard.reveal?.targetYear).toBe(2010)
    expect(revealBoard.reveal?.closestPlayerIds).toEqual(['p1'])
    expect(revealBoard.reveal?.mostOffEra).toMatchObject({
      playerId: 'p4',
      estimatedYear: 1980,
      diffYears: -30,
      absDiffYears: 30,
    })
  })

  it('handles tie at equal distance and deadline with zero answers cleanly', () => {
    // Parità simmetrica: nessuno prende l'anno esatto, p1 e p2 equidistanti (±2)
    let st = yearGameModule.create(makeCtx(['p1', 'p2']), DEMO_Q)
    st = yearGameModule.answer(st, 'p1', { year: 2008 }).state
    st = yearGameModule.answer(st, 'p2', { year: 2012 }).state
    const tieOut = yearGameModule.score(st)
    expect(tieOut.fractions).toEqual({ p1: 0.8, p2: 0.8 })
    expect(yearGameModule.board(st, 'reveal').reveal?.closestPlayerIds).toEqual(['p1', 'p2'])

    // Nessuna risposta allo scadere del timer
    const empty = yearGameModule.create(makeCtx(['p1', 'p2']), DEMO_Q)
    const afterDeadline = yearGameModule.tick(empty, { kind: 'deadline' })
    expect(afterDeadline.action).toBe('resolve')
    const emptyOutcome = yearGameModule.score(afterDeadline.state)
    expect(emptyOutcome.fractions).toEqual({})
    expect(yearGameModule.board(afterDeadline.state, 'reveal').reveal?.mostOffEra).toBeNull()
  })
})
