import { describe, expect, it } from 'vitest'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'
import { loadDemoHigherQuestions } from '../games/higher/demo-content.js'
import { higherLabels, playerInk } from '../shared/controller.js'
import { JoinRequestSchema } from '../shared/schemas.js'

describe('T10-B.1 • sala, scaletta, schieramenti', () => {
  it('mantiene la direzione anche per anni e categorie sconosciute', () => {
    expect(higherLabels('Percentuale di acqua (%)')).toEqual(['Più acqua','Meno acqua'])
    expect(higherLabels('Velocità in acqua')).toEqual(['Più veloce','Più lento'])
    expect(higherLabels('Anno di nascita')).toEqual(['Dopo','Prima'])
    expect(higherLabels('Calorie per 100 g')).toEqual(['Più calorie','Meno calorie'])
    expect(higherLabels('Indice')).toEqual(['Più alto','Più basso'])
    expect(JoinRequestSchema.safeParse({name:'Luca',avatarId:'joy',color:8}).success).toBe(false)
    expect(playerInk({name:'Marta'})).toMatch(/^#[a-f0-9]{6}$/)
  })

  it('un extra per tre blocchi, due omonimi, cambio di telefono, ripartenza su locked e vecchia scaletta', () => {
    const db = new BottoDatabase(':memory:')
    const engineOptions = {db,lanUrl:'http://localhost',qrSvg:'',contentProviders:{higher:loadDemoHigherQuestions}}
    let engine = new GameEngine(engineOptions)
    try {
      const session = engine.handleSessionRequest({action:'start',commandId:'s',mode:{kind:'party'},
        partyGames:['higher','cups'],intermezzo:'off',partyLength:'hour',questionCount:1})
      if(!session.ok) throw Error(session.message)
      const sessionId = session.sessionId
      const a = engine.joinPlayer({name:'Luca',avatarId:'joy',color:2})
      const b = engine.joinPlayer({name:'Luca',avatarId:'joy',color:2})
      if(!a.ok || !b.ok) throw Error('join')
      expect(new Set(engine.getTvSnapshot()!.players.map(p=>p.name)).size).toBe(2)
      expect(engine.setPlayerColor(sessionId,a.playerId,5)).toBe(true)
      expect(engine.getPlayerSnapshot(a.playerId)!.allowsOpinion).toBe(false)
      const control = (action:'startRound'|'skip'|'resume') => {
        const revision=engine.getTvSnapshot()!.revision
        expect(engine.handleAdminControl({kind:'admin',sessionId,commandId:'ctrl'+revision,expectedRevision:revision,action}).ok).toBe(true)
      }
      control('startRound')
      const schedule=JSON.parse(db.getSession(sessionId)!.state_json)
      expect(schedule.basePartyGames).toEqual(['higher'])
      expect(schedule.gameSchedule).toEqual(['higher','cups','higher','higher'])
      expect(schedule.blockBoundaryIndices).toEqual([1,2])
      control('skip')
      control('skip')
      const open=engine.getTvSnapshot()!
      expect(open.phase).toBe('open')
      expect(engine.setPlayerColor(sessionId,a.playerId,1)).toBe(false)
      for (const [i,p] of [a,b].entries()) engine.handleAnswer(p.playerId,{kind:'answer',sessionId,roundId:open.roundId!,stepId:open.stepId!,game:'higher',commandId:'a'+i,payload:{pick:i?'lower':'higher'}})
      expect(engine.getTvSnapshot()!.phase).toBe('locked')
      engine.dispose()
      engine = new GameEngine(engineOptions)
      expect(engine.claimProfile(a.playerId,true).ok).toBe(true)
      expect(engine.getPlayerSnapshot(a.playerId)).toMatchObject({color:5,paused:true,phase:'locked',points:0,lastOutcome:null})
      control('resume')
      control('skip')
      expect(engine.getTvSnapshot()!.phase).toBe('reveal')
      expect(engine.getTvSnapshot()!.players.reduce((s,p)=>s+p.points,0)).toBe(100)
      control('skip')
      control('skip')
      expect(engine.getTvSnapshot()!.game).toBe('cups')
      const row = db.getSession(sessionId)!
      engine.dispose()
      const legacy = JSON.parse(row.state_json)
      delete legacy.cupsExtra
      delete legacy.profileColors
      legacy.basePartyGames=['higher','cups']
      db.upsertSession({...row,state_json:JSON.stringify(legacy)})
      engine = new GameEngine(engineOptions)
      expect(engine.getTvSnapshot()).toMatchObject({game:'cups',paused:true})
      control('resume')
      control('skip')
      control('skip')
      expect(engine.getTvSnapshot()).toMatchObject({game:'cups',phase:'open'})
    } finally {engine.dispose();db.close()}
  })
})
