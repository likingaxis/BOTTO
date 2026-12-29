import { describe, expect, it } from 'vitest'
import { higherGameModule, type HigherQuestionPrivate } from '../games/higher/server.js'

const zeroQuestion: HigherQuestionPrivate = {
  id: 'h-zero',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  termA: 'Ricetta tradizionale delle lenticchie di Capodanno con cotechino artigianale',
  valueA: 85,
  termB: 'Macchina del tempo fai da te con componenti trovati in cucina',
  valueB: 0,
  metricLabel: 'Indice relativo',
  periodLabel: 'Italia · 2026',
  sourceLabel: 'Demo',
  verificationDate: '2026-12-28',
}

describe('P2 · Alto o basso (higher)', () => {
  it('handles long terms, valueB = 0, hides valueB before reveal, and awards equal 1 without speed bonus', () => {
    let state = higherGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3'],
        mode: { kind: 'single', game: 'higher' },
        priorScores: { p1: 0, p2: 0, p3: 0 },
        draws: [0],
      },
      zeroQuestion,
    )

    // Nessun leak di valueB prima del reveal
    const openBoard = JSON.stringify(higherGameModule.board(state, 'open'))
    expect(openBoard).toContain(zeroQuestion.termA)
    expect(openBoard).toContain('"reveal":null')
    expect(openBoard).not.toContain('"valueB"')

    state = higherGameModule.answer(state, 'p1', { pick: 'lower' }).state
    state = higherGameModule.answer(state, 'p2', { pick: 'lower' }).state
    const last = higherGameModule.answer(state, 'p3', { pick: 'higher' })
    expect(last.action).toBe('resolve')

    const outcome = higherGameModule.score(last.state)
    expect(outcome.fractions.p1).toBe(1)
    expect(outcome.fractions.p2).toBe(1) // nessuna penalità velocità
    expect(outcome.fractions.p3).toBe(0)
  })

  it('detects unanimous wrong and lone winner facts', () => {
    const base = higherGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3'],
        mode: { kind: 'party' },
        priorScores: { p1: 0, p2: 0, p3: 0 },
        draws: [0],
      },
      zeroQuestion,
    )

    let allWrong = higherGameModule.answer(base, 'p1', { pick: 'higher' }).state
    allWrong = higherGameModule.answer(allWrong, 'p2', { pick: 'higher' }).state
    allWrong = higherGameModule.answer(allWrong, 'p3', { pick: 'higher' }).state
    const wrongOut = higherGameModule.score(allWrong)
    expect(wrongOut.facts.some((f) => f.id === 'higher.allWrong')).toBe(true)
    expect(wrongOut.fractions).toEqual({ p1: 0, p2: 0, p3: 0 })

    let lone = higherGameModule.answer(base, 'p1', { pick: 'lower' }).state
    lone = higherGameModule.answer(lone, 'p2', { pick: 'higher' }).state
    lone = higherGameModule.answer(lone, 'p3', { pick: 'higher' }).state
    const loneOut = higherGameModule.score(lone)
    expect(loneOut.facts.some((f) => f.id === 'higher.loneWinner')).toBe(true)
  })
})
