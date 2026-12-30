import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'
import { loadDemoHigherQuestions } from '../games/higher/demo-content.js'
import { loadDemoTakesQuestions } from '../games/takes/demo-content.js'

const tempDirs: string[] = []

function makeTempDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-t066a-'))
  tempDirs.push(dir)
  return join(dir, 'botto.sqlite')
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
  }
})

describe('T06.6-A · B1 (voto 1ª domanda), B3 (QR/pausa), B8 (ritmo +10s) e contratto telefono', () => {
  it('B1: 2 giocatori in sala votano sulla 1ª domanda, rientro con resumeToken funziona, tardivo attende con messaggio chiaro, pausa/timeout/doppio invio bloccati e diagnostica registrata', async () => {
    const db = new BottoDatabase(makeTempDb())
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: { higher: () => loadDemoHigherQuestions() },
      timings: { drawMs: 5000, introMs: 5000, higherOpenMs: 180, revealMs: 7000, standingsMs: 8000 },
    })
    try {

    const start = engine.handleSessionRequest({
      commandId: 'b1-start',
      action: 'start',
      mode: { kind: 'single', game: 'higher' },
      questionCount: 2,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''

    const p1 = engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    const p2 = engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })
    if (!p1.ok || !p2.ok) throw new Error('join failed')

    // Avvia partita (single -> intro)
    const go = engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'b1-go',
      expectedRevision: 1,
      action: 'startRound',
    })
    expect(go.ok).toBe(true)

    // P2 si disconnette in intro e rientra con lo stesso resumeToken -> resta avente diritto
    engine.markPlayerDisconnected(sid, p2.playerId)
    const rejoin = engine.joinPlayer({ name: 'Giulia', avatarId: 'wink', resumeToken: p2.resumeToken })
    expect(rejoin.ok).toBe(true)

    // Passa a open (Q1)
    engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'b1-open',
      expectedRevision: 1,
      action: 'skip',
    })
    const tvOpen = engine.getTvSnapshot()!
    expect(tvOpen.phase).toBe('open')
    expect((tvOpen.board as { eligibleCount: number }).eligibleCount).toBe(2)

    // Entrambi ricevono i pulsanti attivi e nessuna anticipazione di esito
    const s1 = engine.getPlayerSnapshot(p1.playerId)!
    const s2 = engine.getPlayerSnapshot(p2.playerId)!
    expect(s1.prompt.kind).toBe('buttons')
    expect(s2.prompt.kind).toBe('buttons')
    expect(s1.lastOutcome).toBeNull()
    expect(s2.lastOutcome).toBeNull()
    expect(s1.questionIndex).toBe(1)
    expect(s1.questionTotal).toBe(2)

    // Un terzo giocatore arriva tardi dopo l'apertura di Q1
    const p3 = engine.joinPlayer({ name: 'Marco', avatarId: 'joy' })
    if (!p3.ok) throw new Error('late join failed')
    const s3 = engine.getPlayerSnapshot(p3.playerId)!
    expect(s3.prompt.kind).toBe('wait')
    if (s3.prompt.kind === 'wait') {
      expect(s3.prompt.message).toContain('prossimo quesito')
    }
    // Il tardivo non può votare su Q1 già aperto
    const lateVote = engine.handleAnswer(p3.playerId, {
      kind: 'answer',
      game: 'higher',
      sessionId: sid,
      roundId: tvOpen.roundId!,
      stepId: tvOpen.stepId!,
      commandId: 'late-1',
      payload: { pick: 'higher' },
    })
    expect(lateVote.ok).toBe(false)

    // Pausa: risposta bloccata con code='paused' e showQr NON forzato (B3)
    engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'b1-pause',
      expectedRevision: tvOpen.revision,
      action: 'pause',
    })
    expect(engine.getTvSnapshot()?.showQr).toBe(false)
    const pausedAns = engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'higher',
      sessionId: sid,
      roundId: tvOpen.roundId!,
      stepId: tvOpen.stepId!,
      commandId: 'ans-paused',
      payload: { pick: 'higher' },
    })
    expect(pausedAns.ok).toBe(false)
    if (!pausedAns.ok) expect(pausedAns.code).toBe('paused')

    // Ripresa
    engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'b1-resume',
      expectedRevision: tvOpen.revision,
      action: 'resume',
    })

    // P1 vota, ritrasmette lo stesso commandId (idempotente) e tenta un secondo invio diverso (bloccato!)
    const r1 = engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'higher',
      sessionId: sid,
      roundId: tvOpen.roundId!,
      stepId: tvOpen.stepId!,
      commandId: 'p1-v1',
      payload: { pick: 'higher' },
    })
    expect(r1.ok).toBe(true)
    const r1Retry = engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'higher',
      sessionId: sid,
      roundId: tvOpen.roundId!,
      stepId: tvOpen.stepId!,
      commandId: 'p1-v1',
      payload: { pick: 'higher' },
    })
    expect(r1Retry.ok).toBe(true)
    const r1Double = engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'higher',
      sessionId: sid,
      roundId: tvOpen.roundId!,
      stepId: tvOpen.stepId!,
      commandId: 'p1-v2',
      payload: { pick: 'lower' },
    })
    expect(r1Double.ok).toBe(false)
    if (!r1Double.ok) expect(r1Double.code).toBe('already_answered')

    // P2 NON vota -> attendi timeout reale (180 ms) -> entra in reveal, risposta post-chiusura respinta con 'closed'
    await new Promise((r) => setTimeout(r, 260))
    expect(engine.getTvSnapshot()?.phase).toBe('reveal')
    const afterClose = engine.handleAnswer(p2.playerId, {
      kind: 'answer',
      game: 'higher',
      sessionId: sid,
      roundId: tvOpen.roundId!,
      stepId: tvOpen.stepId!,
      commandId: 'p2-late-close',
      payload: { pick: 'lower' },
    })
    expect(afterClose.ok).toBe(false)
    if (!afterClose.ok) expect(afterClose.code).toBe('closed')

    // Verifica stati distinti: P1 ha votato, P2 è 'missed', P3 è 'spectator'
    const o1 = engine.getPlayerSnapshot(p1.playerId)!.lastOutcome!
    const o2 = engine.getPlayerSnapshot(p2.playerId)!.lastOutcome!
    const o3 = engine.getPlayerSnapshot(p3.playerId)!.lastOutcome!
    expect(['correct', 'wrong']).toContain(o1.status)
    expect(o2.status).toBe('missed')
    expect(o3.status).toBe('spectator')
    expect(o1.comparison).not.toBeNull()
    expect(o1.choiceLabel).toBe('Più alto')
    expect(o1.solutionLabel).toMatch(/^Era più (alto|basso)!$/)

    // Diagnostica non-spoiler registrata
    const diags = engine.getVoteDiagnostics()
    expect(diags.length).toBeGreaterThanOrEqual(4)
    expect(diags.some((d) => d.playerId === p1.playerId && d.receiptCode === 'ok' && d.inEligible)).toBe(true)
    expect(diags.some((d) => d.playerId === p3.playerId && d.receiptCode === 'forbidden' && !d.inEligible)).toBe(true)

    // Passa a Q2: ora anche Marco (P3) è avente diritto e riceve i pulsanti!
    engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'b1-q2',
      expectedRevision: 1,
      action: 'skip',
    })
    expect(engine.getTvSnapshot()?.phase).toBe('open')
    expect(engine.getPlayerSnapshot(p3.playerId)!.prompt.kind).toBe('buttons')
    } finally {
      engine.dispose()
      db.close()
    }
  })

  it('B8 + Contratto telefono: tempi dinamici 4,8s/8s, classifica 8s, Regia "Altri 10 s" solo dopo chiusura, compagni pubblici e zero leak su Hot Take', () => {
    let fakeNow = 1_700_000_000_000
    const dbPath = makeTempDb()
    const db = new BottoDatabase(dbPath)
    const questions = loadDemoHigherQuestions()
    const q0 = questions[0]!
    const correct0 = q0.valueB > q0.valueA ? 'higher' : 'lower'
    const wrong0 = correct0 === 'higher' ? 'lower' : 'higher'
    const q1 = questions[1]!
    const correct1 = q1.valueB > q1.valueA ? 'higher' : 'lower'

    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: {
        higher: () => questions,
        takes: () => loadDemoTakesQuestions(),
      },
      now: () => fakeNow,
    })

    const start = engine.handleSessionRequest({
      commandId: 'b8-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher', 'takes'],
      intermezzo: 'off',
      questionCount: 2,
    })
    const sid = start.ok ? start.sessionId : ''
    const p1 = engine.joinPlayer({ name: 'Alice', avatarId: 'smile' })
    const p2 = engine.joinPlayer({ name: 'Bruno', avatarId: 'wink' })
    const p3 = engine.joinPlayer({ name: 'Chiara', avatarId: 'joy' })
    const p4 = engine.joinPlayer({ name: 'Dario', avatarId: 'wow' })
    if (!p1.ok || !p2.ok || !p3.ok || !p4.ok) throw new Error('join failed')

    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk1', expectedRevision: 1, action: 'skip' }) // draw->intro
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk2', expectedRevision: 1, action: 'skip' }) // intro->open Q1

    // In 'open', extendReveal10 NON è disponibile!
    expect(engine.getAdminSnapshot()!.actions).not.toContain('extendReveal10')
    const badExt = engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'bad-ext',
      expectedRevision: 1,
      action: 'extendReveal10',
    })
    expect(badExt.ok).toBe(false)

    // Q1: sala divisa (2 giusti, 2 sbagliati) -> reveal drammatico = 11s!
    const open1 = engine.getTvSnapshot()!
    engine.handleAnswer(p1.playerId, { kind: 'answer', game: 'higher', sessionId: sid, roundId: open1.roundId!, stepId: open1.stepId!, commandId: 'a1', payload: { pick: correct0 } })
    engine.handleAnswer(p2.playerId, { kind: 'answer', game: 'higher', sessionId: sid, roundId: open1.roundId!, stepId: open1.stepId!, commandId: 'a2', payload: { pick: correct0 } })
    engine.handleAnswer(p3.playerId, { kind: 'answer', game: 'higher', sessionId: sid, roundId: open1.roundId!, stepId: open1.stepId!, commandId: 'a3', payload: { pick: wrong0 } })
    engine.handleAnswer(p4.playerId, { kind: 'answer', game: 'higher', sessionId: sid, roundId: open1.roundId!, stepId: open1.stepId!, commandId: 'a4', payload: { pick: wrong0 } })

    const locked = engine.getTvSnapshot()!
    expect(locked.phase).toBe('locked')
    expect((locked.closesAtMs ?? 0) - fakeNow).toBe(1700)
    expect(locked.board).toMatchObject({reveal:null,lockedPicks:{[p1.playerId]:correct0,[p3.playerId]:wrong0}})
    expect(JSON.stringify(locked)).not.toMatch(/correctPick|valueB|winnerPlayerIds/)
    expect(locked.players.every(p=>p.points===0 && p.lastDelta===0)).toBe(true)
    expect(engine.getPlayerSnapshot(p1.playerId)!.lastOutcome).toBeNull()
    expect(engine.getAdminSnapshot()!.actions).not.toContain('extendReveal10')
    expect(db.listLedger(sid)).toHaveLength(0)
    engine.handleAdminControl({kind:'admin',sessionId:sid,commandId:'lock1',expectedRevision:locked.revision,action:'skip'})
    const rev1 = engine.getTvSnapshot()!
    expect(rev1.phase).toBe('reveal')
    expect((rev1.closesAtMs ?? 0) - fakeNow).toBe(4_800)
    expect(engine.getAdminSnapshot()!.actions).toContain('extendReveal10')

    // Verifica compagni con stessa scelta sul telefono (Alice vede Bruno, Chiara vede Dario)
    const aliceOut = engine.getPlayerSnapshot(p1.playerId)!.lastOutcome!
    const chiaraOut = engine.getPlayerSnapshot(p3.playerId)!.lastOutcome!
    expect(aliceOut.status).toBe('correct')
    expect(aliceOut.peers?.map((p) => p.name)).toEqual(['Bruno'])
    expect(aliceOut.peersTotalCount).toBe(1)
    expect(chiaraOut.status).toBe('wrong')
    expect(chiaraOut.peers?.map((p) => p.name)).toEqual(['Dario'])

    // Regia preme "Altri 10 s" -> aggiunge 10.000 ms (idempotente su commandId)
    fakeNow += 2_000
    const ext1 = engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'ext-rev-1',
      expectedRevision: rev1.revision,
      action: 'extendReveal10',
    })
    expect(ext1.ok).toBe(true)
    expect((engine.getTvSnapshot()!.closesAtMs ?? 0) - fakeNow).toBe(12_800)

    // Pausa e ripresa in reveal: zero doppio accredito!
    const ledgerBeforePause = db.listLedger(sid).length
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'p-rev', expectedRevision: 1, action: 'pause' })
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'r-rev', expectedRevision: 1, action: 'resume' })
    expect(db.listLedger(sid).length).toBe(ledgerBeforePause)

    // Q2: tutti indovinano (unanimità) -> 8s
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'adv-q2', expectedRevision: 1, action: 'skip' })
    const open2 = engine.getTvSnapshot()!
    expect(open2.phase).toBe('open')
    for (const [idx, pl] of [p1, p2, p3, p4].entries()) {
      engine.handleAnswer(pl.playerId, {
        kind: 'answer',
        game: 'higher',
        sessionId: sid,
        roundId: open2.roundId!,
        stepId: open2.stepId!,
        commandId: `q2-${idx}`,
        payload: { pick: correct1 },
      })
    }
    expect(engine.getTvSnapshot()!.phase).toBe('locked')
    expect(engine.getPlayerSnapshot(p1.playerId)!.lastOutcome).toBeNull()
    engine.handleAdminControl({kind:'admin',sessionId:sid,commandId:'lock2',expectedRevision:engine.getTvSnapshot()!.revision,action:'skip'})
    const rev2 = engine.getTvSnapshot()!
    expect(rev2.phase).toBe('reveal')
    expect((rev2.closesAtMs ?? 0) - fakeNow).toBe(8_000)

    // Classifica -> 8s!
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'adv-std', expectedRevision: 1, action: 'skip' })
    const std = engine.getTvSnapshot()!
    expect(std.phase).toBe('standings')
    expect((std.closesAtMs ?? 0) - fakeNow).toBe(8_000)
    expect(engine.getAdminSnapshot()!.actions).toContain('extendReveal10')

    // Passa a Hot Take (voto anonimo): verifica ZERO associazione nomi/compagni!
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-t1', expectedRevision: 1, action: 'skip' }) // standings->draw(takes)
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-t2', expectedRevision: 1, action: 'skip' }) // draw->intro
    engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-t3', expectedRevision: 1, action: 'skip' }) // intro->open(vote)
    const takesVote = engine.getTvSnapshot()!
    expect(takesVote.game).toBe('takes')
    for (const [idx, pl] of [p1, p2, p3, p4].entries()) {
      engine.handleAnswer(pl.playerId, {
        kind: 'answer',
        game: 'takes',
        sessionId: sid,
        roundId: takesVote.roundId!,
        stepId: takesVote.stepId!,
        commandId: `tv-${idx}`,
        payload: { vote: idx < 2 },
      })
    }
    const takesEst = engine.getTvSnapshot()!
    for (const [idx, pl] of [p1, p2, p3, p4].entries()) {
      engine.handleAnswer(pl.playerId, {
        kind: 'answer',
        game: 'takes',
        sessionId: sid,
        roundId: takesEst.roundId!,
        stepId: takesEst.stepId!,
        commandId: `te-${idx}`,
        payload: { percent: 50 },
      })
    }
    const takesOut = engine.getPlayerSnapshot(p1.playerId)!.lastOutcome!
    expect(takesOut.game).toBe('takes')
    expect(takesOut.peers).toEqual([])
    expect(takesOut.peersTotalCount).toBe(0)
    expect(takesOut.choiceLabel).toBe('Stima 50%')

    // Riavvio server: il riepilogo personale resta intatto dopo riconnessione!
    engine.dispose()
    db.close()

    const db2 = new BottoDatabase(dbPath)
    const engine2 = new GameEngine({ db: db2, lanUrl: 'http://127.0.0.1:3000', qrSvg: '<svg/>' })
    const restoredOut = engine2.getPlayerSnapshot(p1.playerId)!.lastOutcome!
    expect(restoredOut.choiceLabel).toBe('Stima 50%')
    expect(restoredOut.peers).toEqual([])
    engine2.dispose()
    db2.close()
  })
})
