import { io, type Socket } from 'socket.io-client'
import { createBottoServer } from '../server/app.js'
import type { JoinResponse, PairResponse, Receipt, Snapshot } from '../shared/contracts.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>

function parsePlayersArg(): number {
  const idx = process.argv.indexOf('--players')
  if (idx !== -1 && process.argv[idx + 1]) {
    const n = Number.parseInt(process.argv[idx + 1]!, 10)
    if (Number.isFinite(n) && n >= 2 && n <= 30) return n
  }
  return 3
}

function waitForTv(socket: Socket, predicate: (snap: TvSnapshot) => boolean, timeoutMs = 10000): Promise<TvSnapshot> {
  return new Promise((res, rej) => {
    const timer = setTimeout(() => {
      socket.off('snapshot', handler)
      rej(new Error('Timeout in attesa snapshot TV'))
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

async function main(): Promise<void> {
  const playerCount = parsePlayersArg()
  const isFullParty = process.argv.includes('--party') || playerCount >= 10
  console.log(
    `[simulate] Avvio simulazione ${isFullParty ? 'Serata multi-gioco' : 'Il prezzo giusto'} con ${playerCount} giocatori...`,
  )

  const server = await createBottoServer({
    port: 0,
    dbPath: ':memory:',
    timings: {
      drawMs: 80,
      introMs: 80,
      openMs: 3000,
      higherOpenMs: 3000,
      takesVoteMs: 3000,
      takesEstimateMs: 3000,
      herdOpenMs: 3000,
      herdLockMergeMs: 120,
      huesClueMs: 3000,
      huesGuessMs: 3000,
      cupsPeekMs: 80,
      cupsShuffleMsOverride: 80,
      cupsPickMs: 3000,
      bandScratchMs: 3000,
      bandPullMs: 3000,
      bandSpinMs: 120,
      revealMs: 120,
      standingsMs: 120,
      tvDisconnectGraceMs: 5000,
    },
  })

  try {
    const baseUrl = server.localUrl
    const tvSocket = io(baseUrl, { transports: ['websocket'] })
    const adminSocket = io(baseUrl, { transports: ['websocket'] })

    await Promise.all([
      new Promise<void>((r) => tvSocket.once('connect', r)),
      new Promise<void>((r) => adminSocket.once('connect', r)),
    ])
    tvSocket.emit('tv:subscribe')

    const pairRes = await new Promise<PairResponse>((resolve) => {
      adminSocket.emit('pair', { code: server.pairingCode }, resolve)
    })
    if (!pairRes.ok) throw new Error('Pairing regia fallito')

    const startRes = isFullParty
      ? server.engine.handleSessionRequest({
          commandId: 'sim-start',
          action: 'start',
          mode: { kind: 'party' },
          partyGames: ['higher', 'price', 'takes', 'herd', 'hues', 'cups'],
          intermezzo: 'bandSlot',
          questionCount: 1,
        })
      : server.engine.handleSessionRequest({
          commandId: 'sim-start',
          action: 'start',
          mode: { kind: 'single', game: 'price' },
          questionCount: 1,
        })
    if (!startRes.ok) throw new Error('Avvio sessione fallito')

    const players: { sock: Socket, join: JoinResponse }[] = []
    for (let i = 0; i < playerCount; i += 1) {
      const sock = io(baseUrl, { transports: ['websocket'] })
      await new Promise<void>((r) => sock.once('connect', r))
      const join = await new Promise<JoinResponse>((resolve) => {
        sock.emit('join', { name: `Giocatore ${i + 1}`, avatarId: 'smile' }, resolve)
      })
      if (!join.ok) throw new Error(`Join fallito per giocatore ${i + 1}`)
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
                  sessionId: startRes.sessionId,
                  roundId: snap.roundId,
                  stepId: snap.stepId,
                  commandId: `sim-${game}-${snap.stepId}-${idx}`,
                  payload: payloadFn(idx),
                },
                (receipt: Receipt) => {
                  if (!receipt.ok) reject(new Error(`Ricevuta fallita (${game}) per ${p.join.name}: ${receipt.code}`))
                  else resolve()
                },
              )
            }),
        ),
      )
    }

    if (!isFullParty) {
      const openP = waitForTv(tvSocket, (s) => s.phase === 'open')
      const endP = waitForTv(tvSocket, (s) => s.phase === 'end')
      adminSocket.emit('admin', {
        kind: 'admin',
        sessionId: startRes.sessionId,
        commandId: 'sim-start-round',
        expectedRevision: 1,
        action: 'startRound',
      })
      const openSnap = await openP
      const estimates = [5000, 4000, 6000]
      await sendAll(openSnap, 'price', (idx) => ({ cents: estimates[idx] ?? 3000 + idx * 500 }))
      const endSnap = await endP
      console.log('[simulate] Classifica finale:')
      for (const p of endSnap.players) {
        console.log(`  ${p.rank}°  ${p.name.padEnd(14)} ${p.points} pt`)
      }
    } else {
      const higherP = waitForTv(tvSocket, (s) => s.game === 'higher' && s.phase === 'open')
      adminSocket.emit('admin', {
        kind: 'admin',
        sessionId: startRes.sessionId,
        commandId: 'sim-start-round',
        expectedRevision: 1,
        action: 'startRound',
      })

      const higherSnap = await higherP
      const priceP = waitForTv(tvSocket, (s) => s.game === 'price' && s.phase === 'open')
      await sendAll(higherSnap, 'higher', (i) => ({ pick: i % 2 === 0 ? 'lower' : 'higher' }))

      const priceSnap = await priceP
      const bandScratchP = waitForTv(tvSocket, (s) => s.game === 'cards' && s.phase === 'open' && s.stepName === 'scratch')
      await sendAll(priceSnap, 'price', (i) => ({ cents: 3500 + i * 250 }))

      const bandScratch = await bandScratchP
      const bandPullP = waitForTv(tvSocket, (s) => s.game === 'cards' && s.phase === 'open' && s.stepName === 'pull')
      await sendAll(bandScratch, 'cards', () => ({ bandAction: 'reveal' }))

      const bandPull = await bandPullP
      const spinnerId = (bandPull.board as { spinnerId: string }).spinnerId
      const spinner = players.find((p) => p.join.playerId === spinnerId)!
      const takesVoteP = waitForTv(tvSocket, (s) => s.game === 'takes' && s.phase === 'open' && s.stepName === 'vote')
      spinner.sock.emit('answer', {
        kind: 'answer',
        game: 'cards',
        sessionId: startRes.sessionId,
        roundId: bandPull.roundId,
        stepId: bandPull.stepId,
        commandId: 'sim-spin',
        payload: { bandAction: 'spin' },
      })

      const takesVote = await takesVoteP
      const takesEstP = waitForTv(tvSocket, (s) => s.game === 'takes' && s.phase === 'open' && s.stepName === 'estimate')
      await sendAll(takesVote, 'takes', (i) => ({ vote: i % 3 !== 0 }))

      const takesEst = await takesEstP
      const herdP = waitForTv(tvSocket, (s) => s.game === 'herd' && s.phase === 'open')
      await sendAll(takesEst, 'takes', (i) => ({ percent: 45 + (i % 6) * 8 }))

      const herdSnap = await herdP
      const huesClueP = waitForTv(tvSocket, (s) => s.game === 'hues' && s.phase === 'open' && s.stepName === 'clue')
      await sendAll(herdSnap, 'herd', (i) => ({ word: i % 2 === 0 ? 'Margherita' : 'Diavola' }))

      const huesClue = await huesClueP
      const clueGiverId = (huesClue.board as { clueGiverId: string }).clueGiverId
      const clueGiver = players.find((p) => p.join.playerId === clueGiverId)!
      const huesGuessP = waitForTv(tvSocket, (s) => s.game === 'hues' && s.phase === 'open' && s.stepName === 'guess')
      clueGiver.sock.emit('answer', {
        kind: 'answer',
        game: 'hues',
        sessionId: startRes.sessionId,
        roundId: huesClue.roundId,
        stepId: huesClue.stepId,
        commandId: 'sim-hues-clue',
        payload: { clueReady: true },
      })

      const huesGuess = await huesGuessP
      const cupsPickP = waitForTv(tvSocket, (s) => s.game === 'cups' && s.phase === 'open' && s.stepName === 'pick')
      await Promise.all(
        players
          .filter((p) => p.join.playerId !== clueGiverId)
          .map(
            (p, idx) =>
              new Promise<void>((resolve, reject) => {
                p.sock.emit(
                  'answer',
                  {
                    kind: 'answer',
                    game: 'hues',
                    sessionId: startRes.sessionId,
                    roundId: huesGuess.roundId,
                    stepId: huesGuess.stepId,
                    commandId: `sim-hues-guess-${idx}`,
                    payload: { row: idx % 6, col: (idx + 2) % 6 },
                  },
                  (receipt: Receipt) => {
                    if (!receipt.ok) reject(new Error(`Ricevuta fallita (hues) per ${p.join.name}: ${receipt.code}`))
                    else resolve()
                  },
                )
              }),
          ),
      )

      const cupsPick = await cupsPickP
      const cupCount = (cupsPick.board as { cupCount: number }).cupCount
      const endP = waitForTv(tvSocket, (s) => s.phase === 'end')
      await sendAll(cupsPick, 'cups', (i) => ({ slot: i % cupCount }))

      const endSnap = await endP
      console.log(`[simulate] Serata completata con ${playerCount} giocatori! Classifica finale:`)
      for (const p of endSnap.players) {
        console.log(`  ${String(p.rank).padStart(2)}°  ${p.name.padEnd(14)} ${p.points} pt`)
      }
    }

    tvSocket.disconnect()
    adminSocket.disconnect()
    for (const p of players) p.sock.disconnect()
  } finally {
    await server.close()
  }
}

main().catch((err) => {
  console.error('[simulate] ERRORE:', err)
  process.exit(1)
})
