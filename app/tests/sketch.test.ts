import { describe, expect, it } from 'vitest'
import type { Context } from '../shared/contracts.js'
import { loadDemoSketchQuestions, loadSketchPack } from '../games/sketch/content.js'
import { SKETCH_MAX_POINTS, SKETCH_MIN_PLAYERS } from '../games/sketch/public.js'
import { sketchGameModule, type SketchQuestionPrivate } from '../games/sketch/server.js'

const DEMO_Q: SketchQuestionPrivate = {
  id: 'sketch-test-01',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  category: 'Demo',
  word: 'Cappello da festa',
}

function makeCtx(active: string[], drawSeed = 0.0): Context {
  return {
    sessionId: 'sess-sketch',
    roundId: 'r-1',
    active,
    mode: { kind: 'party' },
    priorScores: {},
    draws: [drawSeed],
  }
}

const VALID_LINE = [
  { x: 0.1, y: 0.2 },
  { x: 0.5, y: 0.6 },
  { x: 0.8, y: 0.3 },
]

describe('T08-C · Un tratto di troppo (modulo puro sketch)', () => {
  it('loads 128 words across 8 categories + 1 demo and enforces min 4 players', () => {
    const pack = loadSketchPack()
    const demos = loadDemoSketchQuestions()
    expect(pack.length).toBe(128)
    expect(new Set(pack.map((q) => q.category)).size).toBe(8)
    expect(demos.length).toBe(1)
    expect(demos[0]?.isDemo).toBe(true)
    expect(SKETCH_MIN_PLAYERS).toBe(4)
    expect(() => sketchGameModule.create(makeCtx(['p1', 'p2', 'p3']), DEMO_Q)).toThrow()
  })

  it('validates normalized [0,1] coordinates & point limits, prevents leaks before reveal, and handles infiltrator caught vs escaped', () => {
    // drawSeed=0 -> p1 è l'infiltrato
    let state = sketchGameModule.create(makeCtx(['p1', 'p2', 'p3', 'p4'], 0), DEMO_Q)
    expect(state.infiltratorPlayerId).toBe('p1')

    // ZERO leak sulla TV e nei prompt di attesa!
    const tvBoard = sketchGameModule.board(state, 'open')
    expect(tvBoard.reveal).toBeNull()
    expect(JSON.stringify(tvBoard)).not.toContain('Cappello da festa')
    expect(JSON.stringify(tvBoard)).not.toContain('infiltrator')

    // L'infiltrato (p1) riceve secretWord: null; gli altri ricevono la parola segreta
    const p1Prompt = sketchGameModule.prompt(state, 'p1')
    expect(p1Prompt.kind).toBe('sketchDraw')
    if (p1Prompt.kind === 'sketchDraw') expect(p1Prompt.secretWord).toBeNull()

    const p2Prompt = sketchGameModule.prompt(state, 'p2')
    expect(p2Prompt.kind).toBe('wait')
    if (p2Prompt.kind === 'wait') expect(p2Prompt.secretWord).toBe('Cappello da festa')

    // Coordinate fuori range [0,1] o troppi punti respinti
    expect(sketchGameModule.validate(state, 'p1', { points: [{ x: -0.1, y: 0.5 }, { x: 0.5, y: 0.5 }] })).toBe(false)
    expect(sketchGameModule.validate(state, 'p1', { points: [{ x: 1.2, y: 0.5 }, { x: 0.5, y: 0.5 }] })).toBe(false)
    expect(sketchGameModule.validate(state, 'p1', { points: [{ x: 0.5, y: 0.5 }] })).toBe(false)
    const tooMany = Array.from({ length: SKETCH_MAX_POINTS + 1 }, () => ({ x: 0.5, y: 0.5 }))
    expect(sketchGameModule.validate(state, 'p1', { points: tooMany })).toBe(false)
    // Giocatore fuori turno respinto
    expect(sketchGameModule.validate(state, 'p2', { points: VALID_LINE })).toBe(false)

    // Turni di disegno per tutti e 4 -> passa a discuss -> vote
    for (const pid of ['p1', 'p2', 'p3', 'p4']) {
      state = sketchGameModule.answer(state, pid, { points: VALID_LINE }).state
    }
    expect(state.stepName).toBe('discuss')
    expect(state.strokes).toHaveLength(4)

    state = sketchGameModule.tick(state, { kind: 'deadline' }).state
    expect(state.stepName).toBe('vote')

    // Caso A: Infiltrato scoperto (p2, p3, p4 votano p1; p1 vota p2) -> frazione 1 ai votanti corretti
    let caught = state
    caught = sketchGameModule.answer(caught, 'p1', { accusePlayerId: 'p2' }).state
    caught = sketchGameModule.answer(caught, 'p2', { accusePlayerId: 'p1' }).state
    caught = sketchGameModule.answer(caught, 'p3', { accusePlayerId: 'p1' }).state
    const resCaught = sketchGameModule.answer(caught, 'p4', { accusePlayerId: 'p1' })
    expect(resCaught.action).toBe('resolve')
    expect(resCaught.state.outcome).toBe('infiltrator_caught')
    expect(sketchGameModule.score(resCaught.state).fractions).toEqual({ p2: 1, p3: 1, p4: 1 })

    // Caso B: Infiltrato salvo (pluralità su p2) -> frazione 1 all'infiltrato p1
    let escaped = state
    escaped = sketchGameModule.answer(escaped, 'p1', { accusePlayerId: 'p2' }).state
    escaped = sketchGameModule.answer(escaped, 'p3', { accusePlayerId: 'p2' }).state
    escaped = sketchGameModule.answer(escaped, 'p4', { accusePlayerId: 'p2' }).state
    const resEscaped = sketchGameModule.answer(escaped, 'p2', { accusePlayerId: 'p1' })
    expect(resEscaped.action).toBe('resolve')
    expect(resEscaped.state.outcome).toBe('infiltrator_escaped')
    expect(sketchGameModule.score(resEscaped.state).fractions).toEqual({ p1: 1 })
  })

  it('cancels without points when the infiltrator leaves, handles runoff tie-breaker, and scales to 6 and 15 players', () => {
    // 1. Infiltrato lascia -> annulla senza punti
    const st6 = sketchGameModule.create(makeCtx(['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], 0), DEMO_Q)
    const cancelled = sketchGameModule.tick(st6, { kind: 'left', playerId: 'p1' })
    expect(cancelled.action).toBe('resolve')
    expect(cancelled.state.cancelledInfiltratorLeft).toBe(true)
    expect(sketchGameModule.score(cancelled.state).fractions).toEqual({})

    // 2. Ballottaggio unico in parità (2 voti p1, 2 voti p2) -> runoff -> p1 scoperto
    let st4 = sketchGameModule.create(makeCtx(['p1', 'p2', 'p3', 'p4'], 0), DEMO_Q)
    for (const pid of ['p1', 'p2', 'p3', 'p4']) {
      st4 = sketchGameModule.answer(st4, pid, { points: VALID_LINE }).state
    }
    st4 = sketchGameModule.tick(st4, { kind: 'deadline' }).state // discuss -> vote
    st4 = sketchGameModule.answer(st4, 'p1', { accusePlayerId: 'p2' }).state
    st4 = sketchGameModule.answer(st4, 'p2', { accusePlayerId: 'p1' }).state
    st4 = sketchGameModule.answer(st4, 'p3', { accusePlayerId: 'p1' }).state
    const runoffStep = sketchGameModule.answer(st4, 'p4', { accusePlayerId: 'p2' })
    expect(runoffStep.action).toBe('nextStep')
    expect(runoffStep.state.stepName).toBe('runoff')
    expect(runoffStep.state.runoffCandidates).toEqual(['p1', 'p2'])

    // Nel ballottaggio p2, p3, p4 votano p1
    let r = runoffStep.state
    r = sketchGameModule.answer(r, 'p1', { accusePlayerId: 'p2' }).state
    r = sketchGameModule.answer(r, 'p2', { accusePlayerId: 'p1' }).state
    r = sketchGameModule.answer(r, 'p3', { accusePlayerId: 'p1' }).state
    const finalRes = sketchGameModule.answer(r, 'p4', { accusePlayerId: 'p1' })
    expect(finalRes.action).toBe('resolve')
    expect(finalRes.state.outcome).toBe('infiltrator_caught')
    expect(sketchGameModule.score(finalRes.state).fractions).toEqual({ p2: 1, p3: 1, p4: 1 })

    // 3. Scala pulitamente a 15 giocatori (incluso skip assente su deadline)
    const players15 = Array.from({ length: 15 }, (_, i) => `p${i + 1}`)
    let st15 = sketchGameModule.create(makeCtx(players15, 0.2), DEMO_Q)
    for (let i = 0; i < 15; i += 1) {
      if (i === 5) {
        st15 = sketchGameModule.tick(st15, { kind: 'deadline' }).state // salta giocatore assente
      } else {
        st15 = sketchGameModule.answer(st15, players15[i]!, { points: VALID_LINE }).state
      }
    }
    expect(st15.stepName).toBe('discuss')
    expect(st15.strokes).toHaveLength(14)
    expect(st15.skippedPlayerIds).toEqual(['p6'])
  })
})
