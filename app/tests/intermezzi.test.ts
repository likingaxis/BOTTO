import { buildRichPersonalOutcomeData } from '../server/module-dispatch.js'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { chestsIntermezzoModule } from '../games/intermezzo/cards-server.js'
import { bandSlotIntermezzoModule } from '../games/intermezzo/band-slot-server.js'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'

const tempDirs: string[] = []

function makeTempDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-intermezzo-'))
  tempDirs.push(dir)
  return join(dir, 'botto.sqlite')
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()
    if (d) rmSync(d, { recursive: true, force: true })
  }
})

describe('Intermezzi · Casse (cards) e La slot delle bande (T05)', () => {
  it('Casse: picks last place with tie-breaker, blocks others, awards only cardBonus', () => {
    const st = chestsIntermezzoModule.create(
      {
        sessionId: 's1',
        roundId: 'c1',
        active: ['p1', 'p2', 'p3'],
        mode: { kind: 'party' },
        priorScores: { p1: 80, p2: 40, p3: 40 },
        draws: [0.1, 0.2, 0.3],
      },
      { variant: 'chests', priorIntermezzoCounts: { p1: 0, p2: 1, p3: 0 } },
    )
    // p2 e p3 pari a 40, ma p3 ha 0 turni precedenti -> vince spareggio
    expect(st.chosenPlayerId).toBe('p3')

    // Un altro giocatore viene respinto
    expect(chestsIntermezzoModule.validate(st, 'p1', { slot: 0 })).toBe(false)
    expect(chestsIntermezzoModule.validate(st, 'p3', { slot: 1 })).toBe(true)

    const picked = chestsIntermezzoModule.answer(st, 'p3', { slot: 1 })
    expect(picked.action).toBe('resolve')
    const out = chestsIntermezzoModule.score(picked.state)
    expect(out.cardBonus).toBeDefined()
    expect(out.groupBonuses).toBeUndefined()
    expect([0, 25, 50]).toContain(out.cardBonus!.points)
  })

  it('La slot delle bande: distributes 15 into 5/5/5 and 14 into 5/5/4, hides outcome until reveal, and credits 25 or 50 total', () => {
    // Caso 15 partecipanti -> 5 / 5 / 5
    const ids15 = Array.from({ length: 15 }, (_, i) => `p${i + 1}`)
    const scores15 = Object.fromEntries(ids15.map((id, i) => [id, 100 - i * 5]))
    let st15 = bandSlotIntermezzoModule.create(
      {
        sessionId: 's15',
        roundId: 'bs15',
        active: ids15,
        mode: { kind: 'party' },
        priorScores: scores15,
        draws: [0.2, 0.1, 0.5, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9], // draws[2]=0.5 >= 0.2 => coppia (+5)
      },
      { variant: 'bandSlot', priorIntermezzoCounts: {} },
    )

    expect(st15.spinnerId).toBe('p15') // ultimo in classifica
    const counts15 = { lemon: 0, cherry: 0, watermelon: 0 }
    for (const sym of Object.values(st15.assignments)) counts15[sym] += 1
    expect(counts15).toEqual({ lemon: 5, cherry: 5, watermelon: 5 })

    // Nessun premio o rullo anticipato nella board durante scratch/pull
    const boardScratch = JSON.stringify(bandSlotIntermezzoModule.board(st15, 'open'))
    expect(boardScratch).toContain('"reels":null')
    expect(boardScratch).toContain('"reveal":null')

    // Ogni telefono vede solo il proprio biglietto
    const p1Prompt = bandSlotIntermezzoModule.prompt(st15, 'p1')
    expect(p1Prompt.kind).toBe('bandScratch')
    if (p1Prompt.kind === 'bandScratch') {
      expect(p1Prompt.symbol).toBe(st15.assignments.p1)
    }

    // Deadline scratch -> scopre tutti e passa a pull
    st15 = bandSlotIntermezzoModule.tick(st15, { kind: 'deadline' }).state
    expect(st15.stepName).toBe('pull')
    expect(st15.revealedPlayerIds).toHaveLength(15)

    // Leva altrui respinta!
    expect(bandSlotIntermezzoModule.validate(st15, 'p1', { bandAction: 'spin' })).toBe(false)
    expect(bandSlotIntermezzoModule.validate(st15, 'p15', { bandAction: 'spin' })).toBe(true)

    // Giro automatico se nessuno preme -> spin -> resolve
    st15 = bandSlotIntermezzoModule.tick(st15, { kind: 'deadline' }).state
    expect(st15.stepName).toBe('spin')
    expect(bandSlotIntermezzoModule.prompt(st15,'p15')).toMatchObject({kind:'bandSpin',canSpin:false,symbol:st15.assignments.p15})
    expect(bandSlotIntermezzoModule.board(st15,'open')).toMatchObject({reels:null,reveal:null})
    st15 = bandSlotIntermezzoModule.tick(st15, { kind: 'deadline' }).state
    expect(st15.resolved).toBe(true)

    const out15 = bandSlotIntermezzoModule.score(st15)
    expect(out15.cardBonus).toBeUndefined() // MAI cardBonus + groupBonuses insieme
    expect(out15.groupBonuses).toHaveLength(5)
    const totalSum = out15.groupBonuses!.reduce((acc, b) => acc + b.points, 0)
    expect(totalSum === 25 || totalSum === 50).toBe(true)

    // Caso 14 partecipanti -> gruppi da 5, 5 e 4
    const ids14 = Array.from({ length: 14 }, (_, i) => `q${i + 1}`)
    const st14 = bandSlotIntermezzoModule.create(
      {
        sessionId: 's14',
        roundId: 'bs14',
        active: ids14,
        mode: { kind: 'party' },
        priorScores: Object.fromEntries(ids14.map((id) => [id, 10])),
        draws: [0.2, 0.7, 0.1, 0.3, 0.4, 0.6], // draws[2]=0.1 < 0.2 => tris (+10)
      },
      { variant: 'bandSlot', priorIntermezzoCounts: {} },
    )
    const sizes14 = Object.values(
      Object.values(st14.assignments).reduce(
        (acc, s) => ({ ...acc, [s]: (acc[s] ?? 0) + 1 }),
        {} as Record<string, number>,
      ),
    ).sort((a, b) => b - a)
    expect(sizes14).toEqual([5, 5, 4])
    expect(st14.isTriple).toBe(true)
  })

  it('skips La slot delle bande with 2 players and preserves assignments + ledger across restart with 3 players', () => {
    // 1. Con 2 giocatori deve saltare l'intermezzo e finire regolarmente
    const db2 = new BottoDatabase(makeTempDb())
    const eng2 = new GameEngine({
      db: db2,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      timings: { drawMs: 20, introMs: 20, openMs: 2000, revealMs: 20, standingsMs: 20 },
    })
    try {
      const start = eng2.handleSessionRequest({
        commandId: 's2',
        action: 'start',
        mode: { kind: 'party' },
        partyGames: ['price'],
        intermezzo: 'bandSlot',
        questionCount: 1,
      })
      const sid = start.ok ? start.sessionId : ''
      const a = eng2.joinPlayer({ name: 'A', avatarId: 'smile' })
      const b = eng2.joinPlayer({ name: 'B', avatarId: 'wink' })
      if (!a.ok || !b.ok) throw new Error('join failed')
      eng2.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
      eng2.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk1', expectedRevision: 1, action: 'skip' }) // draw->intro
      eng2.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk2', expectedRevision: 1, action: 'skip' }) // intro->open
      const openSnap = eng2.getTvSnapshot()!
      eng2.handleAnswer(a.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: openSnap.roundId!, stepId: openSnap.stepId!, commandId: 'a1', payload: { cents: 5000 } })
      eng2.handleAnswer(b.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: openSnap.roundId!, stepId: openSnap.stepId!, commandId: 'b1', payload: { cents: 4000 } })
      eng2.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk3', expectedRevision: 1, action: 'skip' }) // reveal->standings
      eng2.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk4', expectedRevision: 1, action: 'skip' }) // standings->end (salta intermezzo con 2!)
      expect(eng2.getTvSnapshot()?.phase).toBe('end')
    } finally {
      eng2.dispose()
      db2.close()
    }

    // 2. Con 3 giocatori apre La slot delle bande, persiste in SQLite, riavvio mantiene le bande senza risorteggiare né doppi accrediti
    const dbPath = makeTempDb()
    const db3a = new BottoDatabase(dbPath)
    const eng3a = new GameEngine({
      db: db3a,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      timings: { drawMs: 20, introMs: 20, openMs: 2000, bandScratchMs: 5000, bandPullMs: 5000, bandSpinMs: 5000, revealMs: 5000, standingsMs: 5000 },
      drawsProvider: () => [0.1, 0.1, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], // tris (+10)
    })
    let sid = ''
    let p1Id = ''
    let p1BandBeforeRestart = ''
    try {
      const start = eng3a.handleSessionRequest({
        commandId: 's3',
        action: 'start',
        mode: { kind: 'party' },
        partyGames: ['price'],
        intermezzo: 'bandSlot',
        questionCount: 1,
      })
      sid = start.ok ? start.sessionId : ''
      const p1 = eng3a.joinPlayer({ name: 'Luca', avatarId: 'smile' })
      const p2 = eng3a.joinPlayer({ name: 'Giulia', avatarId: 'wink' })
      const p3 = eng3a.joinPlayer({ name: 'Marco', avatarId: 'joy' })
      if (!p1.ok || !p2.ok || !p3.ok) throw new Error('join failed')
      p1Id = p1.playerId

      eng3a.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
      eng3a.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk1', expectedRevision: 1, action: 'skip' })
      eng3a.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk2', expectedRevision: 1, action: 'skip' })
      const openSnap = eng3a.getTvSnapshot()!
      eng3a.handleAnswer(p1.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: openSnap.roundId!, stepId: openSnap.stepId!, commandId: 'c1', payload: { cents: 5000 } })
      eng3a.handleAnswer(p2.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: openSnap.roundId!, stepId: openSnap.stepId!, commandId: 'c2', payload: { cents: 4000 } })
      eng3a.handleAnswer(p3.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: openSnap.roundId!, stepId: openSnap.stepId!, commandId: 'c3', payload: { cents: 3000 } })
      eng3a.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk3', expectedRevision: 1, action: 'skip' }) // reveal->standings
      eng3a.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk4', expectedRevision: 1, action: 'skip' }) // standings->bandSlot!

      const slotSnap = eng3a.getTvSnapshot()!
      expect(slotSnap.game).toBe('cards')
      expect(slotSnap.stepName).toBe('scratch')
      const pr = eng3a.getPlayerSnapshot(p1Id)!.prompt
      expect(pr.kind).toBe('bandScratch')
      if (pr.kind === 'bandScratch') p1BandBeforeRestart = pr.symbol
    } finally {
      eng3a.dispose()
      db3a.close()
    }

    // Riavvio server prima dell'accredito: deve ripartire in pausa con lo STESSO simbolo assegnato a p1!
    const db3b = new BottoDatabase(dbPath)
    const eng3b = new GameEngine({
      db: db3b,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
    })
    try {
      const restored = eng3b.getTvSnapshot()!
      expect(restored.sessionId).toBe(sid)
      expect(restored.paused).toBe(true)
      expect(restored.game).toBe('cards')
      eng3b.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'res-1', expectedRevision: restored.revision, action: 'resume' })
      const prAfter = eng3b.getPlayerSnapshot(p1Id)!.prompt
      expect(prAfter.kind).toBe('bandScratch')
      if (prAfter.kind === 'bandScratch') {
        expect(prAfter.symbol).toBe(p1BandBeforeRestart)
      }
    } finally {
      eng3b.dispose()
      db3b.close()
    }
  })
})

it('reports the chosen chest and its actual value to the room without awarding bystanders',()=>{
  const state=chestsIntermezzoModule.create({
    sessionId:'s',roundId:'c',mode:{kind:'party'},active:['a','b','c'],
    priorScores:{a:80,b:50,c:10},draws:[.1,.4,.7,.5]
  },{variant:'chests',priorIntermezzoCounts:{}})
  expect(chestsIntermezzoModule.board(state,'open')).toMatchObject({reveal:null})
  const slot=state.prizes.indexOf(50) as 0|1|2
  const picked=chestsIntermezzoModule.answer(state,'c',{slot}).state
  const outcome=chestsIntermezzoModule.score(picked)
  const details=(playerId:string)=>buildRichPersonalOutcomeData({
    mod:{kind:'cards',variant:'chests',data:picked},playerId,outcome,wasEligible:true,answered:true,
    delta:playerId==='c'?50:0,fraction:null,isCancelled:false,playersById:new Map()
  })
  expect(details('c').choiceLabel).toBe('Cassa '+(slot+1))
  expect(details('a').choiceLabel).toBeNull()
  expect(details('a').solutionLabel).toContain('+50 pt')
  expect(outcome.cardBonus).toMatchObject({playerId:'c',points:50})
  const expired=chestsIntermezzoModule.tick(state,{kind:'deadline'}).state
  expect(chestsIntermezzoModule.board(expired,'reveal')).toMatchObject({reveal:{selectedSlot:null,awardedPoints:0}})
})

it('preserves a suspended party when returning to the Piazza after a separate game',()=>{
  const db=new BottoDatabase(makeTempDb())
  const engine=new GameEngine({db,lanUrl:'http://127.0.0.1:3000',qrSvg:'<svg/>'})
  try{
    const req={action:'start' as const,commandId:'party-e',mode:{kind:'party' as const},partyGames:['price' as const],questionCount:1}
    const start=engine.handleSessionRequest(req)
    if(!start.ok)throw Error(start.message)
    const sessionId=start.sessionId
    for(const name of ['Luca','Irene','Marco'])engine.joinPlayer({name,avatarId:'smile'})
    const ctrl=(action:'startRound'|'skip')=>engine.handleAdminControl({kind:'admin',sessionId,commandId:'e-'+action,expectedRevision:engine.getTvSnapshot()!.revision,action})
    expect(ctrl('startRound').ok).toBe(true)
    expect(ctrl('skip').ok).toBe(true)
    const before=engine.getTvSnapshot()!
    expect(engine.handleSessionRequest({action:'returnToLobby',commandId:'save-e',sessionId}).ok).toBe(true)
    const other=engine.handleSessionRequest({action:'start',mode:{kind:'single',game:'price'},commandId:'other-e',questionCount:1})
    if(!other.ok)throw Error(other.message)
    expect(engine.handleSessionRequest({action:'returnToLobby',commandId:'other-back',sessionId:other.sessionId}).ok).toBe(true)
    expect(engine.handleSessionRequest({action:'resumeSession',commandId:'restore-e',sessionId}).ok).toBe(true)
    const restored=engine.getTvSnapshot()!
    expect(restored).toMatchObject({sessionId,paused:true,phase:before.phase,roundId:before.roundId})
    expect(restored.players.map(p=>p.playerId)).toEqual(before.players.map(p=>p.playerId))
    expect(restored.remainingMs).toBeGreaterThan(0)
  }finally{engine.dispose();db.close()}
})
