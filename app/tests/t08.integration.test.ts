import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import { loadRealAgePack, loadRealFramesPack } from '../server/content-loader.js'
import type { HostInfoResponse } from '../shared/contracts.js'

const tempDirs: string[] = []
const servers: BottoServerHandle[] = []

function makeTempWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'botto-t08-int-'))
  tempDirs.push(dir)
  return {
    dbPath: join(dir, 'botto.sqlite'),
    backupDir: join(dir, 'backups'),
    recapDir: join(dir, 'storico'),
    settingsPath: join(dir, 'settings.json'),
    selfieDir: join(dir, 'selfies'),
    rollMediaDir: join(dir, 'roll-media'),
  }
}

function makeTinyJpegDataUrl(): string {
  const buf = Buffer.from([
    0xff, 0xd8,
    0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // APP1 EXIF
    0xff, 0xda, 0x00, 0x02, 0x11, 0x22,
    0xff, 0xd9,
  ])
  return `data:image/jpeg;base64,${buf.toString('base64')}`
}

afterEach(async () => {
  while (servers.length > 0) await servers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('T08 · Integrazione backend, media e retrocompatibilità SQLite (year, roll, sketch, age, frames)', () => {
  it('exposes all 12 playable games, serves /api/roll/photo + /media/roll + /media/age + /media/frames, and completes a 5-expansion party with 4 players', async () => {
    const ws = makeTempWorkspace()
    const server = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      recapDir: ws.recapDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      rollMediaDir: ws.rollMediaDir,
      useRealContent: true,
      timings: {
        drawMs: 5000,
        introMs: 5000,
        openMs: 5000,
        yearOpenMs: 5000,
        rollUploadMs: 5000,
        rollVoteMs: 5000,
        sketchTurnMs: 5000,
        sketchDiscussMs: 5000,
        sketchVoteMs: 5000,
        ageFirstMs: 5000,
        ageClueMs: 5000,
        framesStepMs: 5000,
        revealMs: 5000,
        standingsMs: 5000,
      },
    })
    servers.push(server)

    // 1. /api/host-info espone tutti i 12 giochi e le nuove diagnostiche T08
    const hostInfo = (await (await fetch(`${server.localUrl}/api/host-info`)).json()) as HostInfoResponse
    expect(hostInfo.availableGames.length).toBe(12)
    expect(hostInfo.diagnostics.yearQuestions).toBe(36)
    expect(hostInfo.diagnostics.rollPrompts).toBe(38)
    expect(hostInfo.diagnostics.sketchWords).toBe(128)
    expect(hostInfo.diagnostics.agePortraits).toBe(20)
    expect(hostInfo.diagnostics.framesWorks).toBe(4)

    // 2. Verifica /media/age/:assetId e /media/frames/:assetId (ID neutri, Cache-Control: no-store)
    const firstAge = loadRealAgePack()[0]!
    const ageRes = await fetch(`${server.localUrl}/media/age/${firstAge.assetId}`)
    expect(ageRes.status).toBe(200)
    expect(ageRes.headers.get('cache-control')).toBe('no-store')
    expect(ageRes.headers.get('content-type')).toMatch(/image\/jpeg/)

    const firstFrames = loadRealFramesPack()[0]!
    const frameRes = await fetch(`${server.localUrl}/media/frames/${firstFrames.assetIds[0]}`)
    expect(frameRes.status).toBe(200)
    expect(frameRes.headers.get('cache-control')).toBe('no-store')
    expect(frameRes.headers.get('content-type')).toMatch(/image\/jpeg/)

    // 3. Avvia Serata con tutte e 5 le espansioni T08 e 4 giocatori
    const start = server.engine.handleSessionRequest({
      commandId: 't08-party-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['year', 'roll', 'sketch', 'age', 'frames'],
      intermezzo: 'off',
      enableFinale: false,
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''

    const players = ['Alice', 'Bruno', 'Chiara', 'Dario'].map((name) => {
      const j = server.engine.joinPlayer({ name, avatarId: 'smile' })
      if (!j.ok) throw new Error('join failed')
      return j
    })

    // 4. Upload foto Rullino via POST /api/roll/photo + verifica GET /media/roll/:sid/:id
    const upRes = await fetch(`${server.localUrl}/api/roll/photo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dataUrl: makeTinyJpegDataUrl() }),
    })
    expect(upRes.status).toBe(200)
    const upJson = (await upRes.json()) as { ok: true; photoId: string; url: string }
    expect(upJson.ok).toBe(true)
    const rollPhotoRes = await fetch(`${server.localUrl}${upJson.url}`)
    expect(rollPhotoRes.status).toBe(200)
    expect(rollPhotoRes.headers.get('cache-control')).toBe('no-store')

    let cmdSeq = 0
    const admin = (action: 'startRound' | 'skip' | 'pause' | 'resume') =>
      server.engine.handleAdminControl({
        kind: 'admin',
        sessionId: sid,
        commandId: `t08-adm-${++cmdSeq}`,
        expectedRevision: 1,
        action,
      })

    admin('startRound')

    // Attraversa tutte e 5 le espansioni verificando prompts, pausa/ripresa, zero leak e completamento
    const seenGames = new Set<string>()
    for (let guard = 0; guard < 120; guard += 1) {
      const tv = server.engine.getTvSnapshot()!
      if (tv.phase === 'end') break
      if (tv.game) seenGames.add(tv.game)

      if (tv.phase === 'open' && tv.game && tv.roundId && tv.stepId) {
        // Verifica pausa e ripresa sul primo gioco
        if (seenGames.size === 1 && tv.stepName === 'estimate') {
          expect(admin('pause').ok).toBe(true)
          expect(server.engine.getTvSnapshot()?.paused).toBe(true)
          expect(admin('resume').ok).toBe(true)
        }

        for (const p of players) {
          const ps = server.engine.getPlayerSnapshot(p.playerId)!
          if (ps.prompt.kind === 'year') {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'year',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { year: 2010 },
            })
          } else if (ps.prompt.kind === 'rollUpload') {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'roll',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { photoUrl: upJson.url },
            })
          } else if (ps.prompt.kind === 'rollVote' && ps.prompt.choices.length > 0) {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'roll',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { votePhotoNumber: ps.prompt.choices[0]!.photoNumber },
            })
          } else if (ps.prompt.kind === 'sketchDraw') {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'sketch',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { points: [{ x: 0.1, y: 0.2 }, { x: 0.7, y: 0.8 }] },
            })
          } else if (ps.prompt.kind === 'sketchVote' && ps.prompt.candidates.length > 0) {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'sketch',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { accusePlayerId: ps.prompt.candidates[0]! },
            })
          } else if (ps.prompt.kind === 'ageDial') {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'age',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { bandIndex: 4, step: ps.prompt.stepName },
            })
          } else if (ps.prompt.kind === 'framesGuess') {
            server.engine.handleAnswer(p.playerId, {
              kind: 'answer',
              game: 'frames',
              sessionId: sid,
              roundId: tv.roundId,
              stepId: tv.stepId,
              commandId: `ans-${++cmdSeq}`,
              payload: { title: 'Tentativo qualsiasi', step: ps.prompt.stepName },
            })
          }
        }
        // Se ancora in open (es. sketch discuss o frame intermedio), avanza con skip
        if (server.engine.getTvSnapshot()?.phase === 'open' && server.engine.getTvSnapshot()?.stepId === tv.stepId) {
          admin('skip')
        }
      } else {
        admin('skip')
      }
    }

    expect(server.engine.getTvSnapshot()?.phase).toBe('end')
    expect([...seenGames].sort()).toEqual(['age', 'frames', 'roll', 'sketch', 'year'])

    // 5. returnToLobby con purgeMedia elimina anche le foto temporanee Rullino -> 404!
    const ret = server.engine.handleSessionRequest({
      commandId: 't08-purge',
      action: 'returnToLobby',
      sessionId: sid,
      purgeMedia: true,
    })
    expect(ret.ok).toBe(true)
    const afterPurge = await fetch(`${server.localUrl}${upJson.url}`)
    expect(afterPurge.status).toBe(404)
  })

  it('hydrates and resumes a legacy 7-game SQLite session (missing T08 queue fields) without errors', async () => {
    const ws = makeTempWorkspace()
    const srv1 = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      recapDir: ws.recapDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      rollMediaDir: ws.rollMediaDir,
    })
    servers.push(srv1)

    const start = srv1.engine.handleSessionRequest({
      commandId: 'legacy-7-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher', 'price'],
      intermezzo: 'off',
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''
    srv1.engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    srv1.engine.joinPlayer({ name: 'Sara', avatarId: 'wink' })

    // Simula un vecchio record SQLite a 7 giochi rimuovendo le chiavi *Queue T08 dal JSON salvato
    const row = srv1.db.getSession(sid)!
    const parsed = JSON.parse(row.state_json) as Record<string, unknown>
    delete parsed.yearQueue
    delete parsed.rollQueue
    delete parsed.sketchQueue
    delete parsed.ageQueue
    delete parsed.framesQueue
    srv1.db.upsertSession({ ...row, state_json: JSON.stringify(parsed) })
    await srv1.close()
    servers.pop()

    // Riavvia un nuovo server sullo stesso DB e riprende la vecchia partita -> deve ripristinarla senza errori!
    const srv2 = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      recapDir: ws.recapDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      rollMediaDir: ws.rollMediaDir,
    })
    servers.push(srv2)

    const resumed = srv2.engine.handleSessionRequest({
      commandId: 'legacy-7-resume',
      action: 'resumeSession',
      sessionId: sid,
    })
    expect(resumed.ok).toBe(true)
    expect(srv2.engine.getActiveSessionId()).toBe(sid)
    expect(srv2.engine.getTvSnapshot()?.players).toHaveLength(2)
  })
})
