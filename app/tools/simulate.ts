import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { io, type Socket } from 'socket.io-client'
import { createBottoServer } from '../server/app.js'
import type { SongQuestionPrivate } from '../games/song/server.js'
import type { JoinResponse, PairResponse, PlayableId, Receipt, Snapshot } from '../shared/contracts.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>
type PlayerSnapshot = Extract<Snapshot, { role: 'player' }>

function parsePlayersArg(): number {
  const idx = process.argv.indexOf('--players')
  if (idx !== -1 && process.argv[idx + 1]) {
    const n = Number.parseInt(process.argv[idx + 1]!, 10)
    if (Number.isFinite(n) && n >= 2 && n <= 30) return n
  }
  return 3
}

function makeTinyJpegDataUrl(): string {
  const buf = Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9])
  return `data:image/jpeg;base64,${buf.toString('base64')}`
}

async function runPartyPass(params: {
  playerCount: number
  partyGames: PlayableId[]
  intermezzo: 'bandSlot' | 'chests' | 'off'
  songFailAudio?: boolean
}): Promise<{ playedGames: string[]; playedIntermezzo: string | null; endSnap: TvSnapshot }> {
  const simTmpDir = mkdtempSync(join(tmpdir(), 'botto-sim-song-'))
  const simAudioPath = join(simTmpDir, 'clip-sim-01.mp3')
  writeFileSync(simAudioPath, Buffer.from('SIM-MP3-DEMO-BYTES'))
  const songCatalog: SongQuestionPrivate[] = [
    {
      id: 'song-sim-demo-01',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      clipId: 'clip-sim-01',
      audioPath: simAudioPath,
      title: 'Canzone Demo Simulazione',
      artist: 'Artista Demo',
      aliases: ['Canzone Demo'],
    },
  ]
  const server = await createBottoServer({
    port: 0,
    dbPath: ':memory:',
    contentProviders: {
      song: () => songCatalog,
    },
    timings: {
      drawMs: 40,
      introMs: 40,
      openMs: 4000,
      higherOpenMs: 4000,
      takesVoteMs: 4000,
      takesEstimateMs: 4000,
      herdOpenMs: 4000,
      herdLockMergeMs: 60,
      songPrepareMs: 2000,
      songListenMs: 4000,
      songInviteMs: 4000,
      songPerformMs: 4000,
      songVoteMs: 4000,
      huesClueMs: 4000,
      huesGuessMs: 4000,
      cupsPeekMs: 40,
      cupsShuffleMsOverride: 40,
      cupsPickMs: 4000,
      yearOpenMs: 4000,
      rollUploadMs: 4000,
      rollVoteMs: 4000,
      sketchTurnMs: 4000,
      sketchDiscussMs: 50,
      sketchVoteMs: 4000,
      ageFirstMs: 4000,
      ageClueMs: 4000,
      framesStepMs: 4000,
      chestsChooseMs: 4000,
      bandScratchMs: 4000,
      bandPullMs: 4000,
      bandSpinMs: 60,
      revealMs: 60,
      standingsMs: 60,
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

    const startRes = server.engine.handleSessionRequest({
      commandId: `sim-start-${params.intermezzo}`,
      action: 'start',
      mode: { kind: 'party' },
      partyGames: params.partyGames,
      intermezzo: params.intermezzo,
      questionCount: 1,
    })
    if (!startRes.ok) throw new Error(`Avvio sessione fallito: ${startRes.message}`)
    const sid = startRes.sessionId

    const players: { sock: Socket; join: JoinResponse }[] = []
    for (let i = 0; i < params.playerCount; i += 1) {
      const sock = io(baseUrl, { transports: ['websocket'] })
      await new Promise<void>((r) => sock.once('connect', r))
      const join = await new Promise<JoinResponse>((resolve) => {
        sock.emit('join', { name: `Giocatore ${i + 1}`, avatarId: 'smile' }, resolve)
      })
      if (!join.ok) throw new Error(`Join fallito per giocatore ${i + 1}`)
      players.push({ sock, join })
    }

    const rollUp = await fetch(`${baseUrl}/api/roll/photo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dataUrl: makeTinyJpegDataUrl() }),
    })
    const rollJson = (await rollUp.json()) as { ok: true; url: string }
    const simRollPhotoUrl = rollJson.url

    let latestTv: TvSnapshot | null = null
    tvSocket.on('snapshot', (snap: TvSnapshot | null) => {
      if (snap) latestTv = snap
    })

    adminSocket.emit('admin', {
      kind: 'admin',
      sessionId: sid,
      commandId: 'sim-start-round',
      expectedRevision: 1,
      action: 'startRound',
    })

    const playedGames = new Set<string>()
    let playedIntermezzo: string | null = null
    const handledSteps = new Set<string>()
    let cmdSeq = 0
    const startedAt = Date.now()

    while (Date.now() - startedAt < 30_000) {
      const tv = (latestTv ?? server.engine.getTvSnapshot()) as TvSnapshot | null
      if (!tv) {
        await new Promise((r) => setTimeout(r, 15))
        continue
      }
      if (tv.phase === 'end') break
      if (tv.game) {
        if (tv.game === 'cards') playedIntermezzo = params.intermezzo
        else playedGames.add(tv.game)
      }

      const stepKey = `${tv.game}|${tv.roundId}|${tv.stepId}|${tv.stepName}`
      if (tv.phase === 'open' && tv.game && tv.roundId && tv.stepId && !handledSteps.has(stepKey)) {
        handledSteps.add(stepKey)

        // Segnale audio TV per Indovina la canzone (sia caso OK sia caso audio mancante!)
        if (tv.game === 'song' && tv.stepName === 'prepare') {
          tvSocket.emit('tv:audio', {
            sessionId: sid,
            roundId: tv.roundId,
            status: params.songFailAudio ? 'failed' : 'started',
          })
          await new Promise((r) => setTimeout(r, 25))
          continue
        }

        const emissions: Promise<void>[] = []
        for (let i = 0; i < players.length; i += 1) {
          const p = players[i]!
          const ps = server.engine.getPlayerSnapshot(p.join.playerId)
          if (!ps || ps.answered) continue

          let payload: unknown = null
          switch (ps.prompt.kind) {
            case 'money':
              payload = { cents: 3500 + i * 250 }
              break
            case 'buttons': {
              const choice = ps.prompt.choices[i % ps.prompt.choices.length]
              if (tv.game === 'higher' && choice) payload = { pick: choice.id }
              else if (tv.game === 'takes') payload = { vote: i % 3 !== 0 }
              else if (tv.game === 'cups' && choice) payload = { slot: Number(choice.id) }
              else if (tv.game === 'song') {
                if (tv.stepName === 'invite') payload = { sing: true }
                else if (tv.stepName === 'perform') payload = { finished: true }
                else if (tv.stepName === 'vote') payload = { good: i % 4 !== 0 }
              }
              break
            }
            case 'percent':
              payload = { percent: 45 + (i % 6) * 8 }
              break
            case 'text':
              if (tv.game === 'song') {
                // Giocatore 0 invia il titolo demo corretto per completare ascolto -> canto -> voto
                const demoTitle = songCatalog[0]?.title ?? 'Azzurro'
                if (i === 0) payload = { title: demoTitle }
              } else {
                payload = { word: i % 2 === 0 ? 'Margherita' : 'Diavola' }
              }
              break
            case 'clue':
              payload = { clueReady: true }
              break
            case 'grid':
              payload = { row: i % 6, col: (i + 2) % 6 }
              break
            case 'cards':
              payload = { slot: 1 }
              break
            case 'bandScratch':
              if (!ps.prompt.revealed) payload = { bandAction: 'reveal' }
              break
            case 'bandSpin':
              if (ps.prompt.canSpin) payload = { bandAction: 'spin' }
              break
            case 'year':
              payload = { year: 2002 + (i % 10) }
              break
            case 'rollUpload':
              payload = i % 5 === 0 ? { pass: true } : { photoUrl: simRollPhotoUrl }
              break
            case 'rollVote':
              if (ps.prompt.choices.length > 0) {
                payload = { votePhotoNumber: ps.prompt.choices[i % ps.prompt.choices.length]!.photoNumber }
              }
              break
            case 'sketchDraw':
              payload = { points: [{ x: 0.1 + (i % 4) * 0.1, y: 0.2 }, { x: 0.8, y: 0.7 }] }
              break
            case 'sketchVote':
              if (ps.prompt.candidates.length > 0) {
                payload = { accusePlayerId: ps.prompt.candidates[i % ps.prompt.candidates.length]! }
              }
              break
            case 'ageDial':
              payload = { bandIndex: 3 + (i % 3), step: ps.prompt.stepName }
              break
            case 'framesGuess':
              payload = { title: i === 0 ? 'Il faro di carta' : 'Tentativo simulato', step: ps.prompt.stepName }
              break
            default:
              break
          }

          if (payload !== null) {
            emissions.push(
              new Promise<void>((resolve, reject) => {
                p.sock.emit(
                  'answer',
                  {
                    kind: 'answer',
                    game: tv.game,
                    sessionId: sid,
                    roundId: tv.roundId,
                    stepId: tv.stepId,
                    commandId: `sim-${++cmdSeq}`,
                    payload,
                  },
                  (receipt: Receipt) => {
                    if (!receipt.ok && receipt.code !== 'stale' && receipt.code !== 'closed') {
                      reject(new Error(`Ricevuta fallita (${tv.game}) per ${p.join.name}: ${receipt.code}`))
                    } else {
                      resolve()
                    }
                  },
                )
              }),
            )
          }
        }
        await Promise.all(emissions)
      }

      await new Promise((r) => setTimeout(r, 15))
    }

    const endSnap = server.engine.getTvSnapshot()
    if (!endSnap || endSnap.phase !== 'end') {
      throw new Error(`Simulazione non terminata in tempo (fase: ${endSnap?.phase}, gioco: ${endSnap?.game})`)
    }

    tvSocket.disconnect()
    adminSocket.disconnect()
    for (const p of players) p.sock.disconnect()

    return {
      playedGames: [...playedGames].sort(),
      playedIntermezzo,
      endSnap,
    }
  } finally {
    await server.close()
    rmSync(simTmpDir, { recursive: true, force: true })
  }
}

async function main(): Promise<void> {
  const playerCount = parsePlayersArg()
  const isFullParty = process.argv.includes('--party') || playerCount >= 10
  console.log(
    `[simulate] Avvio simulazione ${isFullParty ? 'completa (12 giochi + 2 intermezzi + song audio KO)' : 'Il prezzo giusto'} con ${playerCount} giocatori...`,
  )

  if (!isFullParty) {
    const res = await runPartyPass({
      playerCount,
      partyGames: ['price'],
      intermezzo: 'off',
    })
    console.log('[simulate] Classifica finale:')
    for (const p of res.endSnap.players) {
      console.log(`  ${p.rank}°  ${p.name.padEnd(14)} ${p.points} pt`)
    }
    return
  }

  // Pass 1: Tutti i 12 giochi giocabili (incluso song completo: ascolto -> titolo -> canto -> voto) + bandSlot
  const all12: PlayableId[] = [
    'higher',
    'price',
    'takes',
    'herd',
    'hues',
    'cups',
    'song',
    'year',
    'roll',
    'sketch',
    'age',
    'frames',
  ]
  const pass1 = await runPartyPass({
    playerCount,
    partyGames: all12,
    intermezzo: 'bandSlot',
  })

  // Pass 2: Secondo intermezzo ('chests') + caso song con audio mancante (annullamento pulito senza penalità)
  const pass2 = await runPartyPass({
    playerCount: Math.min(playerCount, 6),
    partyGames: ['higher', 'song', 'price'],
    intermezzo: 'chests',
    songFailAudio: true,
  })

  if (pass1.playedGames.length !== 12) {
    throw new Error(`Copertura giochi incompleta: attesi 12, giocati ${pass1.playedGames.length} (${pass1.playedGames.join(', ')})`)
  }
  if (pass1.playedIntermezzo !== 'bandSlot' || pass2.playedIntermezzo !== 'chests') {
    throw new Error(`Intermezzi non coperti entrambi: ${pass1.playedIntermezzo}, ${pass2.playedIntermezzo}`)
  }

  console.log(
    `[simulate] Copertura verificata: 12/12 giochi (${pass1.playedGames.join(', ')}) + 2/2 intermezzi (bandSlot, chests) + song audio KO!`,
  )
  console.log(`[simulate] Classifica finale (${playerCount} giocatori):`)
  for (const p of pass1.endSnap.players) {
    console.log(`  ${String(p.rank).padStart(2)}°  ${p.name.padEnd(14)} ${p.points} pt`)
  }
}

main().catch((err) => {
  console.error('[simulate] ERRORE:', err)
  process.exit(1)
})
