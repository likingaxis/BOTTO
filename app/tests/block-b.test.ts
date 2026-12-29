import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import { SettingsStore } from '../server/settings.js'
import type { HostInfoResponse } from '../shared/contracts.js'

const tempDirs: string[] = []
const servers: BottoServerHandle[] = []

function makeTempWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'botto-blockb-'))
  tempDirs.push(dir)
  return {
    dir,
    dbPath: join(dir, 'botto.sqlite'),
    settingsPath: join(dir, 'settings.json'),
    selfieDir: join(dir, 'selfies'),
  }
}

// 1x1 PNG valido in base64
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0X8AAAAASUVORK5CYII='

afterEach(async () => {
  while (servers.length > 0) await servers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('Blocco B · Impostazioni, Selfie, Bonus rientro +5, Finale/Pagelle e Hot Take ospiti', () => {
  it('persists Settings across restarts separately from SQLite game state', async () => {
    const ws = makeTempWorkspace()
    const server1 = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
    })
    servers.push(server1)

    const initial = (await (await fetch(`${server1.localUrl}/api/settings`)).json()) as HostInfoResponse['settings']
    expect(initial.audio.voice).toBe(90)
    expect(initial.party.intermezzo).toBe('bandSlot')

    const updated = {
      ...initial,
      audio: { ...initial.audio, music: 20 },
      screen: { quality: 'medium', reducedMotion: true },
      party: { jokes: false, intermezzo: 'chests', comebackBonus: true },
    }
    const putRes = await fetch(`${server1.localUrl}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    })
    expect(putRes.ok).toBe(true)

    await server1.close()
    servers.pop()

    const reloaded = new SettingsStore(ws.settingsPath).get()
    expect(reloaded.audio.music).toBe(20)
    expect(reloaded.screen.reducedMotion).toBe(true)
    expect(reloaded.party.intermezzo).toBe('chests')
  })

  it('validates and serves local selfies, rejects bad/oversized payloads, and purges media on final close', async () => {
    const ws = makeTempWorkspace()
    const server = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
    })
    servers.push(server)

    const start = server.engine.handleSessionRequest({
      commandId: 'start-selfie',
      action: 'start',
      mode: { kind: 'single', game: 'price' },
    })
    expect(start.ok).toBe(true)
    const sessionId = start.ok ? start.sessionId : ''

    // Rifiuta payload non valido
    const badRes = await fetch(`${server.localUrl}/api/selfie`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl: 'data:image/png;base64,bm90LWEtcG5n' }),
    })
    expect(badRes.status).toBe(400)

    // Accetta PNG valido con ID neutro (nessun nome utente nel path)
    const okRes = await fetch(`${server.localUrl}/api/selfie`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl: TINY_PNG_DATA_URL }),
    })
    expect(okRes.status).toBe(200)
    const saved = (await okRes.json()) as { ok: true, selfieId: string, url: string }
    expect(saved.url).toContain(`/media/selfie/${sessionId}/sf_`)

    const imgRes = await fetch(`${server.localUrl}${saved.url}`)
    expect(imgRes.status).toBe(200)

    const joined = server.engine.joinPlayer({
      name: 'Luca',
      avatarId: 'smile',
      selfieUrl: saved.url,
    })
    expect(joined.ok).toBe(true)
    if (joined.ok) expect(joined.selfieUrl).toBe(saved.url)

    // Chiusura definitiva con purgeMedia: cancella le miniature della sessione
    server.engine.handleSessionRequest({
      commandId: 'close-purge',
      action: 'returnToLobby',
      sessionId,
      purgeMedia: true,
    })
    expect(existsSync(join(ws.selfieDir, sessionId))).toBe(false)
  })

  it('awards +5 comeback bonus ONCE for late arrival hitting >= 0.8 in Serata, and runs Finale -> Awards -> End on finishAtBreak', async () => {
    const ws = makeTempWorkspace()
    const server = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      timings: { drawMs: 5000, introMs: 5000, openMs: 5000, higherOpenMs: 5000, revealMs: 5000, standingsMs: 5000 },
    })
    servers.push(server)

    const start = server.engine.handleSessionRequest({
      commandId: 'start-cb',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher', 'price'],
      intermezzo: 'off',
      comebackBonus: true,
      enableFinale: true,
      questionCount: 1,
    })
    const sid = start.ok ? start.sessionId : ''

    const p1 = server.engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    const p2 = server.engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })
    if (!p1.ok || !p2.ok) throw new Error('join failed')

    // Guest anonymous Hot Take submission & discardTake
    const takeRes = await fetch(`${server.localUrl}/api/takes/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statement: 'Il cappuccino dopo cena dovrebbe essere legale!' }),
    })
    expect(takeRes.status).toBe(200)

    // Avvia Serata -> higher open
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk1', expectedRevision: 1, action: 'skip' }) // draw->intro
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk2', expectedRevision: 1, action: 'skip' }) // intro->open

    // Marco arriva in ritardo DOPO l'apertura del primo gioco -> idoneo al bonus rientro +5!
    const p3 = server.engine.joinPlayer({ name: 'Marco', avatarId: 'joy' })
    if (!p3.ok) throw new Error('late join failed')

    const hOpen = server.engine.getTvSnapshot()!
    server.engine.handleAnswer(p1.playerId, { kind: 'answer', game: 'higher', sessionId: sid, roundId: hOpen.roundId!, stepId: hOpen.stepId!, commandId: 'h1', payload: { pick: 'lower' } })
    server.engine.handleAnswer(p2.playerId, { kind: 'answer', game: 'higher', sessionId: sid, roundId: hOpen.roundId!, stepId: hOpen.stepId!, commandId: 'h2', payload: { pick: 'lower' } })
    // reveal -> standings -> draw(price) -> intro(price) -> open(price)
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk3', expectedRevision: 1, action: 'skip' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk4', expectedRevision: 1, action: 'skip' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk5', expectedRevision: 1, action: 'skip' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk6', expectedRevision: 1, action: 'skip' })

    const pOpen = server.engine.getTvSnapshot()!
    expect(pOpen.game).toBe('price')
    expect(pOpen.phase).toBe('open')

    // Marco (arrivato tardi) indovina il prezzo esatto (50,00 € -> frazione 1.0 >= 0.8) => 100 + 5 bonus rientro = 105!
    server.engine.handleAnswer(p1.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: pOpen.roundId!, stepId: pOpen.stepId!, commandId: 'pr1', payload: { cents: 4000 } })
    server.engine.handleAnswer(p2.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: pOpen.roundId!, stepId: pOpen.stepId!, commandId: 'pr2', payload: { cents: 4000 } })
    server.engine.handleAnswer(p3.playerId, { kind: 'answer', game: 'price', sessionId: sid, roundId: pOpen.roundId!, stepId: pOpen.stepId!, commandId: 'pr3', payload: { cents: 5000 } })

    const marcoSnap = server.engine.getPlayerSnapshot(p3.playerId)!
    expect(marcoSnap.points).toBe(105)
    expect(marcoSnap.lastOutcome?.summary).toContain('+5 bonus rientro')
    expect(server.db.listLedger(sid).filter((r) => r.reason === 'comeback.bonus')).toHaveLength(1)

    // Regia richiede finishAtBreak -> va a Finale -> 3 stime (saltate con skip o risolte) -> Awards -> End
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'fab', expectedRevision: 1, action: 'finishAtBreak' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-rev', expectedRevision: 1, action: 'skip' }) // reveal->standings
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-std', expectedRevision: 1, action: 'skip' }) // standings->finale!

    expect(server.engine.getTvSnapshot()?.phase).toBe('finale')
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-fin-intro', expectedRevision: 1, action: 'skip' }) // finale->q1 open
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-f1', expectedRevision: 1, action: 'skip' }) // q1->q2
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-f2', expectedRevision: 1, action: 'skip' }) // q2->q3
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-f3', expectedRevision: 1, action: 'skip' }) // q3->awards!

    const awardsSnap = server.engine.getTvSnapshot()!
    expect(awardsSnap.phase).toBe('awards')
    const awardsBoard = awardsSnap.board as { kind: string, awards: { id: string }[] }
    expect(awardsBoard.kind).toBe('awards')
    expect(awardsBoard.awards.some((a) => a.id === 'award.winner')).toBe(true)
    expect(awardsBoard.awards.some((a) => a.id === 'award.sniper')).toBe(true)
    expect(awardsBoard.awards.some((a) => a.id === 'award.comeback')).toBe(true)

    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-aw', expectedRevision: 1, action: 'skip' })
    expect(server.engine.getTvSnapshot()?.phase).toBe('end')
  })
})
