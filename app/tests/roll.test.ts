import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { Context } from '../shared/contracts.js'
import { loadDemoRollQuestions, loadRollPack } from '../games/roll/content.js'
import { ROLL_MIN_PLAYERS, ROLL_PAGE_SIZE } from '../games/roll/public.js'
import { rollGameModule, type RollQuestionPrivate } from '../games/roll/server.js'
import { RollMediaStore, stripJpegMetadata } from '../server/roll-media.js'

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

const DEMO_Q: RollQuestionPrivate = {
  id: 'roll-test-01',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  prompt: 'Tema dimostrativo per test Sfida Rullino',
  category: 'Demo',
}

function makeCtx(active: string[]): Context {
  return {
    sessionId: 'sess-roll',
    roundId: 'r-1',
    active,
    mode: { kind: 'party' },
    priorScores: {},
    draws: [0.37, 0.81, 0.19, 0.63],
  }
}

describe('T08-B · Sfida Rullino (modulo puro roll + RollMediaStore)', () => {
  it('loads 38 playable prompts and 2 demo prompts, enforces min 3 players, and validates RollMediaStore (EXIF strip + cleanup)', () => {
    expect(loadRollPack().length).toBe(38)
    expect(loadDemoRollQuestions().length).toBe(2)
    expect(ROLL_MIN_PLAYERS).toBe(3)
    expect(() => rollGameModule.create(makeCtx(['p1', 'p2']), DEMO_Q)).toThrow()

    const dir = mkdtempSync(join(tmpdir(), 'botto-roll-media-'))
    tempDirs.push(dir)
    const store = new RollMediaStore(dir)

    // JPEG sintetico con segmento EXIF APP1 (0xFFE1) da rimuovere
    const fakeExif = Buffer.from([
      0xff, 0xd8, // SOI
      0xff, 0xe1, 0x00, 0x0a, 0x45, 0x78, 0x69, 0x66, 0x47, 0x50, 0x53, 0x00, // APP1 "ExifGPS\0"
      0xff, 0xda, 0x00, 0x02, 0x11, 0x22, // SOS + data
      0xff, 0xd9, // EOI
    ])
    const stripped = stripJpegMetadata(fakeExif)
    expect(stripped.includes(Buffer.from('ExifGPS'))).toBe(false)
    expect(stripped[0]).toBe(0xff)
    expect(stripped[1]).toBe(0xd8)

    const saved = store.saveDataUrl('sess-1', `data:image/jpeg;base64,${fakeExif.toString('base64')}`)
    expect(saved.ok).toBe(true)
    if (saved.ok) {
      expect(store.hasUrl(saved.url)).toBe(true)
      const p = store.resolvePath('sess-1', saved.photoId)!
      expect(existsSync(p)).toBe(true)
      expect(readFileSync(p).includes(Buffer.from('ExifGPS'))).toBe(false)
    }

    // Rifiuta payload non immagine
    const bad = store.saveDataUrl('sess-1', `data:image/png;base64,${Buffer.from('NOT-A-PNG').toString('base64')}`)
    expect(bad.ok).toBe(false)

    // Cleanup sessione elimina i file temporanei
    store.cleanupSession('sess-1')
    if (saved.ok) {
      expect(store.hasUrl(saved.url)).toBe(false)
    }
  })

  it('cancels without penalty when fewer than 2 photos are submitted', () => {
    let state = rollGameModule.create(makeCtx(['p1', 'p2', 'p3']), DEMO_Q)
    state = rollGameModule.answer(state, 'p1', { photoUrl: '/media/roll/sess-roll/a.jpg' }).state
    state = rollGameModule.answer(state, 'p2', { pass: true }).state
    const step = rollGameModule.answer(state, 'p3', { pass: true })

    expect(step.action).toBe('resolve')
    expect(step.state.cancelledInsufficientPhotos).toBe(true)
    const outcome = rollGameModule.score(step.state)
    expect(outcome.fractions).toEqual({})
  })

  it('blocks self-vote server-side, hides authors before reveal, scores votes/maxVotes, and paginates 15 photos into 3 pages of 5', () => {
    const players = Array.from({ length: 15 }, (_, i) => `p${String(i + 1).padStart(2, '0')}`)
    let state = rollGameModule.create(makeCtx(players), DEMO_Q)

    for (let i = 0; i < players.length; i += 1) {
      const pid = players[i]!
      const step = rollGameModule.answer(state, pid, {
        photoUrl: `/media/roll/sess-roll/rl_${i + 1}.jpg`,
      })
      state = step.state
      if (i < players.length - 1) expect(step.action).toBe('stay')
      else expect(step.action).toBe('nextStep')
    }

    expect(state.stepName).toBe('vote')
    const voteBoard = rollGameModule.board(state, 'open')
    expect(voteBoard.gallery).toHaveLength(15)
    expect(voteBoard.pages).toHaveLength(3)
    expect(voteBoard.pages.every((pg) => pg.length === ROLL_PAGE_SIZE)).toBe(true)
    expect(voteBoard.reveal).toBeNull()
    // ZERO leak autori nella galleria pubblica prima del reveal!
    expect(JSON.stringify(voteBoard.gallery)).not.toContain('p01')
    expect(JSON.stringify(voteBoard.gallery)).not.toContain('authorPlayerId')

    // Trova la foto di p01 e verifica che l'autovoto sia bloccato lato server
    const p01Photo = state.gallery.find((g) => g.authorPlayerId === 'p01')!
    const p02Photo = state.gallery.find((g) => g.authorPlayerId === 'p02')!
    expect(rollGameModule.validate(state, 'p01', { votePhotoNumber: p01Photo.photoNumber })).toBe(false)
    const p01Prompt = rollGameModule.prompt(state, 'p01')
    expect(p01Prompt.kind).toBe('rollVote')
    if (p01Prompt.kind === 'rollVote') {
      expect(p01Prompt.choices.some((c) => c.photoNumber === p01Photo.photoNumber)).toBe(false)
      expect(p01Prompt.choices).toHaveLength(14)
    }

    // 2 voti a p01Photo, 1 voto a p02Photo, gli altri non votano -> deadline
    state = rollGameModule.answer(state, 'p02', { votePhotoNumber: p01Photo.photoNumber }).state
    state = rollGameModule.answer(state, 'p03', { votePhotoNumber: p01Photo.photoNumber }).state
    state = rollGameModule.answer(state, 'p01', { votePhotoNumber: p02Photo.photoNumber }).state
    const resolved = rollGameModule.tick(state, { kind: 'deadline' })
    expect(resolved.action).toBe('resolve')

    const outcome = rollGameModule.score(resolved.state)
    expect(outcome.fractions['p01']).toBe(1)
    expect(outcome.fractions['p02']).toBe(0.5)
    expect(Object.keys(outcome.fractions)).toHaveLength(2)

    const revealBoard = rollGameModule.board(resolved.state, 'reveal')
    expect(revealBoard.reveal?.winnerPlayerIds).toEqual(['p01'])
    expect(revealBoard.reveal?.maxVotes).toBe(2)
  })

  it('handles 0 votes (no winners, 0 points), ties for 1st place (all tied winners fraction=1), and stable pagination for 2, 5, 6, and 15 photos', () => {
    // 1. Galleria 2, 5, 6 foto -> numero pagine esatto (1, 1, 2) e numeri stabili da 1
    for (const [photoCount, expectedPages] of [
      [2, 1],
      [5, 1],
      [6, 2],
    ] as const) {
      const players = Array.from({ length: Math.max(3, photoCount) }, (_, i) => `u${i + 1}`)
      let st = rollGameModule.create(makeCtx(players), DEMO_Q)
      for (let i = 0; i < players.length; i += 1) {
        st = rollGameModule.answer(
          st,
          players[i]!,
          i < photoCount ? { photoUrl: `/media/roll/sess/p${i + 1}.jpg` } : { pass: true },
        ).state
      }
      expect(st.stepName).toBe('vote')
      const b = rollGameModule.board(st, 'open')
      expect(b.gallery).toHaveLength(photoCount)
      expect(b.pages).toHaveLength(expectedPages)
      expect(b.pages[0]?.[0]?.photoNumber).toBe(1)
    }

    // 2. Zero voti (sala silenziosa) -> winnerPlayerIds=[], fractions={}
    let silent = rollGameModule.create(makeCtx(['a', 'b', 'c']), DEMO_Q)
    silent = rollGameModule.answer(silent, 'a', { photoUrl: '/media/roll/s/a.jpg' }).state
    silent = rollGameModule.answer(silent, 'b', { photoUrl: '/media/roll/s/b.jpg' }).state
    silent = rollGameModule.answer(silent, 'c', { pass: true }).state
    const silentRes = rollGameModule.tick(silent, { kind: 'deadline' })
    expect(silentRes.action).toBe('resolve')
    expect(rollGameModule.score(silentRes.state).fractions).toEqual({})
    expect(rollGameModule.board(silentRes.state, 'reveal').reveal?.winnerPlayerIds).toEqual([])

    // 3. Parità al 1° posto -> TUTTI i primi in winnerPlayerIds con frazione 1
    let tie = rollGameModule.create(makeCtx(['a', 'b', 'c']), DEMO_Q)
    tie = rollGameModule.answer(tie, 'a', { photoUrl: '/media/roll/s/a.jpg' }).state
    tie = rollGameModule.answer(tie, 'b', { photoUrl: '/media/roll/s/b.jpg' }).state
    tie = rollGameModule.answer(tie, 'c', { pass: true }).state
    const photoA = tie.gallery.find((g) => g.authorPlayerId === 'a')!
    const photoB = tie.gallery.find((g) => g.authorPlayerId === 'b')!
    tie = rollGameModule.answer(tie, 'a', { votePhotoNumber: photoB.photoNumber }).state
    tie = rollGameModule.answer(tie, 'b', { votePhotoNumber: photoA.photoNumber }).state
    const tieRes = rollGameModule.tick(tie, { kind: 'deadline' })
    expect(rollGameModule.score(tieRes.state).fractions).toEqual({ a: 1, b: 1 })
    expect(rollGameModule.board(tieRes.state, 'reveal').reveal?.winnerPlayerIds.sort()).toEqual(['a', 'b'])
  })
})
