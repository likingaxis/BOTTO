import { mkdtempSync, rmSync, readdirSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { io, type Socket } from 'socket.io-client'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import type {
  HostInfoResponse,
  JoinResponse,
  PairResponse,
  Receipt,
  Snapshot,
} from '../shared/contracts.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>
type PlayerSnapshot = Extract<Snapshot, { role: 'player' }>
type AdminSnapshot = Extract<Snapshot, { role: 'admin' }>

const openSockets: Socket[] = []
const tempDirs: string[] = []
const runningServers: BottoServerHandle[] = []

function makeTempDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-t01-'))
  tempDirs.push(dir)
  return join(dir, 'botto.sqlite')
}

async function connectSocket(url: string): Promise<Socket> {
  const sock = io(url, { transports: ['websocket'], reconnection: false })
  openSockets.push(sock)
  await new Promise<void>((res, rej) => {
    sock.once('connect', () => res())
    sock.once('connect_error', rej)
  })
  return sock
}

function waitForSnapshot<T extends Snapshot>(
  socket: Socket,
  predicate: (snap: T) => boolean,
  timeoutMs = 5000,
): Promise<T> {
  return new Promise<T>((res, rej) => {
    const timer = setTimeout(() => {
      socket.off('snapshot', handler)
      rej(new Error('Timeout in attesa dello snapshot atteso'))
    }, timeoutMs)

    const handler = (snap: T | null) => {
      if (snap && predicate(snap)) {
        clearTimeout(timer)
        socket.off('snapshot', handler)
        res(snap)
      }
    }
    socket.on('snapshot', handler)
  })
}

async function joinClient(url: string, name: string, resumeToken?: string) {
  const socket = await connectSocket(url)
  const join = await new Promise<JoinResponse>((res) => {
    socket.emit('join', { name, avatarId: 'smile', resumeToken }, res)
  })
  expect(join.ok).toBe(true)
  return { socket, join }
}

async function pairAdminClient(url: string, code: string) {
  const socket = await connectSocket(url)
  const pair = await new Promise<PairResponse>((res) => {
    socket.emit('pair', { code }, res)
  })
  expect(pair.ok).toBe(true)
  return { socket, pair }
}

async function startBootServer(dbPath: string, timings?: Partial<NonNullable<Parameters<typeof createBottoServer>[0]>['timings']>) {
  const server = await createBottoServer({
    port: 0,
    dbPath,
    pairingCode: '123456',
    timings: {
      drawMs: 80,
      introMs: 80,
      openMs: 1200,
      revealMs: 300,
      standingsMs: 300,
      tvDisconnectGraceMs: 5000,
      ...timings,
    },
  })
  runningServers.push(server)
  return server
}

afterEach(async () => {
  while (openSockets.length > 0) {
    openSockets.pop()?.disconnect()
  }
  while (runningServers.length > 0) {
    const s = runningServers.pop()
    if (s) {
      try {
        await s.close()
      } catch {
        // Server già chiuso nel test (es. riavvio)
      }
    }
  }
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()
    if (d) rmSync(d, { recursive: true, force: true })
  }
})

describe('T01 criteri d’uscita (01–07) e navigazione sezione 1', () => {
  it('Prova 01 + 02: 50 €, stime 50,00 / 40 / 60 → 100 / 80 / 80 con parità reale e zero leak prima del reveal', async () => {
    const server = await startBootServer(makeTempDb())
    const tv = await connectSocket(server.localUrl)
    tv.emit('tv:subscribe')
    const { socket: admin } = await pairAdminClient(server.localUrl, server.pairingCode)

    // Prima apertura senza salvataggio
    const hostInfo = (await (await fetch(`${server.localUrl}/api/host-info`)).json()) as HostInfoResponse
    expect(hostInfo.resumableParty).toBeNull()

    const startRes = server.engine.handleSessionRequest({
      commandId: 'cmd-start-01',
      action: 'start',
      mode: { kind: 'single', game: 'price' },
      questionCount: 1,
    })
    expect(startRes.ok).toBe(true)
    const sessionId = startRes.ok ? startRes.sessionId : ''

    // Controllo con 1 solo partecipante: startRound deve essere respinto
    const p1 = await joinClient(server.localUrl, 'Luca')
    const rejectOne = await new Promise<Receipt>((res) => {
      admin.emit(
        'admin',
        { kind: 'admin', sessionId, commandId: 'start-too-early', expectedRevision: 1, action: 'startRound' },
        res,
      )
    })
    expect(rejectOne.ok).toBe(false)

    const p2 = await joinClient(server.localUrl, 'Giulia')
    const p3 = await joinClient(server.localUrl, 'Marco')

    const openTvPromise = waitForSnapshot<TvSnapshot>(tv, (s) => s.phase === 'open')
    const openP1Promise = waitForSnapshot<PlayerSnapshot>(p1.socket, (s) => s.phase === 'open')
    const openAdminPromise = waitForSnapshot<AdminSnapshot>(admin, (s) => s.phase === 'open')

    // Doppio tocco su Avvia (stesso commandId -> idempotente)
    const startRound1 = await new Promise<Receipt>((res) => {
      admin.emit(
        'admin',
        { kind: 'admin', sessionId, commandId: 'start-round-1', expectedRevision: 4, action: 'startRound' },
        res,
      )
    })
    const startRoundDup = await new Promise<Receipt>((res) => {
      admin.emit(
        'admin',
        { kind: 'admin', sessionId, commandId: 'start-round-1', expectedRevision: 4, action: 'startRound' },
        res,
      )
    })
    expect(startRound1.ok).toBe(true)
    expect(startRoundDup).toEqual(startRound1)

    const [openTv, openP1, openAdmin] = await Promise.all([openTvPromise, openP1Promise, openAdminPromise])

    // Prova 02: nessun prezzo (5000), nessuna fonte rivelatrice, nessun codice regia in TV o player prima del reveal
    expect(JSON.stringify(openTv)).not.toContain('5000')
    expect(JSON.stringify(openTv)).not.toContain(server.pairingCode)
    expect(JSON.stringify(openP1)).not.toContain('5000')
    expect(JSON.stringify(openAdmin)).not.toContain('5000')

    // Invia prima risposta (p1 = 50,00 €) e verifica che p2 NON veda la stima di p1 prima della chiusura
    const p2UpdatePromise = waitForSnapshot<PlayerSnapshot>(p2.socket, (s) => s.revision > openP1.revision)
    const r1 = await new Promise<Receipt>((res) => {
      p1.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'ans-p1',
          payload: { cents: 5000 },
        },
        res,
      )
    })
    expect(r1.ok).toBe(true)

    const p2AfterP1 = await p2UpdatePromise
    expect(JSON.stringify(p2AfterP1)).not.toContain('5000')

    const endTvPromise = waitForSnapshot<TvSnapshot>(tv, (s) => s.phase === 'end')

    const r2 = await new Promise<Receipt>((res) => {
      p2.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'ans-p2',
          payload: { cents: 4000 },
        },
        res,
      )
    })
    const r3 = await new Promise<Receipt>((res) => {
      p3.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'ans-p3',
          payload: { cents: 6000 },
        },
        res,
      )
    })
    expect(r2.ok).toBe(true)
    expect(r3.ok).toBe(true)

    const endSnap = await endTvPromise
    const byName = new Map(endSnap.players.map((p) => [p.name, p]))
    expect(byName.get('Luca')?.points).toBe(100)
    expect(byName.get('Luca')?.rank).toBe(1)
    expect(byName.get('Giulia')?.points).toBe(80)
    expect(byName.get('Giulia')?.rank).toBe(2)
    expect(byName.get('Marco')?.points).toBe(80)
    expect(byName.get('Marco')?.rank).toBe(2)
  })

  it('Prova 03: ritrasmissione comando accettato restituisce la stessa ricevuta; secondo ID distinto respinto; un solo accredito', async () => {
    const server = await startBootServer(makeTempDb(), { openMs: 2500 })
    const tv = await connectSocket(server.localUrl)
    tv.emit('tv:subscribe')
    const { socket: admin } = await pairAdminClient(server.localUrl, server.pairingCode)

    const startRes = server.engine.handleSessionRequest({
      commandId: 'cmd-start-03',
      action: 'start',
      mode: { kind: 'single', game: 'price' },
      questionCount: 1,
    })
    const sessionId = startRes.ok ? startRes.sessionId : ''
    const p1 = await joinClient(server.localUrl, 'Luca')
    const p2 = await joinClient(server.localUrl, 'Giulia')

    const openTvPromise = waitForSnapshot<TvSnapshot>(tv, (s) => s.phase === 'open')
    admin.emit('admin', {
      kind: 'admin',
      sessionId,
      commandId: 'start-r3',
      expectedRevision: 1,
      action: 'startRound',
    })
    const openTv = await openTvPromise

    const firstReceipt = await new Promise<Receipt>((res) => {
      p1.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'same-cmd-1',
          payload: { cents: 5000 },
        },
        res,
      )
    })
    expect(firstReceipt.ok).toBe(true)

    // Ritrasmissione dello STESSO commandId
    const replayReceipt = await new Promise<Receipt>((res) => {
      p1.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'same-cmd-1',
          payload: { cents: 5000 },
        },
        res,
      )
    })
    expect(replayReceipt).toEqual(firstReceipt)

    // Secondo invio con ID distinto per la stessa stima
    const secondReceipt = await new Promise<Receipt>((res) => {
      p1.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'distinct-cmd-2',
          payload: { cents: 4500 },
        },
        res,
      )
    })
    expect(secondReceipt.ok).toBe(false)
    if (!secondReceipt.ok) {
      expect(secondReceipt.code).toBe('already_answered')
    }

    const revealPromise = waitForSnapshot<TvSnapshot>(tv, (s) => s.phase === 'reveal')
    p2.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId,
      roundId: openTv.roundId!,
      stepId: openTv.stepId!,
      commandId: 'p2-cmd',
      payload: { cents: 4000 },
    })
    await revealPromise

    const ledgerP1 = server.db.listLedger(sessionId).filter((row) => row.player_id === p1.join.playerId)
    expect(ledgerP1).toHaveLength(1)
    expect(ledgerP1[0]?.points).toBe(100)
  })

  it('Prova 04: disconnessione e riconnessione prima della scadenza + giocatore assente non blocca il timer', async () => {
    const server = await startBootServer(makeTempDb(), { openMs: 700, revealMs: 250, standingsMs: 250 })
    const tv = await connectSocket(server.localUrl)
    tv.emit('tv:subscribe')
    const { socket: admin } = await pairAdminClient(server.localUrl, server.pairingCode)

    const startRes = server.engine.handleSessionRequest({
      commandId: 'cmd-start-04',
      action: 'start',
      mode: { kind: 'single', game: 'price' },
      questionCount: 1,
    })
    const sessionId = startRes.ok ? startRes.sessionId : ''

    const p1 = await joinClient(server.localUrl, 'Luca')
    const p2 = await joinClient(server.localUrl, 'Giulia') // resterà assente (nessuna risposta)

    const openTvPromise = waitForSnapshot<TvSnapshot>(tv, (s) => s.phase === 'open')
    admin.emit('admin', {
      kind: 'admin',
      sessionId,
      commandId: 'start-r4',
      expectedRevision: 1,
      action: 'startRound',
    })
    const openTv = await openTvPromise

    // p1 invia e poi si scollega subito
    const r1 = await new Promise<Receipt>((res) => {
      p1.socket.emit(
        'answer',
        {
          kind: 'answer',
          game: 'price',
          sessionId,
          roundId: openTv.roundId!,
          stepId: openTv.stepId!,
          commandId: 'p1-before-drop',
          payload: { cents: 5000 },
        },
        res,
      )
    })
    expect(r1.ok).toBe(true)
    p1.socket.disconnect()

    // p1 si ricollega prima della scadenza con il suo resumeToken
    const p1Reconnected = await connectSocket(server.localUrl)
    const snapAfterRejoin = waitForSnapshot<PlayerSnapshot>(p1Reconnected, (s) => s.playerId === p1.join.playerId)
    const rejoinRes = await new Promise<JoinResponse>((res) => {
      p1Reconnected.emit(
        'join',
        { name: 'Luca', avatarId: 'smile', resumeToken: p1.join.resumeToken },
        res,
      )
    })
    expect(rejoinRes.ok).toBe(true)
    expect(rejoinRes.playerId).toBe(p1.join.playerId)

    const rejoinedSnap = await snapAfterRejoin
    expect(rejoinedSnap.playerName).toBe('Luca')
    expect(rejoinedSnap.answered).toBe(true)

    // p2 non risponde mai: il timer deve scadere ugualmente e risolvere la domanda
    const endSnap = await waitForSnapshot<TvSnapshot>(tv, (s) => s.phase === 'end', 4000)
    const luca = endSnap.players.find((p) => p.playerId === p1.join.playerId)
    const giulia = endSnap.players.find((p) => p.playerId === p2.join.playerId)
    expect(luca?.points).toBe(100)
    expect(giulia?.points).toBe(0)
  })

  it('Prova 05: pausa conserva il tempo, ripresa conclude e riavvio server dopo accredito riapre in pausa senza doppi punti', async () => {
    const dbPath = makeTempDb()
    const server1 = await startBootServer(dbPath, { openMs: 1200, revealMs: 800, standingsMs: 300 })
    const tv1 = await connectSocket(server1.localUrl)
    tv1.emit('tv:subscribe')
    const { socket: admin1 } = await pairAdminClient(server1.localUrl, server1.pairingCode)

    const startRes = server1.engine.handleSessionRequest({
      commandId: 'cmd-start-05',
      action: 'start',
      mode: { kind: 'party' },
      questionCount: 1,
    })
    const sessionId = startRes.ok ? startRes.sessionId : ''
    const p1 = await joinClient(server1.localUrl, 'Luca')
    const p2 = await joinClient(server1.localUrl, 'Giulia')

    const openTvPromise = waitForSnapshot<TvSnapshot>(tv1, (s) => s.phase === 'open')
    admin1.emit('admin', {
      kind: 'admin',
      sessionId,
      commandId: 'start-r5',
      expectedRevision: 1,
      action: 'startRound',
    })
    const openTv = await openTvPromise

    // Metti in pausa subito
    const pausedPromise = waitForSnapshot<TvSnapshot>(tv1, (s) => s.paused === true)
    const pauseReceipt = await new Promise<Receipt>((res) => {
      admin1.emit(
        'admin',
        { kind: 'admin', sessionId, commandId: 'pause-1', expectedRevision: openTv.revision, action: 'pause' },
        res,
      )
    })
    expect(pauseReceipt.ok).toBe(true)
    const pausedSnap = await pausedPromise
    const savedRemaining = pausedSnap.remainingMs ?? 0
    expect(savedRemaining).toBeGreaterThan(200)

    // Attendi oltre metà del tempo e verifica che sia ancora in open + paused con tempo conservato
    await new Promise((r) => setTimeout(r, 400))
    const stillPaused = server1.engine.getTvSnapshot()
    expect(stillPaused?.paused).toBe(true)
    expect(stillPaused?.phase).toBe('open')
    expect(stillPaused?.remainingMs).toBe(savedRemaining)

    // Riprendi
    const resumedPromise = waitForSnapshot<TvSnapshot>(tv1, (s) => s.paused === false)
    admin1.emit('admin', {
      kind: 'admin',
      sessionId,
      commandId: 'resume-1',
      expectedRevision: pausedSnap.revision,
      action: 'resume',
    })
    await resumedPromise

    // Entrambi rispondono -> passa a reveal con accredito già scritto in SQLite
    const revealPromise = waitForSnapshot<TvSnapshot>(tv1, (s) => s.phase === 'reveal')
    p1.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId,
      roundId: openTv.roundId!,
      stepId: openTv.stepId!,
      commandId: 'p1-5',
      payload: { cents: 5000 },
    })
    p2.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId,
      roundId: openTv.roundId!,
      stepId: openTv.stepId!,
      commandId: 'p2-5',
      payload: { cents: 4000 },
    })
    await revealPromise

    // Riavvio completo del server sullo stesso file SQLite!
    tv1.disconnect()
    admin1.disconnect()
    p1.socket.disconnect()
    p2.socket.disconnect()
    await server1.close()

    const server2 = await startBootServer(dbPath, { revealMs: 250, standingsMs: 250 })
    const restored = server2.engine.getTvSnapshot()
    expect(restored).not.toBeNull()
    expect(restored?.sessionId).toBe(sessionId)
    expect(restored?.phase).toBe('reveal')
    expect(restored?.paused).toBe(true)

    const hostAfterBoot = (await (await fetch(`${server2.localUrl}/api/host-info`)).json()) as HostInfoResponse
    expect(hostAfterBoot.resumableParty?.sessionId).toBe(sessionId)

    // Riprendi e porta fino a end: nessun doppio accredito!
    const tv2 = await connectSocket(server2.localUrl)
    tv2.emit('tv:subscribe')
    const { socket: admin2 } = await pairAdminClient(server2.localUrl, server2.pairingCode)
    const endPromise = waitForSnapshot<TvSnapshot>(tv2, (s) => s.phase === 'end', 4000)

    admin2.emit('admin', {
      kind: 'admin',
      sessionId,
      commandId: 'resume-after-boot',
      expectedRevision: restored!.revision,
      action: 'resume',
    })
    const endSnap = await endPromise

    expect(endSnap.players.find((p) => p.name === 'Luca')?.points).toBe(100)
    expect(endSnap.players.find((p) => p.name === 'Giulia')?.points).toBe(80)
    expect(server2.db.listLedger(sessionId)).toHaveLength(2)
  })

  it('Prova 06: partita singola + rivincita con punti azzerati mantengono intatta la serata salvata', async () => {
    const server = await startBootServer(makeTempDb(), { openMs: 2000, revealMs: 150, standingsMs: 150 })
    const tv = await connectSocket(server.localUrl)
    tv.emit('tv:subscribe')
    const { socket: admin } = await pairAdminClient(server.localUrl, server.pairingCode)

    // 1. Avvia Serata, gioca e accredita punti, poi sospendi in reveal/standings
    const partyStart = server.engine.handleSessionRequest({
      commandId: 'start-party-06',
      action: 'start',
      mode: { kind: 'party' },
      questionCount: 2,
    })
    const partyId = partyStart.ok ? partyStart.sessionId : ''
    const lp1 = await joinClient(server.localUrl, 'Luca')
    const lp2 = await joinClient(server.localUrl, 'Giulia')

    const partyOpenP = waitForSnapshot<TvSnapshot>(tv, (s) => s.sessionId === partyId && s.phase === 'open')
    admin.emit('admin', {
      kind: 'admin',
      sessionId: partyId,
      commandId: 'party-go',
      expectedRevision: 1,
      action: 'startRound',
    })
    const partyOpen = await partyOpenP

    const partyRevealP = waitForSnapshot<TvSnapshot>(tv, (s) => s.sessionId === partyId && s.phase === 'reveal')
    lp1.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId: partyId,
      roundId: partyOpen.roundId!,
      stepId: partyOpen.stepId!,
      commandId: 'party-a1',
      payload: { cents: 5000 },
    })
    lp2.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId: partyId,
      roundId: partyOpen.roundId!,
      stepId: partyOpen.stepId!,
      commandId: 'party-a2',
      payload: { cents: 4000 },
    })
    await partyRevealP
    // Congela la serata prima che finisca aprendo una partita singola
    const partyPointsBeforeSingle = server.engine.getTvSnapshot()!.players.map((p) => [p.name, p.points])
    expect(partyPointsBeforeSingle).toEqual([
      ['Luca', 50],
      ['Giulia', 40],
    ])

    // 2. Avvia Un gioco solo (ID distinto)
    const singleStart = server.engine.handleSessionRequest({
      commandId: 'start-single-06',
      action: 'start',
      mode: { kind: 'single', game: 'price' },
      questionCount: 1,
    })
    expect(singleStart.ok).toBe(true)
    const singleId = singleStart.ok ? singleStart.sessionId : ''
    expect(singleId).not.toBe(partyId)

    const sp1 = await joinClient(server.localUrl, 'Luca')
    const sp2 = await joinClient(server.localUrl, 'Giulia')
    const singleOpenP = waitForSnapshot<TvSnapshot>(tv, (s) => s.sessionId === singleId && s.phase === 'open')
    admin.emit('admin', {
      kind: 'admin',
      sessionId: singleId,
      commandId: 'single-go',
      expectedRevision: 1,
      action: 'startRound',
    })
    const singleOpen = await singleOpenP

    const singleEndP = waitForSnapshot<TvSnapshot>(tv, (s) => s.sessionId === singleId && s.phase === 'end')
    sp1.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId: singleId,
      roundId: singleOpen.roundId!,
      stepId: singleOpen.stepId!,
      commandId: 'single-a1',
      payload: { cents: 5000 },
    })
    sp2.socket.emit('answer', {
      kind: 'answer',
      game: 'price',
      sessionId: singleId,
      roundId: singleOpen.roundId!,
      stepId: singleOpen.stepId!,
      commandId: 'single-a2',
      payload: { cents: 5000 },
    })
    const singleEnd = await singleEndP
    expect(singleEnd.players.every((p) => p.points === 100)).toBe(true)

    // 3. Rivincita: ID distinto, stessi profili, punti azzerati
    const rematchRes = server.engine.handleSessionRequest({
      commandId: 'rematch-06',
      action: 'rematch',
      sessionId: singleId,
    })
    expect(rematchRes.ok).toBe(true)
    const rematchId = rematchRes.ok ? rematchRes.sessionId : ''
    expect(rematchId).not.toBe(singleId)
    expect(rematchId).not.toBe(partyId)
    const rematchSnap = server.engine.getTvSnapshot()!
    expect(rematchSnap.players).toHaveLength(2)
    expect(rematchSnap.players.every((p) => p.points === 0)).toBe(true)

    // 4. Riapri la serata salvata: ID e punteggi originali intatti, in pausa
    const resumeRes = server.engine.handleSessionRequest({
      commandId: 'resume-party-06',
      action: 'resumeSession',
      sessionId: partyId,
    })
    expect(resumeRes.ok).toBe(true)
    const resumedParty = server.engine.getTvSnapshot()!
    expect(resumedParty.sessionId).toBe(partyId)
    expect(resumedParty.paused).toBe(true)
    expect(resumedParty.players.find((p) => p.name === 'Luca')?.points).toBe(50)
    expect(resumedParty.players.find((p) => p.name === 'Giulia')?.points).toBe(40)
  })

  it('Prova 07 (build & offline): QR locale senza token e bundle statico privo di CDN esterne o soluzioni', async () => {
    const server = await startBootServer(makeTempDb())
    const hostInfo = (await (await fetch(`${server.localUrl}/api/host-info`)).json()) as HostInfoResponse
    expect(hostInfo.qrSvg).toContain('<svg')
    expect(hostInfo.qrSvg).not.toContain(server.pairingCode)
    expect(hostInfo.lanUrl).toMatch(/^http:\/\/\d+\.\d+\.\d+\.\d+:\d+$/)

    const distDir = resolve(process.cwd(), 'dist/public')
    if (existsSync(distDir)) {
      const files: string[] = []
      const walk = (dir: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = join(dir, entry.name)
          if (entry.isDirectory()) walk(full)
          else files.push(full)
        }
      }
      walk(distDir)

      for (const file of files) {
        const content = readFileSync(file, 'utf8')
        expect(content).not.toContain('fonts.googleapis.com')
        expect(content).not.toContain('cdn.jsdelivr.net')
        expect(content).not.toContain('unpkg.com')
        expect(content).not.toContain('price-demo-lamp')
      }
    }
  })
})
