// BOTTO! · Audit durate e rilevamento duplicati reali sugli ID contenuto del server (T10-A2)
// Misura tempi previsti, effettivi, pause, uscite anticipate, comandi Regia e distingue timer da discussione.
// Usa i veri ID contenuto dal server (getActiveContentId), MAI roundId e MAI falsi positivi sui multi-step.
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { BottoDatabase } from '../dist/server/server/db.js'
import { GameEngine, DEFAULT_TIMINGS } from '../dist/server/server/engine.js'
import { GAME_FIRST_INTRO_MS } from '../dist/server/server/engine-types.js'
import { createRealContentProviders } from '../dist/server/server/content-loader.js'

export const DEFAULT_7_GAMES = ['higher', 'price', 'takes', 'herd', 'hues', 'cups', 'song']
export const ALL_12_GAMES = [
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

/**
 * Rilevatore rigoroso di duplicati basato sui veri ID contenuto del server.
 * - Un secondo passo della stessa domanda (stesso roundId + stesso contentId) NON è un duplicato.
 * - Lo stesso contentId riproposto in un roundId diverso È un duplicato reale!
 */
export class ContentDuplicateTracker {
  constructor() {
    this.contentToRound = new Map()
    this.duplicates = []
  }

  record(game, roundId, contentId) {
    if (!contentId || !roundId) return false
    const key = `${game}:${contentId}`
    const prevRound = this.contentToRound.get(key)
    if (prevRound === undefined) {
      this.contentToRound.set(key, roundId)
      return false
    }
    if (prevRound === roundId) {
      // Nuovo passo della stessa domanda (es. takes vote->estimate, age first->clue, frames 1->2->3)
      return false
    }
    this.duplicates.push({ game, contentId, firstRoundId: prevRound, duplicateRoundId: roundId })
    return true
  }

  get uniqueCount() {
    return this.contentToRound.size
  }
}

export function runDurationAudit(label, options) {
  const {
    partyGames,
    partyLength = 'hour',
    questionCount = 4,
    maxExtensions = 0,
    playerCount = 15,
    answerRatio = 0.75,
    simulateDisconnects = true,
    simulatePause = true,
    simulateRestart = false,
  } = options

  const db = new BottoDatabase(':memory:')
  let fakeNow = 1_000_000
  const providers = createRealContentProviders()
  const makeEngine = () =>
    new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg></svg>',
      contentProviders: providers,
      now: () => fakeNow,
      drawsProvider: (n) => Array.from({ length: n }, (_, i) => ((i * 37 + 13) % 100) / 100),
    })

  let engine = makeEngine()
  const start = engine.handleSessionRequest({
    commandId: `bm-start-${label}`,
    action: 'start',
    mode: { kind: 'party' },
    partyGames,
    partyLength,
    intermezzo: 'bandSlot',
    enableFinale: true,
    questionCount,
  })
  if (!start.ok) throw new Error(`Start failed for ${label}: ${start.message}`)
  const sid = start.sessionId

  const players = []
  for (let i = 0; i < playerCount; i += 1) {
    const j = engine.joinPlayer({ name: `P${i + 1}`, avatarId: 'smile' })
    if (!j.ok) throw new Error('join failed')
    players.push(j.playerId)
  }

  let seq = 0
  let adminSkipCount = 0
  const adm = (action) => {
    if (action === 'skip') adminSkipCount += 1
    return engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: `bm-adm-${++seq}`,
      expectedRevision: 1,
      action,
    })
  }

  adm('startRound')

  let plannedMs = 0
  let timerMs = 0
  let discussionPauseMs = 0
  let earlyFinishCount = 0
  let extensionsApplied = 0
  let sawFinale = false
  let restarted = false
  let sawTutorialItem23 = false
  const tracker = new ContentDuplicateTracker()
  const gamesPlayed = new Set()
  const extrasPlayed = new Set()

  for (let guard = 0; guard < 15_000; guard += 1) {
    const tv = engine.getTvSnapshot()
    if (!tv || tv.phase === 'end') break

    // Simula uscita e rientro di 2 profili
    if (simulateDisconnects && players.length >= 4 && guard > 0 && guard % 45 === 0) {
      engine.markPlayerDisconnected(sid, players[players.length - 1])
      engine.markPlayerDisconnected(sid, players[players.length - 2])
    }
    if (simulateDisconnects && players.length >= 4 && guard > 0 && guard % 45 === 8) {
      engine.claimProfile(players[players.length - 1], true)
      engine.claimProfile(players[players.length - 2], true)
    }

    // Simula pausa + ripresa reale su reveal
    if (simulatePause && tv.phase === 'reveal' && guard === 15) {
      adm('pause')
      discussionPauseMs += 15_000
      fakeNow += 15_000
      adm('resume')
    }

    // Simula riavvio server + ripresa da SQLite
    if (simulateRestart && !restarted && tv.phase === 'break') {
      restarted = true
      engine.dispose()
      engine = makeEngine()
      const resumed = engine.handleSessionRequest({
        commandId: `bm-resume-${++seq}`,
        action: 'resumeSession',
        sessionId: sid,
      })
      if (!resumed.ok) throw new Error(`Resume failed: ${resumed.message}`)
      adm('resume')
    }

    if (tv.phase === 'finale') sawFinale = true

    if (tv.phase === 'break') {
      const adminSnap = engine.getAdminSnapshot()
      if (extensionsApplied < maxExtensions && adminSnap?.blockInfo?.canExtend15) {
        const ext = adm('extend15')
        if (ext.ok) extensionsApplied += 1
      }
      discussionPauseMs += 60_000
      fakeNow += 60_000
      adm('skip')
      continue
    }

    if (tv.phase === 'draw') {
      plannedMs += DEFAULT_TIMINGS.drawMs
      timerMs += DEFAULT_TIMINGS.drawMs
      fakeNow += DEFAULT_TIMINGS.drawMs
      adm('skip')
      continue
    }
    if (tv.phase === 'intro') {
      const introDur =
        tv.introVariant === 'recall'
          ? DEFAULT_TIMINGS.introRecallMs
          : (GAME_FIRST_INTRO_MS[tv.game] ?? DEFAULT_TIMINGS.introMs)
      plannedMs += introDur
      timerMs += introDur
      fakeNow += introDur
      adm('skip')
      continue
    }
    if (tv.phase === 'reveal' || tv.phase === 'locked') {
      const ms = Math.max(0, (tv.closesAtMs ?? fakeNow) - fakeNow)
      plannedMs += ms
      timerMs += ms
      fakeNow += ms
      adm('skip')
      continue
    }
    if (tv.phase === 'standings') {
      plannedMs += DEFAULT_TIMINGS.standingsMs
      timerMs += DEFAULT_TIMINGS.standingsMs
      fakeNow += DEFAULT_TIMINGS.standingsMs
      adm('skip')
      continue
    }
    if (tv.phase === 'awards' || tv.phase === 'finale') {
      plannedMs += 15_000
      timerMs += 15_000
      fakeNow += 15_000
      adm('skip')
      continue
    }

    if (tv.phase === 'open' && tv.game) {
      if (tv.game === 'cups' || tv.game === 'cards') extrasPlayed.add(tv.game)
      else gamesPlayed.add(tv.game)
      const contentId = engine.getActiveContentId()
      if (tv.game === 'price' && tv.board && typeof tv.board === 'object' && tv.board.assetId === 'item-23') {
        sawTutorialItem23 = true
      }
      if (contentId && tv.roundId) {
        tracker.record(tv.game, tv.roundId, contentId)
      }

      const stepPlanned = tv.remainingMs ?? 10_000
      plannedMs += stepPlanned
      const stepActual = Math.round(stepPlanned * answerRatio)
      timerMs += stepActual
      fakeNow += stepActual

      // Gestione audio signal per song in fase prepare
      if (tv.game === 'song' && tv.stepName === 'prepare' && tv.roundId) {
        engine.handleTvAudioSignal(sid, tv.roundId, 'started')
        continue
      }

      const beforeStepId = tv.stepId
      for (let i = 0; i < players.length; i += 1) {
        const pid = players[i]
        const ps = engine.getPlayerSnapshot(pid)
        if (!ps || ps.answered || !tv.roundId || !tv.stepId) continue
        let payload = null
        switch (ps.prompt.kind) {
          case 'money': payload = { cents: 3000 + i * 200 }; break
          case 'buttons':
            if (tv.game === 'higher') payload = { pick: i % 2 === 0 ? 'higher' : 'lower' }
            else if (tv.game === 'takes') payload = { vote: i % 2 === 0 }
            else if (tv.game === 'cups' && ps.prompt.choices[0]) payload = { slot: Number(ps.prompt.choices[0].id) }
            else if (tv.game === 'song' && ps.prompt.choices[0]) {
              payload = tv.stepName === 'invite' ? { sing: false } : { good: true }
            }
            break
          case 'percent': payload = { percent: 50 }; break
          case 'text':
            payload = tv.game === 'song' ? { title: 'Tentativo simulato' } : { word: i % 2 === 0 ? 'Pizza' : 'Pasta' }
            break
          case 'clue': payload = { clueReady: true }; break
          case 'grid': payload = { row: 1, col: 1 }; break
          case 'bandScratch': if (!ps.prompt.revealed) payload = { bandAction: 'reveal' }; break
          case 'bandSpin': if (ps.prompt.canSpin) payload = { bandAction: 'spin' }; break
          case 'year': payload = { year: 2008 }; break
          case 'rollUpload': payload = i < 4 ? { photoUrl: '/assets/demo/price/lamp-demo.svg' } : { pass: true }; break
          case 'rollVote':
            if (ps.prompt.choices[0]) payload = { votePhotoNumber: ps.prompt.choices[0].photoNumber }
            break
          case 'sketchDraw': payload = { points: [{ x: 0.2, y: 0.2 }, { x: 0.7, y: 0.7 }] }; break
          case 'sketchVote':
            if (ps.prompt.candidates[0]) payload = { accusePlayerId: ps.prompt.candidates[0] }
            break
          case 'ageDial': payload = { bandIndex: 4, step: ps.prompt.stepName }; break
          case 'framesGuess': payload = { title: 'Prova', step: ps.prompt.stepName }; break
          default: break
        }
        if (payload) {
          engine.handleAnswer(pid, {
            kind: 'answer',
            game: tv.game,
            sessionId: sid,
            roundId: tv.roundId,
            stepId: tv.stepId,
            commandId: `bm-ans-${++seq}`,
            payload,
          })
        }
      }

      const afterSnap = engine.getTvSnapshot()
      if (afterSnap && (afterSnap.phase !== 'open' || afterSnap.stepId !== beforeStepId)) {
        earlyFinishCount += 1
      } else {
        adm('skip')
      }
      continue
    }

    adm('skip')
  }

  engine.dispose()
  db.close()

  return {
    label,
    plannedMin: Number((plannedMs / 60_000).toFixed(1)),
    timerMin: Number((timerMs / 60_000).toFixed(1)),
    pauseMin: Number((discussionPauseMs / 60_000).toFixed(1)),
    totalMin: Number(((timerMs + discussionPauseMs) / 60_000).toFixed(1)),
    earlyFinishCount,
    adminSkipCount,
    uniqueContentIds: tracker.uniqueCount,
    duplicates: tracker.duplicates,
    extensionsApplied,
    sawFinale,
    sawTutorialItem23,
    gamesPlayed: [...gamesPlayed].sort(),
    extrasPlayed: [...extrasPlayed].sort(),
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (isMain) {
  console.log('=== BOTTO! · Audit durate & duplicati reali T10-A2 (15 profili, ID contenuto server, zero spoiler) ===')
  const runs = [
    runDurationAudit('Giro breve 6 giochi + extra (veloce ~35%)', {
      partyGames: DEFAULT_7_GAMES,
      partyLength: 'short',
      questionCount: 4,
      maxExtensions: 0,
      answerRatio: 0.35,
    }),
    runDurationAudit('Prima ora 6 giochi + extra (3 blocchi, ~90% timer)', {
      partyGames: DEFAULT_7_GAMES,
      partyLength: 'hour',
      questionCount: 4,
      maxExtensions: 0,
      answerRatio: 0.9,
    }),
    runDurationAudit('Prima ora + 1 estensione (+15 min target)', {
      partyGames: DEFAULT_7_GAMES,
      partyLength: 'hour',
      questionCount: 4,
      maxExtensions: 1,
      answerRatio: 0.9,
    }),
    runDurationAudit('11 giochi + extra + fino a 16 estensioni (riavvio + uscite/rientri)', {
      partyGames: ALL_12_GAMES,
      partyLength: 'hour',
      questionCount: 3,
      maxExtensions: 16,
      answerRatio: 0.85,
      simulateRestart: true,
    }),
  ]

  for (const r of runs) {
    console.log(
      `  - ${r.label}: timer=${r.timerMin} min (previsto=${r.plannedMin} min) + pause=${r.pauseMin} min = ${r.totalMin} min | ID unici=${r.uniqueContentIds} | dup=${r.duplicates.length} | ext=+${r.extensionsApplied} | finale=${r.sawFinale ? 'OK' : 'NO'} | canali=${r.gamesPlayed.length} | extra=${r.extrasPlayed.join(',')}`,
    )
  }
  const deltaExt = Number((runs[2].timerMin - runs[1].timerMin).toFixed(1))
  console.log(`  Delta effettivo singola estensione extend15 (6 giochi + extra): +${deltaExt} min timer (+ pause sala)`)
  if (runs.some((r) => r.duplicates.length > 0 || !r.sawFinale || r.sawTutorialItem23)) {
    console.error('ERRORE AUDIT DURATE/DUPLICATI!')
    process.exit(1)
  }
  console.log('=== AUDIT DURATE & DUPLICATI SUPERATO (0 duplicati reali, Finale OK) ===')
}
