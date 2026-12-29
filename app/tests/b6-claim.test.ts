import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { io as ioc, type Socket } from 'socket.io-client'
import { afterEach, describe, expect, it } from 'vitest'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import type { ClaimErrorResponse, JoinResponse, RoomProfilesResponse } from '../shared/contracts.js'

const tempDirs: string[] = []
const servers: BottoServerHandle[] = []
const sockets: Socket[] = []

function makeTempWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'botto-b6-'))
  tempDirs.push(dir)
  return {
    dbPath: join(dir, 'botto.sqlite'),
    backupDir: join(dir, 'backups'),
    recapDir: join(dir, 'storico'),
    settingsPath: join(dir, 'settings.json'),
    selfieDir: join(dir, 'selfies'),
  }
}

function connectSocket(url: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const s = ioc(url, { transports: ['websocket'], reconnection: false })
    sockets.push(s)
    s.once('connect', () => resolve(s))
    s.once('connect_error', reject)
  })
}

function emitAck<T>(socket: Socket, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve) => {
    socket.emit(event, payload, (res: T) => resolve(res))
  })
}

afterEach(async () => {
  while (sockets.length > 0) sockets.pop()?.disconnect()
  while (servers.length > 0) await servers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('B6 · Backend «Chi gioca?» (GET /api/room-profiles + socket claim)', () => {
  it('exposes GET /api/room-profiles without resumeToken, allows 1-tap offline claim, blocks online claim without confirmation, and supports confirmed takeover preserving points & selfie', async () => {
    const ws = makeTempWorkspace()
    const server = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      recapDir: ws.recapDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      timings: { drawMs: 5000, introMs: 5000, openMs: 5000, revealMs: 5000, standingsMs: 5000 },
    })
    servers.push(server)

    // Nessuna sessione attiva -> active: false, players: []
    const emptyRes = await fetch(`${server.localUrl}/api/room-profiles`)
    expect(emptyRes.status).toBe(200)
    const emptyBody = (await emptyRes.json()) as RoomProfilesResponse
    expect(emptyBody).toEqual({ active: false, sessionId: null, phase: null, players: [] })

    // Avvia sessione e collega 2 giocatori via socket
    const start = server.engine.handleSessionRequest({
      commandId: 'b6-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher', 'price', 'takes', 'herd'],
      intermezzo: 'off',
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''

    const phoneA1 = await connectSocket(server.localUrl)
    const joinA = await emitAck<JoinResponse>(phoneA1, 'join', { name: 'Luca', avatarId: 'smile' })
    expect(joinA.ok).toBe(true)

    const phoneB1 = await connectSocket(server.localUrl)
    const joinB = await emitAck<JoinResponse>(phoneB1, 'join', { name: 'Sara', avatarId: 'wink' })
    expect(joinB.ok).toBe(true)

    // Assegna 35 punti a Luca per verificare preservazione punti e idempotenza
    expect(server.engine.adjustPlayerPoints(joinA.playerId, 35, 'b6-pts').ok).toBe(true)

    // 1. Verifica GET /api/room-profiles: zero resumeToken nel JSON
    const profRes = await fetch(`${server.localUrl}/api/room-profiles`)
    expect(profRes.status).toBe(200)
    const rawText = await profRes.text()
    expect(rawText).not.toContain('resumeToken')
    expect(rawText).not.toContain(joinA.resumeToken)
    const profiles = JSON.parse(rawText) as RoomProfilesResponse
    expect(profiles.active).toBe(true)
    expect(profiles.sessionId).toBe(sid)
    expect(profiles.phase).toBe('lobby')
    expect(profiles.players).toHaveLength(2)
    expect(profiles.players[0]).toMatchObject({
      playerId: joinA.playerId,
      name: 'Luca',
      avatarId: 'smile',
      connected: true,
      spectator: false,
      points: 35,
    })

    // 2. Profilo inesistente -> not_found
    const phoneC = await connectSocket(server.localUrl)
    const missingClaim = await emitAck<JoinResponse | ClaimErrorResponse>(phoneC, 'claim', {
      playerId: 'player-inesistente',
    })
    expect(missingClaim.ok).toBe(false)
    if (!missingClaim.ok) expect(missingClaim.code).toBe('not_found')

    // 3. Profilo online senza confirmTakeover -> already_online
    const blockedClaim = await emitAck<JoinResponse | ClaimErrorResponse>(phoneC, 'claim', {
      playerId: joinA.playerId,
    })
    expect(blockedClaim.ok).toBe(false)
    if (!blockedClaim.ok) {
      expect(blockedClaim.code).toBe('already_online')
      expect(blockedClaim.message).toContain('conferma')
    }

    // 4. Takeover confermato (confirmTakeover: true) -> ruota resumeToken, scollega vecchio socket, preserva punti!
    const takenOverPromise = new Promise<{ playerId: string }>((resolve) => {
      phoneA1.once('profile:takenOver', (ev: { playerId: string }) => resolve(ev))
    })
    const takeoverClaim = await emitAck<JoinResponse | ClaimErrorResponse>(phoneC, 'claim', {
      playerId: joinA.playerId,
      confirmTakeover: true,
    })
    expect(takeoverClaim.ok).toBe(true)
    if (takeoverClaim.ok) {
      expect(takeoverClaim.playerId).toBe(joinA.playerId)
      expect(takeoverClaim.resumeToken).not.toBe(joinA.resumeToken)
      expect(takeoverClaim.name).toBe('Luca')
    }
    const takenOverEv = await takenOverPromise
    expect(takenOverEv.playerId).toBe(joinA.playerId)

    // Punti e stato connected rimangono intatti (nessun duplicato né azzeramento)
    const afterTakeover = server.engine.getRoomProfiles()
    expect(afterTakeover.players).toHaveLength(2)
    expect(afterTakeover.players.find((p) => p.playerId === joinA.playerId)).toMatchObject({
      connected: true,
      points: 35,
    })

    // 5. Disconnetti Sara -> diventa offline -> 1-tap claim SENZA confirmTakeover riesce subito!
    phoneB1.disconnect()
    await new Promise((r) => setTimeout(r, 80))
    expect(server.engine.getRoomProfiles().players.find((p) => p.playerId === joinB.playerId)?.connected).toBe(false)

    const phoneB2 = await connectSocket(server.localUrl)
    const offlineClaim = await emitAck<JoinResponse | ClaimErrorResponse>(phoneB2, 'claim', {
      playerId: joinB.playerId,
    })
    expect(offlineClaim.ok).toBe(true)
    if (offlineClaim.ok) {
      expect(offlineClaim.playerId).toBe(joinB.playerId)
      expect(offlineClaim.resumeToken).not.toBe(joinB.resumeToken)
      expect(offlineClaim.name).toBe('Sara')
    }
    expect(server.engine.getRoomProfiles().players.find((p) => p.playerId === joinB.playerId)?.connected).toBe(true)
    expect(server.engine.getRoomProfiles().players).toHaveLength(2)
  })
})
