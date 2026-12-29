import { describe, expect, it } from 'vitest'
import { takesGameModule, type TakesQuestionPrivate } from '../games/takes/server.js'

const sampleTake: TakesQuestionPrivate = {
  id: 't-1',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  statement: 'La pizza con ananas è accettabile.',
  isGuestSubmitted: false,
}

describe('Estensione · Hot Take Anonimi (takes)', () => {
  it('runs 2 steps, preserves anonymity, and computes exact fraction 0.85 for 3/4 yes with estimate 60', () => {
    let state = takesGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3', 'p4'],
        mode: { kind: 'single', game: 'takes' },
        priorScores: { p1: 0, p2: 0, p3: 0, p4: 0 },
        draws: [0],
      },
      sampleTake,
    )

    state = takesGameModule.answer(state, 'p1', { vote: true }).state
    state = takesGameModule.answer(state, 'p2', { vote: true }).state
    state = takesGameModule.answer(state, 'p3', { vote: true }).state
    const step1End = takesGameModule.answer(state, 'p4', { vote: false })
    expect(step1End.action).toBe('nextStep')
    state = step1End.state
    expect(state.stepName).toBe('estimate')

    // Prima della chiusura del passo 2 nessun dato aggregato è visibile
    const boardMid = JSON.stringify(takesGameModule.board(state, 'open'))
    expect(boardMid).toContain('"reveal":null')
    expect(boardMid).not.toContain('75')
    expect(boardMid).not.toContain('yesVotes')

    // p1 stima 60%, p2 stima 75%, p3 manca la stima (resta nel denominatore!)
    state = takesGameModule.answer(state, 'p1', { percent: 60 }).state
    state = takesGameModule.answer(state, 'p2', { percent: 75 }).state
    const deadline = takesGameModule.tick(state, { kind: 'deadline' })
    expect(deadline.action).toBe('resolve')

    const outcome = takesGameModule.score(deadline.state)
    expect(outcome.fractions.p1).toBeCloseTo(0.85, 6)
    expect(outcome.fractions.p2).toBeCloseTo(1, 6)
    expect(outcome.fractions.p3).toBe(0)
    expect(outcome.fractions.p4).toBe(0)

    // Nessun elenco nominativo per schieramento Sì/No nel reveal
    const revealJson = JSON.stringify(outcome.reveal)
    expect(revealJson).not.toContain('votedYes')
    expect(revealJson).not.toContain('votedNo')
  })

  it('cancels with 0 points and hides aggregate when fewer than 4 votes are received', () => {
    let state = takesGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3', 'p4'],
        mode: { kind: 'single', game: 'takes' },
        priorScores: { p1: 0, p2: 0, p3: 0, p4: 0 },
        draws: [0],
      },
      sampleTake,
    )

    state = takesGameModule.answer(state, 'p1', { vote: true }).state
    state = takesGameModule.answer(state, 'p2', { vote: false }).state
    state = takesGameModule.answer(state, 'p3', { vote: true }).state
    const step1Timeout = takesGameModule.tick(state, { kind: 'deadline' })
    expect(step1Timeout.action).toBe('resolve')
    expect(step1Timeout.state.cancelledInsufficientVotes).toBe(true)

    const out = takesGameModule.score(step1Timeout.state)
    expect(out.fractions).toEqual({ p1: 0, p2: 0, p3: 0, p4: 0 })
    const rev = out.reveal as { exactYesPercent: number | null, yesCount: number | null }
    expect(rev.exactYesPercent).toBeNull()
    expect(rev.yesCount).toBeNull()
  })
})
