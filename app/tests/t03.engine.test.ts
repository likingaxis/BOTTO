import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'
import { createRealContentProviders } from '../server/content-loader.js'
import type { SongQuestionPrivate } from '../games/song/server.js'

const tempDirs: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-t03-'))
  tempDirs.push(dir)
  return dir
}

function makeFakeSongs(dir: string, count: number): SongQuestionPrivate[] {
  return Array.from({ length: count }, (_, i) => {
    const file = join(dir, `clip-${i + 1}.mp3`)
    writeFileSync(file, Buffer.from('FAKE-AUDIO-BYTES'))
    return {
      id: `song-t03-${i + 1}`,
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      clipId: `clip-t03-${i + 1}`,
      audioPath: file,
      title: `Brano Prova ${i + 1}`,
      artist: 'Test Artist',
      aliases: [`Prova ${i + 1}`],
    }
  })
}

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('T03 · Correzioni motore (A1, A4, A5, A6)', () => {
  it('A1: two consecutive song audio failures keep all 15 players active, start cups, and accept finale answers', () => {
    const dir = makeTempDir()
    const db = new BottoDatabase(':memory:')
    const real = createRealContentProviders()
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: { ...real, song: () => makeFakeSongs(dir, 4) },
      timings: { drawMs: 5000, introMs: 5000, revealMs: 5000, standingsMs: 5000 },
    })

    const start = engine.handleSessionRequest({
      commandId: 'a1-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['song', 'cups'],
      intermezzo: 'off',
      enableFinale: true,
      questionCount: 2,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''
    const ids = Array.from({ length: 15 }, (_, i) => {
      const r = engine.joinPlayer({ name: `Player${i + 1}`, avatarId: 'smile' })
      if (!r.ok) throw new Error('join failed')
      return r.playerId
    })

    let seq = 0
    const skip = () =>
      engine.handleAdminControl({
        kind: 'admin',
        sessionId: sid,
        commandId: `sk-${++seq}`,
        expectedRevision: 1,
        action: 'skip',
      })

    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    skip() // draw -> intro
    skip() // intro -> open(prepare) song 1

    // Primo errore audio
    const s1 = engine.getTvSnapshot()!
    expect(s1.game).toBe('song')
    expect(engine.handleTvAudioSignal(sid, s1.roundId!, 'failed')).toBe(true)
    expect(engine.getTvSnapshot()!.players.filter((p) => p.spectator)).toHaveLength(0)

    skip() // reveal -> open(prepare) song 2
    const s2 = engine.getTvSnapshot()!
    expect(s2.game).toBe('song')
    expect(engine.handleTvAudioSignal(sid, s2.roundId!, 'failed')).toBe(true)

    // A1: dopo 2 errori audio consecutivi, ZERO spettatori!
    expect(engine.getTvSnapshot()!.players.filter((p) => p.spectator)).toHaveLength(0)

    skip() // reveal -> standings
    skip() // standings -> draw(cups)
    expect(engine.getTvSnapshot()!.game).toBe('cups')

    // Salta fino al finale e verifica che la prima stima venga accettata (non forbidden!)
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'fin-req', expectedRevision: 1, action: 'finishAtBreak' })
    for (let guard = 0; guard < 20; guard += 1) {
      const cur = engine.getTvSnapshot()!
      if (cur.phase === 'open' && cur.game === 'price') break
      skip()
    }
    const finaleOpen = engine.getTvSnapshot()!
    expect(finaleOpen.phase).toBe('open')
    expect(finaleOpen.game).toBe('price')
    const receipt = engine.handleAnswer(ids[0]!, {
      kind: 'answer',
      game: 'price',
      sessionId: sid,
      roundId: finaleOpen.roundId!,
      stepId: finaleOpen.stepId!,
      commandId: 'finale-ans-1',
      payload: { cents: 5000 },
    })
    expect(receipt.ok).toBe(true)

    engine.dispose()
    db.close()
  })

  it('A1 (ipotesi Codex): two fast song wins with karaoke pass keep all 15 players active (0 spectators)', () => {
    const dir = makeTempDir()
    const db = new BottoDatabase(':memory:')
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: { song: () => makeFakeSongs(dir, 3) },
      timings: { drawMs: 5000, introMs: 5000, revealMs: 5000, standingsMs: 5000 },
    })

    const start = engine.handleSessionRequest({
      commandId: 'a1-fast',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['song'],
      intermezzo: 'off',
      questionCount: 2,
    })
    const sid = start.ok ? start.sessionId : ''
    const ids = Array.from({ length: 15 }, (_, i) => {
      const r = engine.joinPlayer({ name: `Fast${i + 1}`, avatarId: 'smile' })
      if (!r.ok) throw new Error('join failed')
      return r.playerId
    })

    let seq = 0
    const skip = () =>
      engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: `fsk-${++seq}`, expectedRevision: 1, action: 'skip' })

    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'fgo', expectedRevision: 1, action: 'startRound' })
    skip() // draw -> intro
    skip() // intro -> prepare Q1

    for (let q = 1; q <= 2; q += 1) {
      const prep = engine.getTvSnapshot()!
      engine.handleTvAudioSignal(sid, prep.roundId!, 'started')
      const listen = engine.getTvSnapshot()!
      expect(
        engine.handleAnswer(ids[0]!, {
          kind: 'answer',
          game: 'song',
          sessionId: sid,
          roundId: listen.roundId!,
          stepId: listen.stepId!,
          commandId: `win-${q}`,
          payload: { title: `Brano Prova ${q}` },
        }).ok,
      ).toBe(true)
      const invite = engine.getTvSnapshot()!
      expect(
        engine.handleAnswer(ids[0]!, {
          kind: 'answer',
          game: 'song',
          sessionId: sid,
          roundId: invite.roundId!,
          stepId: invite.stepId!,
          commandId: `pass-${q}`,
          payload: { sing: false },
        }).ok,
      ).toBe(true)
      expect(engine.getTvSnapshot()!.players.filter((p) => p.spectator)).toHaveLength(0)
      skip() // reveal -> next Q / standings
    }

    expect(engine.getTvSnapshot()!.players.filter((p) => p.spectator)).toHaveLength(0)
    engine.dispose()
    db.close()
  })

  it('A4 + A5: hour-mode 3-block party advances queues without repeats, enters break, supports extend15, uses real first-intro durations, and keeps clean player prompts', () => {
    const db = new BottoDatabase(':memory:')
    const real = createRealContentProviders()
    let fakeNow = 100_000
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      now: () => fakeNow,
      contentProviders: real,
      // Nessun override di introMs: verifica durate reali A5 (prima apparizione vs richiamo)
    })

    const start = engine.handleSessionRequest({
      commandId: 'hour-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['takes', 'higher', 'price'],
      partyLength: 'hour',
      intermezzo: 'bandSlot',
      enableFinale: true,
      questionCount: 2,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''
    const pIds = Array.from({ length: 5 }, (_, i) => {
      const j = engine.joinPlayer({ name: `Hour${i + 1}`, avatarId: 'smile' })
      if (!j.ok) throw new Error('join failed')
      return j.playerId
    })

    let seq = 0
    const skip = () =>
      engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: `hsk-${++seq}`, expectedRevision: 1, action: 'skip' })

    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'hgo', expectedRevision: 1, action: 'startRound' })
    expect(engine.getAdminSnapshot()!.blockInfo?.totalBlocks).toBe(3)

    // draw -> intro di takes (prima apparizione -> 12s, NON troncato a 5s!)
    skip()
    const firstTakesIntro = engine.getTvSnapshot()!
    expect(firstTakesIntro.phase).toBe('intro')
    expect(firstTakesIntro.game).toBe('takes')
    expect(firstTakesIntro.introVariant).toBe('first')
    expect(firstTakesIntro.remainingMs).toBe(12_000)

    const seenTakesStatements = new Set<string>()
    let sawBreak = false
    let intermezzoCount = 0
    let secondTakesIntroMs: number | null = null
    let extendedOnce = false

    for (let guard = 0; guard < 180; guard += 1) {
      const snap = engine.getTvSnapshot()!
      if (snap.phase === 'end') break
      if (snap.phase === 'intro' && snap.game === 'takes' && guard > 5 && secondTakesIntroMs === null) {
        secondTakesIntroMs = snap.remainingMs
        expect(snap.introVariant).toBe('recall')
      }
      if (snap.phase === 'open' && snap.game === 'takes') {
        const stmt = (snap.board as { statement?: string }).statement
        if (stmt) seenTakesStatements.add(stmt)
      }
      if (snap.phase === 'open' && snap.game === 'cards') {
        intermezzoCount += 1
      }
      if (snap.phase === 'break') {
        sawBreak = true
        expect(engine.getPlayerSnapshot(pIds[0]!)!.prompt).toMatchObject({
          kind: 'wait',
          message: expect.stringContaining('Pausa'),
        })
        if (!extendedOnce) {
          extendedOnce = true
          const ext = engine.handleAdminControl({
            kind: 'admin',
            sessionId: sid,
            commandId: 'ext-15',
            expectedRevision: snap.revision,
            action: 'extend15',
          })
          expect(ext.ok).toBe(true)
          expect(engine.getAdminSnapshot()!.blockInfo?.totalBlocks).toBe(4)
        }
      }
      if (snap.phase === 'finale') {
        // A5: nel finale il telefono NON dice "Partita conclusa"!
        expect(engine.getPlayerSnapshot(pIds[0]!)!.prompt).toMatchObject({
          kind: 'wait',
          message: expect.stringContaining('Gran Finale'),
        })
      }
      if (snap.phase === 'awards') {
        expect(engine.getPlayerSnapshot(pIds[0]!)!.prompt).toMatchObject({
          kind: 'wait',
          message: expect.stringContaining('Pagelle'),
        })
      }
      skip()
    }

    expect(sawBreak).toBe(true)
    expect(secondTakesIntroMs).toBe(3_500)
    expect(intermezzoCount).toBeLessThanOrEqual(1) // intermezzo al massimo una volta anche con extend15!
    expect(seenTakesStatements.size).toBeGreaterThanOrEqual(4) // domande non ripetute fra blocchi!

    engine.dispose()
    db.close()
  })

  it('A6: shows full manche delta in standings, deduplicates live admin commands by commandId, reports effective clamped delta, and skips disconnected players for single-actor roles', () => {
    const db = new BottoDatabase(':memory:')
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: createRealContentProviders(),
      timings: { drawMs: 5000, introMs: 5000, openMs: 5000, revealMs: 5000, standingsMs: 5000 },
    })

    const start = engine.handleSessionRequest({
      commandId: 'a6-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['price', 'hues'],
      intermezzo: 'off',
      questionCount: 4,
    })
    const sid = start.ok ? start.sessionId : ''
    const p1 = engine.joinPlayer({ name: 'Alice', avatarId: 'smile' })
    const p2 = engine.joinPlayer({ name: 'Bruno', avatarId: 'wink' })
    const p3 = engine.joinPlayer({ name: 'Chiara', avatarId: 'joy' })
    if (!p1.ok || !p2.ok || !p3.ok) throw new Error('join failed')

    let seq = 0
    const skip = () =>
      engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: `a6sk-${++seq}`, expectedRevision: 1, action: 'skip' })

    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'a6-go', expectedRevision: 1, action: 'startRound' })
    skip() // draw -> intro
    skip() // intro -> open Q1

    // 4 domande perfette di Prezzo (esatto su 3 demo -> 3 domande esatte = 100 pt totali)
    for (let q = 0; q < 4; q += 1) {
      const snap = engine.getTvSnapshot()!
      if (snap.phase === 'standings') break
      const target = (
        engine as unknown as { activeSession: { state: { activeModule: { data: { question: { priceCents: number } } } } } }
      ).activeSession.state.activeModule.data.question.priceCents
      for (const pid of [p1.playerId, p2.playerId, p3.playerId]) {
        engine.handleAnswer(pid, {
          kind: 'answer',
          game: 'price',
          sessionId: sid,
          roundId: snap.roundId!,
          stepId: snap.stepId!,
          commandId: `a6-ans-${q}-${pid}`,
          payload: { cents: pid === p1.playerId ? target : target * 3 },
        })
      }
      skip() // reveal -> next Q or standings
    }

    const stSnap = engine.getTvSnapshot()!
    expect(stSnap.phase).toBe('standings')
    const alice = stSnap.players.find((p) => p.playerId === p1.playerId)!
    // A6: in standings mostra il delta dell'intera manche (+100), non solo l'ultimo quesito!
    expect(alice.points).toBe(100)
    expect(alice.lastDelta).toBe(100)

    // A6: idempotenza adjustPlayerPoints con commandId
    const c1 = engine.adjustPlayerPoints(p1.playerId, 5, 'adj-same')
    const c2 = engine.adjustPlayerPoints(p1.playerId, 5, 'adj-same')
    const c3 = engine.adjustPlayerPoints(p1.playerId, 5, 'adj-distinct')
    expect(c1.ok && c2.ok && c3.ok).toBe(true)
    if (c1.ok && c2.ok && c3.ok) {
      expect(c1.points).toBe(105)
      expect(c2.points).toBe(105) // stesso commandId -> una sola modifica!
      expect(c3.points).toBe(110) // secondo commandId -> seconda modifica!
    }

    // A6: delta effettivo quando si scende a 0 (da 2 a 0 con -5 -> appliedDelta = -2)
    engine.adjustPlayerPoints(p2.playerId, 2, 'give-2')
    const clamped = engine.adjustPlayerPoints(p2.playerId, -5, 'take-5')
    expect(clamped.ok).toBe(true)
    if (clamped.ok) {
      expect(clamped.points).toBe(0)
      expect(clamped.appliedDelta).toBe(-2)
    }

    // A6: giocatore disconnesso NON riceve il ruolo suggeritore di hues se ci sono connessi
    engine.markPlayerDisconnected(sid, p1.playerId)
    skip() // standings -> draw(hues)
    skip() // draw -> intro(hues)
    const huesSnap = engine.getTvSnapshot()!
    expect(huesSnap.game).toBe('hues')
    expect((huesSnap.board as { clueGiverId: string }).clueGiverId).not.toBe(p1.playerId)

    engine.dispose()
    db.close()
  })
})
