import { describe, expect, it } from 'vitest'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'
import { cupsShuffleElapsed, computeCupsPosesAtElapsed, computeFinalCupsPrizes } from '../games/cups/public.js'
import { cupsGameModule, type CupsRoundPrivate } from '../games/cups/server.js'
import { loadCupsRounds } from '../games/cups/demo-content.js'

describe('7° gioco · Bicchieri matti (cups)', () => {
  it('tracks deterministic swaps identically between animation poses and server scoring (jackpot 1.0, medium 0.5, empty 0)', () => {
    const fixedRound: CupsRoundPrivate = {
      id: 'cups-test-1',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      roundTitle: 'Test casinò 3 bicchieri',
      cupCount: 3,
      initialPrizes: ['jackpot', 'medium', 'empty'],
      // [0,1] -> [medium, jackpot, empty]
      // [1,2] -> [medium, empty, jackpot]
      // [0,2] -> [jackpot, empty, medium]
      swaps: [
        [0, 1],
        [1, 2],
        [0, 2],
      ],
      swapDurationMs: 400,
    }

    const finalPrizes = computeFinalCupsPrizes(fixedRound.initialPrizes, fixedRound.swaps)
    expect(finalPrizes).toEqual(['jackpot', 'empty', 'medium'])

    // Verifica coerenza animazione finale: cupId 0 (che partiva con jackpot) finisce sullo slot 0,
    // cupId 1 (medium) finisce sullo slot 2, cupId 2 (empty) finisce sullo slot 1!
    const posesEnd = computeCupsPosesAtElapsed(3, fixedRound.swaps, 400, 1300)
    expect(posesEnd[0]!.currentSlot).toBe(0)
    expect(posesEnd[1]!.currentSlot).toBe(2)
    expect(posesEnd[2]!.currentSlot).toBe(1)

    let state = cupsGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3'],
        mode: { kind: 'single', game: 'cups' },
        priorScores: { p1: 0, p2: 0, p3: 0 },
        draws: [0.5],
      },
      fixedRound,
    )

    // Durante peek e shuffle gli invii sono bloccati
    expect(cupsGameModule.validate(state, 'p1', { slot: 0 })).toBe(false)
    expect(cupsGameModule.prompt(state, 'p1').kind).toBe('wait')

    expect(cupsGameModule.board(state,'open')).toMatchObject({initialPrizes:fixedRound.initialPrizes,swaps:[]})
    // peek -> shuffle -> pick
    state = cupsGameModule.tick(state, { kind: 'deadline' }).state
    expect(state.stepName).toBe('shuffle')
    expect(cupsGameModule.board(state,'open')).toMatchObject({initialPrizes:[],swaps:fixedRound.swaps,reveal:null})
    expect(cupsGameModule.validate(state, 'p1', { slot: 0 })).toBe(false)

    state = cupsGameModule.tick(state, { kind: 'deadline' }).state
    expect(state.stepName).toBe('pick')
    expect(cupsGameModule.prompt(state, 'p1').kind).toBe('buttons')

    // Slot fuori range respinto
    expect(cupsGameModule.validate(state, 'p1', { slot: 3 })).toBe(false)
    expect(cupsGameModule.validate(state, 'p1', { slot: -1 })).toBe(false)

    state = cupsGameModule.answer(state, 'p1', { slot: 0 }).state // jackpot
    state = cupsGameModule.answer(state, 'p2', { slot: 2 }).state // medium
    const fin = cupsGameModule.answer(state, 'p3', { slot: 1 }) // empty
    expect(fin.action).toBe('resolve')

    const open = cupsGameModule.board(state,'open')
    expect(open).not.toHaveProperty('lockedPicks')
    expect(open).toMatchObject({initialPrizes:[],swaps:[],reveal:null})
    const locked = cupsGameModule.board(fin.state,'locked')
    expect(locked).toMatchObject({lockedPicks:{0:['p1'],1:['p3'],2:['p2']},reveal:null})
    expect(JSON.stringify(locked)).not.toContain('finalPrizes')
    const out = cupsGameModule.score(fin.state)
    expect(out.fractions.p1).toBe(1)
    expect(out.fractions.p2).toBe(0.5)
    expect(out.fractions.p3).toBe(0)
  })

  it('runs a full cups round inside GameEngine and credits 100 / 50 / 0 points cleanly', async () => {
    const db = new BottoDatabase(':memory:')
    const fixedRound: CupsRoundPrivate = {
      id: 'cups-eng-1',
      version: 1,
      language: 'it',
      reviewStatus: 'verified',
      isDemo: false,
      roundTitle: 'Giro test engine',
      cupCount: 4,
      initialPrizes: ['empty', 'jackpot', 'medium', 'empty'],
      swaps: [
        [1, 3], // jackpot -> slot 3
        [2, 0], // medium -> slot 0
      ],
      swapDurationMs: 20,
    }

    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: { cups: () => [fixedRound] },
      timings: {
        drawMs: 5000,
        introMs: 5000,
        cupsPeekMs: 40,
        cupsShuffleMsOverride: 40,
        cupsPickMs: 5000,
        revealMs: 5000,
        standingsMs: 5000,
      },
    })

    const start = engine.handleSessionRequest({
      commandId: 'start-cups',
      action: 'start',
      mode: { kind: 'single', game: 'cups' },
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''

    const p1 = engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    const p2 = engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })
    const p3 = engine.joinPlayer({ name: 'Marco', avatarId: 'joy' })
    if (!p1.ok || !p2.ok || !p3.ok) throw new Error('join failed')

    // Avvia -> intro -> open(peek)
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-intro', expectedRevision: 1, action: 'skip' })
    expect(engine.getTvSnapshot()?.phase).toBe('open')
    expect(engine.getTvSnapshot()?.stepName).toBe('peek')

    // Attendi la transizione automatica peek (40ms) -> shuffle (40ms) -> pick
    await new Promise((r) => setTimeout(r, 150))
    const pickSnap = engine.getTvSnapshot()!
    expect(pickSnap.phase).toBe('open')
    expect(pickSnap.stepName).toBe('pick')

    // Luca sceglie slot 3 (jackpot=100), Giulia slot 0 (medium=50), Marco slot 1 (empty=0)
    const r1 = engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'cups',
      sessionId: sid,
      roundId: pickSnap.roundId!,
      stepId: pickSnap.stepId!,
      commandId: 'c-p1',
      payload: { slot: 3 },
    })
    const r2 = engine.handleAnswer(p2.playerId, {
      kind: 'answer',
      game: 'cups',
      sessionId: sid,
      roundId: pickSnap.roundId!,
      stepId: pickSnap.stepId!,
      commandId: 'c-p2',
      payload: { slot: 0 },
    })
    const r3 = engine.handleAnswer(p3.playerId, {
      kind: 'answer',
      game: 'cups',
      sessionId: sid,
      roundId: pickSnap.roundId!,
      stepId: pickSnap.stepId!,
      commandId: 'c-p3',
      payload: { slot: 1 },
    })

    expect(r1.ok && r2.ok && r3.ok).toBe(true)
    const revealSnap = engine.getTvSnapshot()!
    expect(revealSnap.phase).toBe('reveal')
    expect(revealSnap.players.find((p) => p.playerId === p1.playerId)?.points).toBe(100)
    expect(revealSnap.players.find((p) => p.playerId === p2.playerId)?.points).toBe(50)
    expect(revealSnap.players.find((p) => p.playerId === p3.playerId)?.points).toBe(0)

    expect(loadCupsRounds().length).toBe(6)
    expect(loadCupsRounds()[0]!.cupCount).toBe(3)
    expect(loadCupsRounds()[3]!.cupCount).toBe(4)

    engine.dispose()
    db.close()
  })

  it('re-anchors shuffleStartedAtMs cleanly after pause/resume during cups shuffle', async () => {
    let fakeNow = 10_000
    const db = new BottoDatabase(':memory:')
    const fixedRound: CupsRoundPrivate = {
      id: 'cups-pause-1',
      version: 1,
      language: 'it',
      reviewStatus: 'verified',
      isDemo: false,
      roundTitle: 'Test pausa shuffle',
      cupCount: 3,
      initialPrizes: ['jackpot', 'medium', 'empty'],
      swaps: [
        [0, 1],
        [1, 2],
      ],
      swapDurationMs: 500,
    }

    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      now: () => fakeNow,
      contentProviders: { cups: () => [fixedRound] },
      timings: {
        drawMs: 5000,
        introMs: 5000,
        cupsPeekMs: 30,
        cupsShuffleMsOverride: 2000,
        cupsPickMs: 5000,
        revealMs: 5000,
        standingsMs: 5000,
      },
    })

    const start = engine.handleSessionRequest({
      commandId: 'start-cups-p',
      action: 'start',
      mode: { kind: 'single', game: 'cups' },
      questionCount: 1,
    })
    const sid = start.ok ? start.sessionId : ''
    engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })

    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk', expectedRevision: 1, action: 'skip' })

    // Attendi entrata nello shuffle (peek = 30ms)
    await new Promise((r) => setTimeout(r, 80))
    const shuffleSnap = engine.getTvSnapshot()!
    expect(shuffleSnap.stepName).toBe('shuffle')
    const initialStart = (shuffleSnap.board as { shuffleStartedAtMs: number }).shuffleStartedAtMs

    // Avanza clock di 600ms, metti in pausa, aspetta 10s sul clock e riprendi
    fakeNow += 600
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'pause', expectedRevision: shuffleSnap.revision, action: 'pause' })
    fakeNow += 10_000
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'resume', expectedRevision: shuffleSnap.revision + 1, action: 'resume' })

    const resumedSnap = engine.getTvSnapshot()!
    const resumedStart = (resumedSnap.board as { shuffleStartedAtMs: number }).shuffleStartedAtMs
    // Il timestamp di avvio deve essersi spostato in avanti di ~10s, mantenendo l'elapsed a 600ms!
    expect(resumedStart).toBe(initialStart + 10_000)
    expect(fakeNow - resumedStart).toBe(600)

    engine.dispose()
    db.close()
  })
})

it('keeps elapsed time on pause including both settling intervals',()=>{
  expect(cupsShuffleElapsed(6,560,4260-1050)).toBe(1050)
  expect(cupsShuffleElapsed(6,560,5000)).toBe(0)
})

it('separates crossing cups and lands every preset on the scored prizes',()=>{
  for(const round of loadCupsRounds()){
    const {swaps,cupCount,swapDurationMs:duration,initialPrizes}=round
    swaps.forEach(([a,b],i)=>{
      const crossing=computeCupsPosesAtElapsed(cupCount,swaps,duration,(i+.5)*duration)
      const moving=crossing.filter(c=>Math.abs(c.arcY)>.99)
      expect(moving).toHaveLength(2)
      expect(moving.map(c=>c.slotX)).toEqual([(a+b)/2,(a+b)/2])
      expect(moving[0]!.arcY*moving[1]!.arcY).toBeLessThan(0)
    })
    const final=computeFinalCupsPrizes(initialPrizes,swaps)
    for(const cup of computeCupsPosesAtElapsed(cupCount,swaps,duration,duration*swaps.length)){
      expect(final[cup.slotX]).toBe(initialPrizes[cup.cupId])
    }
  }
})
