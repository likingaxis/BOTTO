import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { Context } from '../shared/contracts.js'
import { loadDemoFramesQuestions, loadFramesPack } from '../games/frames/content.js'
import {
  computeFramesFraction,
  FRAMES_STEP_DURATION_MS,
  matchesFrameTitle,
  normalizeFrameTitle,
} from '../games/frames/public.js'
import { framesGameModule, type FramesQuestionPrivate } from '../games/frames/server.js'

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

const DEMO_Q: FramesQuestionPrivate = {
  id: 'fr-test-01',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  title: 'Il faro di carta',
  year: 2025,
  category: 'Demo',
  aliases: ['Il faro di carta', 'Faro di carta', 'Paper Lighthouse'],
  assetIds: ['fr-test-01-1', 'fr-test-01-2', 'fr-test-01-3'],
  assetPaths: ['/tmp/a.svg', '/tmp/b.svg', '/tmp/c.svg'],
  sourceUrl: 'local://demo',
  license: 'BOTTO SVG',
}

function makeCtx(active: string[]): Context {
  return {
    sessionId: 'sess-frames',
    roundId: 'r-1',
    active,
    mode: { kind: 'party' },
    priorScores: {},
    draws: [0.5],
  }
}

describe('T08-E · Fotogrammi (modulo puro frames)', () => {
  it('normalizes accents/punctuation/case while strictly distinguishing sequels and numbers', () => {
    expect(normalizeFrameTitle("  L'Età dell'Innocenza! ")).toBe('l eta dell innocenza')
    expect(normalizeFrameTitle('Rocky II')).toBe('rocky 2')
    expect(matchesFrameTitle('Toy Story', 'Toy Story', [])).toBe(true)
    expect(matchesFrameTitle('Toy Story 2', 'Toy Story', [])).toBe(false)
    expect(matchesFrameTitle('Toy Story', 'Toy Story 2', [])).toBe(false)
    expect(matchesFrameTitle('Il Faro Di Carta!', DEMO_Q.title, DEMO_Q.aliases)).toBe(true)
    expect(matchesFrameTitle('paper lighthouse', DEMO_Q.title, DEMO_Q.aliases)).toBe(true)
  })

  it('loads 4 verified works + 1 demo from app/content/frames/ and discards any triplet missing even 1 file', () => {
    const pack = loadFramesPack()
    const demos = loadDemoFramesQuestions()
    expect(pack.length).toBe(4)
    expect(pack.every((q) => q.assetPaths.length === 3 && !q.isDemo)).toBe(true)
    expect(demos.length).toBe(1)
    expect(FRAMES_STEP_DURATION_MS).toBe(7_000)

    const tmpRoot = mkdtempSync(join(tmpdir(), 'botto-frames-pack-'))
    tempDirs.push(tmpRoot)
    mkdirSync(join(tmpRoot, 'frames', 'media'), { recursive: true })
    writeFileSync(join(tmpRoot, 'frames', 'media', 'ok-a.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    writeFileSync(join(tmpRoot, 'frames', 'media', 'ok-b.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    writeFileSync(join(tmpRoot, 'frames', 'media', 'ok-c.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    writeFileSync(join(tmpRoot, 'frames', 'media', 'bad-a.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    writeFileSync(join(tmpRoot, 'frames', 'media', 'bad-b.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    // bad-c.jpg mancante!

    writeFileSync(
      join(tmpRoot, 'frames', 'pack.json'),
      JSON.stringify({
        items: [
          { id: 'fr-ok', title: 'Opera Completa', frames: ['frames-media/ok-a.jpg', 'frames-media/ok-b.jpg', 'frames-media/ok-c.jpg'] },
          { id: 'fr-bad', title: 'Opera Monca', frames: ['frames-media/bad-a.jpg', 'frames-media/bad-b.jpg', 'frames-media/bad-c.jpg'] },
        ],
      }),
      'utf8',
    )
    const loaded = loadFramesPack(tmpRoot)
    expect(loaded.map((x) => x.id)).toEqual(['fr-ok'])
  })

  it('awards 1 / 2/3 / 1/3 across steps 1/2/3, rejects cross-phase submissions, hides guesses & title before reveal, and skips remaining frames when everyone solves', () => {
    expect(computeFramesFraction('frame1')).toBe(1)
    expect(computeFramesFraction('frame2')).toBeCloseTo(2 / 3, 4)
    expect(computeFramesFraction('frame3')).toBeCloseTo(1 / 3, 4)
    expect(computeFramesFraction(null)).toBe(0)

    let state = framesGameModule.create(makeCtx(['p1', 'p2', 'p3', 'p4']), DEMO_Q)

    // ZERO leak prima del reveal: solo 1 asset visibile, nessun titolo
    const b1 = framesGameModule.board(state, 'open')
    expect(b1.visibleAssetUrls).toEqual(['/media/frames/fr-test-01-1'])
    expect(b1.reveal).toBeNull()
    expect(JSON.stringify(b1)).not.toContain('Il faro di carta')

    // Passo 1: p1 indovina subito (1), p2 sbaglia, p3 aspetta, p4 sbaglia
    state = framesGameModule.answer(state, 'p1', { title: 'Il faro di carta', step: 'frame1' }).state
    expect(framesGameModule.prompt(state, 'p1')).toMatchObject({ kind: 'wait', solved: true })
    state = framesGameModule.answer(state, 'p2', { title: 'Titolo sbagliato segreto', step: 'frame1' }).state
    // Non pubblica i titoli scritti dagli altri!
    expect(JSON.stringify(framesGameModule.board(state, 'open'))).not.toContain('Titolo sbagliato segreto')
    // p2 non può fare un secondo tentativo sullo stesso fotogramma
    expect(framesGameModule.validate(state, 'p2', { title: 'Il faro di carta', step: 'frame1' })).toBe(false)

    // Deadline passo 1 -> passa a frame2 (2 immagini visibili)
    const s2 = framesGameModule.tick(state, { kind: 'deadline' })
    expect(s2.action).toBe('nextStep')
    state = s2.state
    expect(state.stepName).toBe('frame2')
    expect(framesGameModule.board(state, 'open').visibleAssetUrls).toHaveLength(2)

    // Invio a cavallo di fase (step:'frame1' mentre siamo in frame2) respinto!
    expect(framesGameModule.validate(state, 'p2', { title: 'Il faro di carta', step: 'frame1' })).toBe(false)

    // Passo 2: p2 indovina con alias inglese (2/3)
    state = framesGameModule.answer(state, 'p2', { title: 'Paper Lighthouse', step: 'frame2' }).state
    state = framesGameModule.tick(state, { kind: 'deadline' }).state // -> frame3
    expect(state.stepName).toBe('frame3')

    // Passo 3: p3 indovina (1/3), p4 sbaglia -> resolve!
    state = framesGameModule.answer(state, 'p3', { title: 'faro di carta', step: 'frame3' }).state
    const res = framesGameModule.answer(state, 'p4', { title: 'Boh', step: 'frame3' })
    expect(res.action).toBe('resolve')

    const outcome = framesGameModule.score(res.state)
    expect(outcome.fractions).toEqual({
      p1: 1,
      p2: Number((2 / 3).toFixed(4)),
      p3: Number((1 / 3).toFixed(4)),
    })

    // Verifica salto immediato dei frame residui se TUTTI indovinano al passo 1!
    let fast = framesGameModule.create(makeCtx(['a', 'b']), DEMO_Q)
    fast = framesGameModule.answer(fast, 'a', { title: 'Il faro di carta' }).state
    const fastRes = framesGameModule.answer(fast, 'b', { title: 'Faro di carta' })
    expect(fastRes.action).toBe('resolve')
    expect(fastRes.state.stepName).toBe('frame1')
    expect(framesGameModule.score(fastRes.state).fractions).toEqual({ a: 1, b: 1 })
  })
})
