import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { io, type Socket } from 'socket.io-client'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import type { JoinResponse, PairResponse, Receipt, Snapshot } from '../shared/contracts.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>

const openSockets: Socket[] = []
const tempDirs: string[] = []
const runningServers: BottoServerHandle[] = []

function makeTempDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-party-'))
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

function waitForTv(socket: Socket, predicate: (snap: TvSnapshot) => boolean, timeoutMs = 8000): Promise<TvSnapshot> {
  return new Promise((res, rej) => {
    const timer = setTimeout(() => {
      socket.off('snapshot', handler)
      rej(new Error('Timeout attesa snapshot TV'))
    }, timeoutMs)
    const handler = (snap: TvSnapshot | null) => {
      if (snap && predicate(snap)) {
        clearTimeout(timer)
        socket.off('snapshot', handler)
        res(snap)
      }
    }
    socket.on('snapshot', handler)
  })
}

afterEach(async () => {
  while (openSockets.length > 0) openSockets.pop()?.disconnect()
  while (runningServers.length > 0) await runningServers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('Serata completa multi-gioco (higher → price → bandSlot → takes → herd → end)', () => {
  it('completes a full multi-game party with 5 connected clients and atomic SQLite ledger', async () => {
    const server = await createBottoServer({
      port: 0,
      dbPath: makeTempDb(),
      pairingCode: '999888',
      timings: {
        drawMs: 40,
        introMs: 40,
        openMs: 3000,
        higherOpenMs: 3000,
        takesVoteMs: 3000,
        takesEstimateMs: 3000,
        herdOpenMs: 3000,
        herdLockMergeMs: 80,
        bandScratchMs: 3000,
        bandPullMs: 3000,
        bandSpinMs: 80,
        revealMs: 60,
        standingsMs: 60,
      },
    })
    runningServers.push(server)

    const tv = await connectSocket(server.localUrl)
    tv.emit('tv:subscribe')
    const admin = await connectSocket(server.localUrl)
    const pair = await new Promise<PairResponse>((r) => admin.emit('pair', { code: '999888' }, r))
    expect(pair.ok).toBe(true)

    const start = server.engine.handleSessionRequest({
      commandId: 'party-full-1',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher', 'price', 'takes', 'herd'],
      intermezzo: 'bandSlot',
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sessionId = start.ok ? start.sessionId : ''

    const players: { sock: Socket, join: JoinResponse }[] = []
    for (let i = 0; i < 5; i += 1) {
      const sock = await connectSocket(server.localUrl)
      const join = await new Promise<JoinResponse>((r) =>
        sock.emit('join', { name: `Ospite ${i + 1}`, avatarId: 'smile' }, r),
      )
      expect(join.ok).toBe(true)
      players.push({ sock, join })
    }

    const sendAll = async (snap: TvSnapshot, game: string, payloadFn: (idx: number) => unknown) => {
      await Promise.all(
        players.map(
          (p, idx) =>
            new Promise<void>((resolve, reject) => {
              p.sock.emit(
                'answer',
                {
                  kind: 'answer',
                  game,
                  sessionId,
                  roundId: snap.roundId,
                  stepId: snap.stepId,
                  commandId: `${game}-${snap.stepId}-${idx}`,
                  payload: payloadFn(idx),
                },
                (rec: Receipt) => {
                  if (!rec.ok) reject(new Error(`${game} failed for p${idx}: ${rec.code}`))
                  else resolve()
                },
              )
            }),
        ),
      )
    }

    // 1. Avvia Serata -> Alto o basso
    const higherOpenP = waitForTv(tv, (s) => s.game === 'higher' && s.phase === 'open')
    admin.emit('admin', { kind: 'admin', sessionId, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    const higherOpen = await higherOpenP

    const priceOpenP = waitForTv(tv, (s) => s.game === 'price' && s.phase === 'open')
    await sendAll(higherOpen, 'higher', (i) => ({ pick: i % 2 === 0 ? 'lower' : 'higher' }))

    // 2. Il prezzo giusto
    const priceOpen = await priceOpenP
    const bandScratchP = waitForTv(tv, (s) => s.game === 'cards' && s.phase === 'open' && s.stepName === 'scratch')
    await sendAll(priceOpen, 'price', (i) => ({ cents: 4000 + i * 500 }))

    // 3. Intermezzo La slot delle bande (scratch -> pull -> spin -> reveal)
    const bandScratch = await bandScratchP
    const bandPullP = waitForTv(tv, (s) => s.game === 'cards' && s.phase === 'open' && s.stepName === 'pull')
    await sendAll(bandScratch, 'cards', () => ({ bandAction: 'reveal' }))

    const bandPull = await bandPullP
    const spinnerId = (bandPull.board as { spinnerId: string }).spinnerId
    const spinner = players.find((p) => p.join.playerId === spinnerId)!
    const takesVoteP = waitForTv(tv, (s) => s.game === 'takes' && s.phase === 'open' && s.stepName === 'vote')
    spinner.sock.emit('answer', {
      kind: 'answer',
      game: 'cards',
      sessionId,
      roundId: bandPull.roundId,
      stepId: bandPull.stepId,
      commandId: 'spin-now',
      payload: { bandAction: 'spin' },
    })

    // 4. Hot Take Anonimi (step 1 vote -> step 2 estimate)
    const takesVote = await takesVoteP
    const takesEstP = waitForTv(tv, (s) => s.game === 'takes' && s.phase === 'open' && s.stepName === 'estimate')
    await sendAll(takesVote, 'takes', (i) => ({ vote: i < 3 }))

    const takesEst = await takesEstP
    const herdOpenP = waitForTv(tv, (s) => s.game === 'herd' && s.phase === 'open')
    await sendAll(takesEst, 'takes', (i) => ({ percent: 50 + i * 5 }))

    // 5. Mente alveare -> locked -> reveal -> standings -> end
    const herdOpen = await herdOpenP
    const endP = waitForTv(tv, (s) => s.phase === 'end')
    await sendAll(herdOpen, 'herd', (i) => ({ word: i < 3 ? 'Margherita' : 'Diavola' }))

    const endSnap = await endP
    expect(endSnap.phase).toBe('end')
    expect(endSnap.players).toHaveLength(5)
    expect(endSnap.players.some((p) => p.points > 100)).toBe(true)

    // Verifica presenza accrediti intermezzo nel ledger SQLite
    const ledger = server.db.listLedger(sessionId)
    expect(ledger.some((r) => r.reason === 'higher.round')).toBe(true)
    expect(ledger.some((r) => r.reason === 'price.round')).toBe(true)
    expect(ledger.some((r) => r.reason === 'intermezzo.bandSlot')).toBe(true)
    expect(ledger.some((r) => r.reason === 'takes.round')).toBe(true)
    expect(ledger.some((r) => r.reason === 'herd.round')).toBe(true)
  })
})
