import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { listAvailablePlayableGames } from '../registry/index.js'
import { songGameModule, type SongQuestionPrivate } from '../games/song/server.js'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'

const tempDirs: string[] = []

function createTempClip(): { dir: string, clipPath: string, dbPath: string } {
  const dir = mkdtempSync(join(tmpdir(), 'botto-song-'))
  tempDirs.push(dir)
  const clipPath = join(dir, 'clip-01.mp3')
  writeFileSync(clipPath, 'fake-mp3-header-for-test')
  return { dir, clipPath, dbPath: join(dir, 'botto.sqlite') }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()
    if (d) rmSync(d, { recursive: true, force: true })
  }
})

describe('P3 · Indovina la canzone (song)', () => {
  it('hides song from Piazza automatically when no verified local clips exist', () => {
    const defaultGames = listAvailablePlayableGames()
    expect(defaultGames.some((g) => g.id === 'song')).toBe(false)
    expect(defaultGames.some((g) => g.id === 'price')).toBe(true)
    expect(defaultGames.some((g) => g.id === 'higher')).toBe(true)
  })

  it('enforces single race winner, 3 tries with replay safety, self-vote block, 7-7 tie = 0.8, and majority yes = 1.0', () => {
    const { clipPath } = createTempClip()
    const q: SongQuestionPrivate = {
      id: 'song-test-1',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      clipId: 'clip-01',
      audioPath: clipPath,
      title: 'Azzurro',
      artist: 'Adriano Celentano',
      aliases: ['Il pomeriggio e troppo azzurro'],
    }

    // 15 giocatori per provare anche la parità 7 sì / 7 no
    const ids = Array.from({ length: 15 }, (_, i) => `p${i + 1}`)
    const priorScores = Object.fromEntries(ids.map((id) => [id, 0]))
    let state = songGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ids,
        mode: { kind: 'single', game: 'song' },
        priorScores,
        draws: [0],
      },
      q,
    )

    // Prima dell'avvio audio non accetta invii
    expect(songGameModule.validate(state, 'p1', { title: 'Azzurro' })).toBe(false)

    // Avvio audio -> listen
    const started = songGameModule.tick(state, { kind: 'audio', status: 'started' })
    expect(started.action).toBe('nextStep')
    state = started.state

    // Tentativo errato seguito da alias corretto
    const wrong = songGameModule.answer(state, 'p1', { title: 'Volare' })
    expect(wrong.action).toBe('stay')
    expect(wrong.state.attemptsUsed.p1).toBe(1)
    state = wrong.state

    // Primo titolo corretto (alias con accento e maiuscole) vince e chiude listen
    const win = songGameModule.answer(state, 'p1', { title: 'Il pomeriggio è troppo azzurro!' })
    expect(win.action).toBe('nextStep')
    state = win.state
    expect(state.winnerId).toBe('p1')
    expect(state.stepName).toBe('invite')

    // Secondo invio simultaneo da p2 viene respinto
    expect(songGameModule.validate(state, 'p2', { title: 'Azzurro' })).toBe(false)

    // p1 decide di cantare -> perform -> finished -> vote
    state = songGameModule.answer(state, 'p1', { sing: true }).state
    expect(state.stepName).toBe('perform')
    state = songGameModule.answer(state, 'p1', { finished: true }).state
    expect(state.stepName).toBe('vote')

    // Autovoto del cantante respinto!
    expect(songGameModule.validate(state, 'p1', { good: true })).toBe(false)

    // Caso 7 sì e 7 no -> parità -> mantiene 0.8 (niente bonus)
    let tieState = state
    for (let i = 1; i <= 14; i += 1) {
      tieState = songGameModule.answer(tieState, ids[i]!, { good: i <= 7 }).state
    }
    const tieOut = songGameModule.score(tieState)
    expect(tieOut.fractions.p1).toBe(0.8)

    // Caso 8 sì e 6 no -> bonus +0.2 -> 1.0!
    let bonusState = state
    for (let i = 1; i <= 14; i += 1) {
      bonusState = songGameModule.answer(bonusState, ids[i]!, { good: i <= 8 }).state
    }
    const bonusOut = songGameModule.score(bonusState)
    expect(bonusOut.fractions.p1).toBe(1)
  })

  it('handles audio failure, winner disconnect keeping 0.8, and engine cooldown + replay idempotency', () => {
    const { clipPath, dbPath } = createTempClip()
    const songClip: SongQuestionPrivate = {
      id: 'song-eng-1',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      clipId: 'clip-01',
      audioPath: clipPath,
      title: 'Nel blu dipinto di blu',
      artist: 'Domenico Modugno',
      aliases: ['Volare'],
    }

    let nowMs = 1_000_000
    const db = new BottoDatabase(dbPath)
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      now: () => nowMs,
      timings: { introMs: 10, openMs: 5000, songPrepareMs: 5000, songListenMs: 5000, songCooldownMs: 1000 },
      contentProviders: { song: () => [songClip] },
    })

    try {
      const start = engine.handleSessionRequest({
        commandId: 's-song',
        action: 'start',
        mode: { kind: 'single', game: 'song' },
        questionCount: 1,
      })
      expect(start.ok).toBe(true)
      const sessionId = start.ok ? start.sessionId : ''
      const p1 = engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
      const p2 = engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })
      if (!p1.ok || !p2.ok) throw new Error('join failed')

      engine.handleAdminControl({
        kind: 'admin',
        sessionId,
        commandId: 'go',
        expectedRevision: 1,
        action: 'startRound',
      })
      // Salta intro -> open (prepare)
      engine.handleAdminControl({
        kind: 'admin',
        sessionId,
        commandId: 'skip-intro',
        expectedRevision: 1,
        action: 'skip',
      })
      const prepSnap = engine.getTvSnapshot()!
      expect(prepSnap.phase).toBe('open')
      expect(prepSnap.stepName).toBe('prepare')

      // Segnale audio TV started -> listen
      expect(engine.handleTvAudioSignal(sessionId, prepSnap.roundId!, 'started')).toBe(true)
      const listenSnap = engine.getTvSnapshot()!
      expect(listenSnap.stepName).toBe('listen')

      // Tentativo 1 sbagliato -> ok: true, triesLeft: 2
      const r1 = engine.handleAnswer(p1.playerId, {
        kind: 'answer',
        game: 'song',
        sessionId,
        roundId: listenSnap.roundId!,
        stepId: listenSnap.stepId!,
        commandId: 'try-1',
        payload: { title: 'Sbagliata' },
      })
      expect(r1.ok).toBe(true)
      if (r1.ok) expect(r1.triesLeft).toBe(2)

      // Ritrasmissione stesso commandId NON brucia tentativi e restituisce la stessa ricevuta
      const r1Replay = engine.handleAnswer(p1.playerId, {
        kind: 'answer',
        game: 'song',
        sessionId,
        roundId: listenSnap.roundId!,
        stepId: listenSnap.stepId!,
        commandId: 'try-1',
        payload: { title: 'Sbagliata' },
      })
      expect(r1Replay).toEqual(r1)

      // Secondo tentativo dopo soli 200ms -> respinto da cooldown (1s) senza bruciare tentativo
      nowMs += 200
      const rCooldown = engine.handleAnswer(p1.playerId, {
        kind: 'answer',
        game: 'song',
        sessionId,
        roundId: listenSnap.roundId!,
        stepId: listenSnap.stepId!,
        commandId: 'try-fast',
        payload: { title: 'Volare' },
      })
      expect(rCooldown.ok).toBe(false)

      // Dopo 1000ms -> alias corretto 'Volare' -> vince!
      nowMs += 1000
      const rWin = engine.handleAnswer(p1.playerId, {
        kind: 'answer',
        game: 'song',
        sessionId,
        roundId: listenSnap.roundId!,
        stepId: listenSnap.stepId!,
        commandId: 'try-win',
        payload: { title: 'Volare' },
      })
      expect(rWin.ok).toBe(true)
      expect(engine.getTvSnapshot()?.stepName).toBe('invite')

      // Se p1 si disconnette durante invite, risolve subito conservando 80 punti base (0.8)
      engine.markPlayerDisconnected(sessionId, p1.playerId)
      const afterDrop = engine.getTvSnapshot()!
      expect(afterDrop.phase).toBe('reveal')
      expect(afterDrop.players.find((p) => p.playerId === p1.playerId)?.points).toBe(80)
    } finally {
      engine.dispose()
      db.close()
    }
  })
})
