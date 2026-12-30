import { programme, tableTime } from '../shared/ceremony.js'
import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import type {
  Answer,
  ClaimErrorResponse,
  Control,
  GameId,
  IntermezzoVariant,
  JoinErrorResponse,
  JoinRequest,
  JoinResponse,
  Json,
  Mode,
  Outcome,
  OutcomePeerInfo,
  PlayableId,
  PlayerId,
  PlayerPersonalOutcome,
  PlayerPublicInfo,
  Prompt,
  Receipt,
  RoomProfilesResponse,
  SavedSessionSummary,
  SessionRequest,
  Snapshot,
} from '../shared/contracts.js'
import { PRICE_MIN_PLAYERS } from '../games/price/public.js'
import { priceGameModule, type PriceQuestionPrivate } from '../games/price/server.js'
import { filterAvailablePriceQuestions, loadDemoPriceQuestions } from '../games/price/demo-content.js'
import { HIGHER_INTRO_DURATION_MS } from '../games/higher/public.js'
import { higherGameModule, type HigherQuestionPrivate } from '../games/higher/server.js'
import { loadDemoHigherQuestions } from '../games/higher/demo-content.js'
import { TAKES_INTRO_DURATION_MS } from '../games/takes/public.js'
import { takesGameModule, type TakesQuestionPrivate } from '../games/takes/server.js'
import { loadDemoTakesQuestions } from '../games/takes/demo-content.js'
import { HERD_INTRO_DURATION_MS } from '../games/herd/public.js'
import { herdGameModule, type HerdQuestionPrivate } from '../games/herd/server.js'
import { loadDemoHerdQuestions } from '../games/herd/demo-content.js'
import { SONG_MAX_TITLE_ATTEMPTS } from '../games/song/public.js'
import { filterAvailableSongQuestions, songGameModule, type SongQuestionPrivate } from '../games/song/server.js'
import { loadLocalSongQuestions } from '../games/song/demo-content.js'
import { HUES_INTRO_DURATION_MS } from '../games/hues/public.js'
import { huesGameModule, type HuesQuestionPrivate } from '../games/hues/server.js'
import { loadHuesRounds } from '../games/hues/demo-content.js'
import { CUPS_INTRO_DURATION_MS } from '../games/cups/public.js'
import { computeShuffleTotalMs, cupsGameModule, type CupsRoundPrivate } from '../games/cups/server.js'
import { loadCupsRounds } from '../games/cups/demo-content.js'
import { yearGameModule, type YearQuestionPrivate } from '../games/year/server.js'
import { loadDemoYearQuestions } from '../games/year/content.js'
import { rollGameModule, type RollQuestionPrivate } from '../games/roll/server.js'
import { loadDemoRollQuestions } from '../games/roll/content.js'
import { sketchGameModule, type SketchQuestionPrivate } from '../games/sketch/server.js'
import { loadDemoSketchQuestions } from '../games/sketch/content.js'
import { ageGameModule, type AgeQuestionPrivate } from '../games/age/server.js'
import { loadDemoAgeQuestions } from '../games/age/content.js'
import { framesGameModule, type FramesQuestionPrivate } from '../games/frames/server.js'
import { loadDemoFramesQuestions } from '../games/frames/content.js'
import { INTERMEZZO_MIN_PLAYERS } from '../games/intermezzo/public.js'
import { chestsIntermezzoModule } from '../games/intermezzo/cards-server.js'
import { bandSlotIntermezzoModule } from '../games/intermezzo/band-slot-server.js'
import { getRegisteredGame } from '../registry/index.js'
import { computePartyAwards } from './awards.js'
import { BottoDatabase, type LedgerEntryInput, type PlayerRow, type SessionRow } from './db.js'
import {
  DEFAULT_TIMINGS,
  GAME_FIRST_INTRO_MS,
  type ActiveModuleState,
  type ContentProviders,
  type EngineCallbacks,
  type EngineOptions,
  type PersistedSessionState,
  type PlayerAwardStats,
  type RuntimePlayer,
  type RuntimeSession,
  type TimingConfig,
  type VoteDiagnosticEntry,
} from './engine-types.js'
import {
  applyModuleAnswer,
  buildAdminReview,
  buildPersonalSummary,
  buildRichPersonalOutcomeData,
  computeModuleOutcome,
  currentSubStepName,
  didPlayerAnswerCurrent,
  durationForCurrentOpenStep,
  hasPlayerAnsweredActiveStep,
  isCancelledModule,
  renderModuleBoard,
  renderModulePrompt,
  shouldCountUnansweredAsAbsence,
  tickModuleDeadline,
  validateModuleInput,
} from './module-dispatch.js'
import { exportPartyRecapHtml } from './recap.js'

export {
  DEFAULT_TIMINGS,
  type ContentProviders,
  type EngineCallbacks,
  type EngineOptions,
  type TimingConfig,
} from './engine-types.js'

export class GameEngine {
  private readonly db: BottoDatabase
  private lanUrl: string
  private qrSvg: string
  private readonly timings: TimingConfig
  private readonly priceProvider: () => PriceQuestionPrivate[]
  private readonly higherProvider: () => HigherQuestionPrivate[]
  private readonly takesProvider: () => TakesQuestionPrivate[]
  private readonly herdProvider: () => HerdQuestionPrivate[]
  private readonly songProvider: () => SongQuestionPrivate[]
  private readonly huesProvider: () => HuesQuestionPrivate[]
  private readonly cupsProvider: () => CupsRoundPrivate[]
  private readonly yearProvider: () => YearQuestionPrivate[]
  private readonly rollProvider: () => RollQuestionPrivate[]
  private readonly sketchProvider: () => SketchQuestionPrivate[]
  private readonly ageProvider: () => AgeQuestionPrivate[]
  private readonly framesProvider: () => FramesQuestionPrivate[]
  private readonly now: () => number
  private readonly drawsProvider: (count: number) => number[]
  private readonly validateSelfieUrl: ((url: string) => boolean) | null
  private callbacks: EngineCallbacks

  private readonly pairingCode: string
  private readonly backupDir: string | null
  private readonly recapDir: string | null
  private readonly validAdminTokens = new Set<string>()
  private readonly rebindCodes = new Map<string, { sessionId: string, playerId: PlayerId, expiresAtMs: number }>()
  private readonly voteDiagnostics: VoteDiagnosticEntry[] = []
  private activeSession: RuntimeSession | null = null
  private phaseTimer: NodeJS.Timeout | null = null
  private tvDisconnectTimer: NodeJS.Timeout | null = null
  private connectedTvCount = 0
  private disposed = false

  constructor(options: EngineOptions) {
    this.db = options.db
    this.lanUrl = options.lanUrl
    this.qrSvg = options.qrSvg
    const mergedTimings: TimingConfig = { ...DEFAULT_TIMINGS, ...options.timings }
    if (options.timings?.revealMs !== undefined && options.timings?.revealDramaticMs === undefined) {
      mergedTimings.revealDramaticMs = options.timings.revealMs
    }
    if (options.timings?.revealMs !== undefined && options.timings.higherLockMs === undefined) mergedTimings.higherLockMs = 0
    if (options.timings?.revealMs !== undefined && options.timings.priceLockMs === undefined) mergedTimings.priceLockMs = 0
    if (options.timings?.revealMs !== undefined && options.timings.yearLockMs === undefined) mergedTimings.yearLockMs = 0
    if (options.timings?.revealMs !== undefined && options.timings.cupsLockMs === undefined) mergedTimings.cupsLockMs = 0
    this.timings = mergedTimings
    this.priceProvider = options.contentProviders?.price ?? options.questionsProvider ?? loadDemoPriceQuestions
    this.higherProvider = options.contentProviders?.higher ?? loadDemoHigherQuestions
    this.takesProvider = options.contentProviders?.takes ?? loadDemoTakesQuestions
    this.herdProvider = options.contentProviders?.herd ?? loadDemoHerdQuestions
    this.songProvider = options.contentProviders?.song ?? loadLocalSongQuestions
    this.huesProvider = options.contentProviders?.hues ?? loadHuesRounds
    this.cupsProvider = options.contentProviders?.cups ?? loadCupsRounds
    this.yearProvider = options.contentProviders?.year ?? loadDemoYearQuestions
    this.rollProvider = options.contentProviders?.roll ?? loadDemoRollQuestions
    this.sketchProvider = options.contentProviders?.sketch ?? loadDemoSketchQuestions
    this.ageProvider = options.contentProviders?.age ?? loadDemoAgeQuestions
    this.framesProvider = options.contentProviders?.frames ?? loadDemoFramesQuestions
    this.now = options.now ?? (() => Date.now())
    this.drawsProvider =
      options.drawsProvider ??
      ((count: number) => Array.from({ length: count }, () => randomInt(0, 1_000_000) / 1_000_000))
    this.validateSelfieUrl = options.validateSelfieUrl ?? null
    this.callbacks = options.callbacks ?? { onBroadcast: () => {} }
    this.pairingCode = options.pairingCode ?? String(randomInt(100000, 999999))
    this.backupDir = options.backupDir ?? null
    this.recapDir = options.recapDir ?? null

    this.restoreAfterRestart()
  }

  setCallbacks(callbacks: EngineCallbacks): void {
    this.callbacks = callbacks
  }

  updateNetworkInfo(lanUrl: string, qrSvg: string): void {
    this.lanUrl = lanUrl
    this.qrSvg = qrSvg
    if (this.activeSession) {
      this.callbacks.onBroadcast(this.activeSession.id)
    }
  }

  getPairingCode(): string {
    return this.pairingCode
  }

  isAdminTokenValid(token: string | undefined): boolean {
    return Boolean(token && this.validAdminTokens.has(token))
  }

  pairAdmin(
    code: string,
    existingToken?: string,
  ): { ok: true, adminToken: string } | { ok: false, code: 'invalid_code', message: string } {
    if (existingToken && this.validAdminTokens.has(existingToken)) {
      return { ok: true, adminToken: existingToken }
    }
    if (code.trim() !== this.pairingCode) {
      return { ok: false, code: 'invalid_code', message: 'Codice regia non valido.' }
    }
    const adminToken = `adm_${randomBytes(16).toString('hex')}`
    this.validAdminTokens.add(adminToken)
    return { ok: true, adminToken }
  }

  getActiveSessionId(): string | null {
    return this.activeSession?.id ?? null
  }

  getVoteDiagnostics(): VoteDiagnosticEntry[] {
    return [...this.voteDiagnostics]
  }

  private recordVoteDiagnostic(entry: VoteDiagnosticEntry): void {
    this.voteDiagnostics.push(entry)
    if (this.voteDiagnostics.length > 60) {
      this.voteDiagnostics.shift()
    }
  }

  getSongQuestionsCatalog(): SongQuestionPrivate[] {
    return filterAvailableSongQuestions(this.songProvider())
  }

  getContentDiagnostics() {
    const queues = this.buildInitialQueues()
    const unavailableReasons: Partial<Record<PlayableId, string>> = {}
    if (queues.huesQueue.length === 0) unavailableReasons.hues = 'Nessuna tavolozza disponibile.'
    if (queues.cupsQueue.length === 0) unavailableReasons.cups = 'Extra non disponibile.'
    if (queues.priceQueue.length === 0) unavailableReasons.price = 'Nessun annuncio con foto valida disponibile.'
    if (queues.higherQueue.length === 0) unavailableReasons.higher = 'Nessuna coppia valida disponibile.'
    if (queues.takesQueue.length === 0) unavailableReasons.takes = 'Nessuna affermazione disponibile.'
    if (queues.herdQueue.length === 0) unavailableReasons.herd = 'Nessuna domanda disponibile.'
    if (queues.songQueue.length === 0) unavailableReasons.song = 'Nessuna clip audio locale pronta in content/song/media/.'
    if (queues.yearQueue.length === 0) unavailableReasons.year = 'Nessun evento verificato disponibile.'
    if (queues.rollQueue.length === 0) unavailableReasons.roll = 'Nessun tema Rullino disponibile.'
    if (queues.sketchQueue.length === 0) unavailableReasons.sketch = 'Nessuna parola disegno disponibile.'
    if (queues.ageQueue.length === 0) unavailableReasons.age = 'Nessun ritratto verificato disponibile.'
    if (queues.framesQueue.length === 0) unavailableReasons.frames = 'Nessuna tripletta fotogrammi valida disponibile.'
    return {
      priceQuestions: queues.priceQueue.length,
      higherQuestions: queues.higherQueue.length,
      takesQuestions: queues.takesQueue.length,
      herdQuestions: queues.herdQueue.length,
      songClips: queues.songQueue.length,
      yearQuestions: queues.yearQueue.length,
      rollPrompts: queues.rollQueue.length,
      sketchWords: queues.sketchQueue.length,
      agePortraits: queues.ageQueue.length,
      framesWorks: queues.framesQueue.length,
      unavailableReasons,
      backupsCount: this.backupDir ? this.db.countBackups(this.backupDir) : 0,
    }
  }

  /**
   * Restituisce il vero ID contenuto del quesito attivo sul server (mai roundId né soluzioni).
   * Usato da benchmark/audit per rilevare eventuali duplicati reali senza spoiler.
   */
  getActiveContentId(): string | null {
    const mod = this.activeSession?.state.activeModule
    if (!mod) return null
    switch (mod.kind) {
      case 'price':
      case 'higher':
      case 'takes':
      case 'herd':
      case 'song':
      case 'year':
      case 'roll':
      case 'sketch':
      case 'age':
      case 'frames':
        return mod.data.question.id
      default:
        return null
    }
  }

  /**
   * Genera un codice monouso a 4 cifre (valido 5 minuti) per ricollegare un profilo esistente
   * da un altro telefono/browser senza creare duplicati né perdere punti/selfie.
   */
  issuePlayerRebindCode(
    playerId: PlayerId,
  ): { ok: true, playerId: PlayerId, playerName: string, code: string, expiresAtMs: number } | { ok: false, message: string } {
    const session = this.activeSession
    if (!session) return { ok: false, message: 'Nessuna sessione attiva.' }
    const player = session.players.get(playerId)
    if (!player) return { ok: false, message: 'Giocatore non trovato.' }

    for (const [k, v] of this.rebindCodes.entries()) {
      if (v.sessionId === session.id && v.playerId === playerId) {
        this.rebindCodes.delete(k)
      }
    }

    let code = String(randomInt(1000, 9999))
    while (this.rebindCodes.has(code)) {
      code = String(randomInt(1000, 9999))
    }
    const expiresAtMs = this.now() + 5 * 60_000
    this.rebindCodes.set(code, { sessionId: session.id, playerId, expiresAtMs })
    return { ok: true, playerId, playerName: player.name, code, expiresAtMs }
  }

  /**
   * B6 · Elenco pubblico LAN dei profili nella sala attiva per la schermata «Chi gioca?».
   * Non espone mai resumeToken né dati privati di gioco.
   */
  getRoomProfiles(): RoomProfilesResponse {
    const session = this.activeSession
    if (!session) {
      return { active: false, sessionId: null, phase: null, players: [] }
    }
    const players = [...session.players.values()]
      .sort((a, b) => a.createdAtMs - b.createdAtMs)
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        avatarId: p.avatarId,
        color: session.state.profileColors?.[p.playerId],
        selfieUrl: p.selfieUrl,
        connected: p.connected,
        spectator: p.spectator,
        points: p.points,
      }))
    return {
      active: session.status !== 'ended',
      sessionId: session.id,
      phase: session.phase,
      players,
    }
  }

  /**
   * B6 · Ingresso rapido 1-tap su un profilo esistente («Chi gioca?»).
   * - Se offline: rientro immediato con nuovo resumeToken, punti e selfie intatti.
   * - Se online e !confirmTakeover: restituisce 'already_online' per chiedere conferma.
   * - Se online e confirmTakeover: ruota resumeToken e trasferisce il profilo sul nuovo dispositivo.
   */
  claimProfile(playerId: PlayerId, confirmTakeover = false): JoinResponse | ClaimErrorResponse {
    const session = this.activeSession
    if (!session) {
      return {
        ok: false,
        code: 'no_session',
        message: 'Nessuna sala aperta. Apri Serata o Un gioco solo sulla TV.',
      }
    }
    if (session.status === 'ended') {
      return {
        ok: false,
        code: 'session_ended',
        message: 'La partita è già terminata.',
      }
    }
    const cleanId = playerId.trim()
    const player = session.players.get(cleanId)
    if (!player) {
      return {
        ok: false,
        code: 'not_found',
        message: 'Profilo non trovato in questa sala.',
      }
    }
    if (player.connected && !confirmTakeover) {
      return {
        ok: false,
        code: 'already_online',
        message: 'Profilo già attivo su un altro telefono: conferma per spostarlo qui.',
      }
    }

    const now = this.now()
    player.resumeToken = `rt_${randomBytes(16).toString('hex')}`
    player.connected = true
    this.db.upsertPlayer(this.toPlayerRow(session.id, player))
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)

    return {
      ok: true,
      sessionId: session.id,
      playerId: player.playerId,
      resumeToken: player.resumeToken,
      name: player.name,
      avatarId: player.avatarId,
      selfieUrl: player.selfieUrl,
    }
  }

  rebindPlayerByCode(code: string): JoinResponse | JoinErrorResponse {
    const clean = code.trim()
    const entry = this.rebindCodes.get(clean)
    const now = this.now()
    if (!entry || entry.expiresAtMs < now) {
      if (entry) this.rebindCodes.delete(clean)
      return { ok: false, code: 'invalid', message: 'Codice recupero non valido o scaduto.' }
    }

    const session = this.activeSession
    if (!session || session.id !== entry.sessionId) {
      return { ok: false, code: 'no_session', message: 'Sessione non più attiva.' }
    }
    const player = session.players.get(entry.playerId)
    if (!player) {
      return { ok: false, code: 'invalid', message: 'Profilo non trovato.' }
    }

    this.rebindCodes.delete(clean)
    player.resumeToken = `rt_${randomBytes(16).toString('hex')}`
    player.connected = true
    this.db.upsertPlayer(this.toPlayerRow(session.id, player))
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)

    return {
      ok: true,
      sessionId: session.id,
      playerId: player.playerId,
      resumeToken: player.resumeToken,
      name: player.name,
      avatarId: player.avatarId,
      selfieUrl: player.selfieUrl,
    }
  }

  setPlayerColor(sessionId: string, playerId: PlayerId, color: number): boolean {
    const session = this.activeSession
    if (!session || session.id !== sessionId || session.phase !== 'lobby' || !session.players.has(playerId)
      || !Number.isInteger(color) || color < 0 || color >= 8) return false
    session.state.profileColors ??= {}
    session.state.profileColors[playerId] = color
    session.revision++
    session.updatedAtMs = this.now()
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return true
  }

  setPlayerSpectator(sessionId: string, playerId: PlayerId, spectator: boolean): boolean {
    const session = this.activeSession
    if (!session || session.id !== sessionId) return false
    const player = session.players.get(playerId)
    if (!player) return false

    player.spectator = spectator
    if (!spectator) {
      player.missedQuestions = 0
    }
    this.db.upsertPlayer(this.toPlayerRow(session.id, player))
    session.revision += 1
    session.updatedAtMs = this.now()
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return true
  }

  /**
   * Aggiunge un Hot Take anonimo inviato da un ospite in attesa.
   * Non accetta né memorizza mai playerId, nome, IP o timestamp pubblico dell'autore.
   */
  submitAnonymousGuestTake(statement: string): { ok: true } | { ok: false, message: string } {
    const session = this.activeSession
    if (!session || session.status === 'ended') {
      return { ok: false, message: 'Nessuna sessione attiva.' }
    }
    const clean = statement.trim()
    if (clean.length < 6 || clean.length > 140) {
      return { ok: false, message: 'Scrivi una frase tra 6 e 140 caratteri.' }
    }
    session.state.takesQueue.unshift({
      id: `guest-take-${randomUUID().slice(0, 8)}`,
      version: 1,
      language: 'it',
      reviewStatus: 'verified',
      isDemo: false,
      statement: clean,
      isGuestSubmitted: true,
    })
    session.revision += 1
    session.updatedAtMs = this.now()
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return { ok: true }
  }

  renamePlayer(
    playerId: PlayerId,
    newName: string,
    commandId?: string,
  ): { ok: true, name: string } | { ok: false, message: string } {
    const session = this.activeSession
    if (!session || session.status === 'ended') {
      return { ok: false, message: 'Nessuna sessione attiva.' }
    }
    if (commandId) {
      const prior = this.db.getCommandLog<{ ok: true, name: string } | { ok: false, message: string }>(
        `${session.id}:live`,
        commandId,
      )
      if (prior) return prior
    }
    const now = this.now()
    const saveAndReturn = <T extends { ok: true, name: string } | { ok: false, message: string }>(res: T): T => {
      if (commandId) this.db.saveCommandLog(`${session.id}:live`, commandId, res, now)
      return res
    }
    const player = session.players.get(playerId)
    if (!player) return saveAndReturn({ ok: false, message: 'Giocatore non trovato.' })
    const clean = newName.trim().slice(0, 28)
    if (!clean) return saveAndReturn({ ok: false, message: 'Inserisci un nome valido.' })

    player.name = clean
    this.db.upsertPlayer(this.toPlayerRow(session.id, player))
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return saveAndReturn({ ok: true, name: clean })
  }

  removePlayer(
    playerId: PlayerId,
    commandId?: string,
  ): { ok: true, playerName: string } | { ok: false, message: string } {
    const session = this.activeSession
    if (!session || session.status === 'ended') {
      return { ok: false, message: 'Nessuna sessione attiva.' }
    }
    if (commandId) {
      const prior = this.db.getCommandLog<{ ok: true, playerName: string } | { ok: false, message: string }>(
        `${session.id}:live`,
        commandId,
      )
      if (prior) return prior
    }
    const now = this.now()
    const saveAndReturn = <T extends { ok: true, playerName: string } | { ok: false, message: string }>(res: T): T => {
      if (commandId) this.db.saveCommandLog(`${session.id}:live`, commandId, res, now)
      return res
    }
    const player = session.players.get(playerId)
    if (!player) return saveAndReturn({ ok: false, message: 'Giocatore non trovato.' })

    session.players.delete(playerId)
    for (const [code, entry] of this.rebindCodes.entries()) {
      if (entry.sessionId === session.id && entry.playerId === playerId) {
        this.rebindCodes.delete(code)
      }
    }
    this.db.deletePlayer(session.id, playerId)
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return saveAndReturn({ ok: true, playerName: player.name })
  }

  adjustPlayerPoints(
    playerId: PlayerId,
    delta: number,
    commandId?: string,
  ): { ok: true, points: number, appliedDelta: number, playerName: string } | { ok: false, message: string } {
    const session = this.activeSession
    if (!session || session.status === 'ended') {
      return { ok: false, message: 'Nessuna sessione attiva.' }
    }
    if (commandId) {
      const prior = this.db.getCommandLog<
        { ok: true, points: number, appliedDelta: number, playerName: string } | { ok: false, message: string }
      >(`${session.id}:live`, commandId)
      if (prior) return prior
    }
    const now = this.now()
    const saveAndReturn = <
      T extends { ok: true, points: number, appliedDelta: number, playerName: string } | { ok: false, message: string },
    >(
      res: T,
    ): T => {
      if (commandId) this.db.saveCommandLog(`${session.id}:live`, commandId, res, now)
      return res
    }

    const player = session.players.get(playerId)
    if (!player) return saveAndReturn({ ok: false, message: 'Giocatore non trovato.' })
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 50) {
      return saveAndReturn({ ok: false, message: 'Variazione punti non valida (usa un intero tra -50 e +50).' })
    }

    const appliedDelta = player.points + delta < 0 ? -player.points : delta
    if (appliedDelta === 0) {
      return saveAndReturn({ ok: true, points: player.points, appliedDelta: 0, playerName: player.name })
    }

    session.revision += 1
    session.updatedAtMs = now
    const eventId = commandId ? `adj-${commandId}` : `adj-${randomUUID().slice(0, 8)}`
    const totals = this.db.applyLedgerAndSaveSession({
      sessionRow: this.toSessionRow(session),
      entries: [
        {
          sessionId: session.id,
          eventId,
          playerId,
          reason: 'admin_adjust',
          points: appliedDelta,
          createdAtMs: now,
        },
      ],
      playerUpdates: [
        {
          playerId,
          spectator: player.spectator ? 1 : 0,
          missedQuestions: player.missedQuestions,
          lastDelta: appliedDelta,
        },
      ],
    })
    player.points = totals[playerId] ?? Math.max(0, player.points + appliedDelta)
    player.lastDelta = appliedDelta
    this.callbacks.onBroadcast(session.id)
    return saveAndReturn({ ok: true, points: player.points, appliedDelta, playerName: player.name })
  }

  discardPendingGuestTake(takeId: string, commandId?: string): { ok: true } | { ok: false, message: string } {
    const session = this.activeSession
    if (!session || session.status === 'ended') {
      return { ok: false, message: 'Nessuna sessione attiva.' }
    }
    if (commandId) {
      const prior = this.db.getCommandLog<{ ok: true } | { ok: false, message: string }>(
        `${session.id}:live`,
        commandId,
      )
      if (prior) return prior
    }
    const now = this.now()
    const saveAndReturn = <T extends { ok: true } | { ok: false, message: string }>(res: T): T => {
      if (commandId) this.db.saveCommandLog(`${session.id}:live`, commandId, res, now)
      return res
    }
    const idx = session.state.takesQueue.findIndex((q) => q.id === takeId && q.isGuestSubmitted)
    if (idx === -1) {
      return saveAndReturn({ ok: false, message: 'Hot Take ospite non trovato o già usato.' })
    }
    session.state.takesQueue.splice(idx, 1)
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return saveAndReturn({ ok: true })
  }

  getQuestionAssetPath(assetId: string): string | null {
    const active = this.activeSession?.state.activeModule
    if (active?.kind === 'price' && active.data.question.assetId === assetId) {
      return active.data.question.assetPath
    }
    const queued = this.activeSession?.state.priceQueue.find((q) => q.assetId === assetId)
    if (queued) return queued.assetPath

    const available = filterAvailablePriceQuestions(this.priceProvider())
    return available.find((q) => q.assetId === assetId)?.assetPath ?? null
  }

  getHigherAssetPath(assetId: string): string | null {
    const match = (q: { [key: string]: Json } | undefined): string | null => {
      if (!q) return null
      if (q.assetIdA === assetId && typeof q.assetPathA === 'string' && q.assetPathA) return q.assetPathA
      if (q.assetIdB === assetId && typeof q.assetPathB === 'string' && q.assetPathB) return q.assetPathB
      return null
    }
    const active = this.activeSession?.state.activeModule
    if (active?.kind === 'higher') {
      const hit = match(active.data.question)
      if (hit) return hit
    }
    for (const q of this.activeSession?.state.higherQueue ?? []) {
      const hit = match(q)
      if (hit) return hit
    }
    for (const q of this.higherProvider()) {
      const hit = match(q)
      if (hit) return hit
    }
    return null
  }

  getSongAudioPath(clipId: string): string | null {
    const active = this.activeSession?.state.activeModule
    if (active?.kind === 'song' && active.data.question.clipId === clipId) {
      return active.data.question.audioPath
    }
    const queued = this.activeSession?.state.songQueue.find((q) => q.clipId === clipId)
    if (queued) return queued.audioPath
    return this.getSongQuestionsCatalog().find((q) => q.clipId === clipId)?.audioPath ?? null
  }

  getAgeAssetPath(assetId: string): string | null {
    const active = this.activeSession?.state.activeModule
    if (active?.kind === 'age' && active.data.question.assetId === assetId) {
      return active.data.question.assetPath
    }
    const queued = this.activeSession?.state.ageQueue?.find((q) => q.assetId === assetId)
    if (queued) return queued.assetPath
    return this.ageProvider().find((q) => q.assetId === assetId)?.assetPath ?? null
  }

  getFramesAssetPath(assetId: string): string | null {
    const matchIn = (q: FramesQuestionPrivate | undefined): string | null => {
      if (!q) return null
      const idx = q.assetIds.indexOf(assetId)
      return idx >= 0 ? (q.assetPaths[idx] ?? null) : null
    }
    const active = this.activeSession?.state.activeModule
    if (active?.kind === 'frames') {
      const hit = matchIn(active.data.question)
      if (hit) return hit
    }
    for (const q of this.activeSession?.state.framesQueue ?? []) {
      const hit = matchIn(q)
      if (hit) return hit
    }
    for (const q of this.framesProvider()) {
      const hit = matchIn(q)
      if (hit) return hit
    }
    return null
  }

  getYearAssetPath(assetId: string): string | null {
    const active = this.activeSession?.state.activeModule
    if (active?.kind === 'year' && active.data.question.assetId === assetId) {
      return active.data.question.assetPath
    }
    const queued = this.activeSession?.state.yearQueue?.find((q) => q.assetId === assetId)
    if (queued) return queued.assetPath
    return this.yearProvider().find((q) => q.assetId === assetId)?.assetPath ?? null
  }

  getActiveSessionSummary(): SavedSessionSummary | null {
    if (!this.activeSession) return null
    return this.toSessionSummary(this.activeSession)
  }

  getResumablePartySummary(): SavedSessionSummary | null {
    const row = this.db.getLatestResumablePartySession()
    if (!row) return null
    const players = this.db.listPlayers(row.id)
    const state = JSON.parse(row.state_json) as PersistedSessionState
    return {
      sessionId: row.id,
      label: state.label ?? null,
      mode: { kind: 'party' },
      phase: row.phase,
      game: state.game,
      paused: Boolean(row.paused),
      playerCount: players.length,
      createdAtMs: row.created_at_ms,
      updatedAtMs: row.updated_at_ms,
      resumable: row.status !== 'ended',
    }
  }

  getSavedSessionsSummary(): SavedSessionSummary[] {
    const rows = this.db.listResumableSessions(20)
    const out: SavedSessionSummary[] = []
    for (const row of rows) {
      const players = this.db.listPlayers(row.id)
      const state = JSON.parse(row.state_json) as PersistedSessionState
      if (row.phase === 'lobby' && players.length === 0 && !state.label) {
        continue
      }
      const mode: Mode =
        row.mode_kind === 'single'
          ? { kind: 'single', game: (row.mode_game as PlayableId) ?? 'price' }
          : { kind: 'party' }
      out.push({
        sessionId: row.id,
        label: state.label ?? null,
        mode,
        phase: row.phase,
        game: state.game,
        paused: Boolean(row.paused),
        playerCount: players.length,
        createdAtMs: row.created_at_ms,
        updatedAtMs: row.updated_at_ms,
        resumable: row.status !== 'ended',
      })
    }
    return out
  }

  private toSessionSummary(session: RuntimeSession): SavedSessionSummary {
    return {
      sessionId: session.id,
      label: session.state.label ?? null,
      mode: session.mode,
      phase: session.phase,
      game: session.state.game,
      paused: session.paused,
      playerCount: session.players.size,
      createdAtMs: session.createdAtMs,
      updatedAtMs: session.updatedAtMs,
      resumable: session.status !== 'ended',
    }
  }

  private sanitizeSelfieUrl(url: string | null | undefined): string | null {
    if (!url) return null
    if (this.validateSelfieUrl && url.startsWith('/media/selfie/') && !this.validateSelfieUrl(url)) {
      return null
    }
    return url
  }

  private restoreAfterRestart(): void {
    const latest = this.db.getLatestOpenSession()
    if (!latest) return
    // Una sala d'attesa non ancora avviata resta salvata in "Partite salvate"
    // ma non blocca la TV al riavvio del terminale: la TV apre pulita sulla Home.
    if (latest.phase === 'lobby' || latest.phase === 'end') return

    const session = this.hydrateSession(latest)
    if (!session.paused) {
      const preservedRemaining =
        session.remainingMs ??
        (session.closesAtMs !== null
          ? Math.max(1_000, session.closesAtMs - session.updatedAtMs)
          : this.defaultPhaseMs(session))
      session.paused = true
      session.remainingMs = preservedRemaining
      session.closesAtMs = null
      session.status = 'paused'
      session.updatedAtMs = this.now()
      this.persistSession(session)
    }
    this.activeSession = session
  }

  private hydrateSession(row: SessionRow): RuntimeSession {
    const state = JSON.parse(row.state_json) as PersistedSessionState
    // Retrocompatibilità salvataggi a 7 giochi (pre-T08): inizializza le nuove code se assenti
    state.yearQueue ??= []
    state.rollQueue ??= []
    state.sketchQueue ??= []
    state.ageQueue ??= []
    state.framesQueue ??= []
    const playerRows = this.db.listPlayers(row.id)
    const players = new Map<PlayerId, RuntimePlayer>()
    for (const pr of playerRows) {
      players.set(pr.player_id, {
        playerId: pr.player_id,
        resumeToken: pr.resume_token,
        name: pr.name,
        avatarId: pr.avatar_id,
        selfieUrl: this.sanitizeSelfieUrl(pr.selfie_url),
        spectator: Boolean(pr.spectator),
        missedQuestions: pr.missed_questions,
        points: pr.points,
        lastDelta: pr.last_delta,
        connected: false,
        createdAtMs: pr.created_at_ms,
      })
    }

    const mode: Mode =
      row.mode_kind === 'single'
        ? { kind: 'single', game: (row.mode_game as PlayableId) ?? 'price' }
        : { kind: 'party' }

    return {
      id: row.id,
      mode,
      status: row.status,
      phase: row.phase,
      revision: row.revision,
      paused: Boolean(row.paused),
      remainingMs: row.remaining_ms,
      closesAtMs: row.closes_at_ms,
      createdAtMs: row.created_at_ms,
      updatedAtMs: row.updated_at_ms,
      state,
      players,
    }
  }

  private persistSession(session: RuntimeSession): void {
    if (this.disposed) return
    this.db.upsertSession(this.toSessionRow(session))
  }

  private toSessionRow(session: RuntimeSession): SessionRow {
    return {
      id: session.id,
      mode_kind: session.mode.kind,
      mode_game: session.mode.kind === 'single' ? session.mode.game : null,
      status: session.status,
      phase: session.phase,
      revision: session.revision,
      paused: session.paused ? 1 : 0,
      remaining_ms: session.remainingMs,
      closes_at_ms: session.closesAtMs,
      state_json: JSON.stringify(session.state),
      created_at_ms: session.createdAtMs,
      updated_at_ms: session.updatedAtMs,
    }
  }

  private clearPhaseTimer(): void {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer)
      this.phaseTimer = null
    }
  }

  private clearTvDisconnectTimer(): void {
    if (this.tvDisconnectTimer) {
      clearTimeout(this.tvDisconnectTimer)
      this.tvDisconnectTimer = null
    }
  }

  dispose(): void {
    this.disposed = true
    this.clearPhaseTimer()
    this.clearTvDisconnectTimer()
  }

  onTvConnected(): void {
    if (this.disposed) return
    this.connectedTvCount += 1
    this.clearTvDisconnectTimer()
  }

  onTvDisconnected(): void {
    if (this.disposed) return
    this.connectedTvCount = Math.max(0, this.connectedTvCount - 1)
    if (this.connectedTvCount === 0 && this.activeSession && !this.activeSession.paused) {
      const p = this.activeSession.phase
      if (p === 'draw' || p === 'intro' || p === 'open' || p === 'locked' || p === 'reveal' || p === 'standings') {
        this.clearTvDisconnectTimer()
        this.tvDisconnectTimer = setTimeout(() => {
          this.tvDisconnectTimer = null
          if (!this.disposed && this.connectedTvCount === 0 && this.activeSession && !this.activeSession.paused) {
            this.pauseInternal(this.activeSession)
          }
        }, this.timings.tvDisconnectGraceMs)
      }
    }
  }

  private minimumPlayersForSession(session: RuntimeSession): number {
    const firstGame = session.state.gameSchedule[0] ?? 'price'
    if (session.mode.kind === 'single') {
      return getRegisteredGame(session.mode.game)?.minimumPlayers ?? PRICE_MIN_PLAYERS
    }
    return getRegisteredGame(firstGame)?.minimumPlayers ?? PRICE_MIN_PLAYERS
  }

  private buildInitialQueues() {
    return {
      priceQueue: filterAvailablePriceQuestions(this.priceProvider()),
      higherQueue: this.higherProvider(),
      takesQueue: this.takesProvider(),
      herdQueue: this.herdProvider(),
      songQueue: filterAvailableSongQuestions(this.songProvider()),
      huesQueue: this.huesProvider(),
      cupsQueue: this.cupsProvider(),
      yearQueue: this.yearProvider(),
      rollQueue: this.rollProvider(),
      sketchQueue: this.sketchProvider(),
      ageQueue: this.ageProvider(),
      framesQueue: this.framesProvider(),
    }
  }

  private hasContentForGame(game: PlayableId, queues: ReturnType<GameEngine['buildInitialQueues']>): boolean {
    switch (game) {
      case 'price':
        return queues.priceQueue.length > 0
      case 'higher':
        return queues.higherQueue.length > 0
      case 'takes':
        return queues.takesQueue.length > 0
      case 'herd':
        return queues.herdQueue.length > 0
      case 'song':
        return queues.songQueue.length > 0
      case 'hues':
        return queues.huesQueue.length > 0
      case 'cups':
        return queues.cupsQueue.length > 0
      case 'year':
        return queues.yearQueue.length > 0
      case 'roll':
        return queues.rollQueue.length > 0
      case 'sketch':
        return queues.sketchQueue.length > 0
      case 'age':
        return queues.ageQueue.length > 0
      case 'frames':
        return queues.framesQueue.length > 0
      default:
        return false
    }
  }

  handleSessionRequest(req: SessionRequest): { ok: true, sessionId: string } | { ok: false, message: string } {
    const logged = this.db.getCommandLog<{ ok: true, sessionId: string }>('session', req.commandId)
    if (logged) {
      return logged
    }

    const now = this.now()

    if (req.action === 'start') {
      if (this.activeSession && this.activeSession.mode.kind === 'party' && this.activeSession.status !== 'ended') {
        this.suspendCurrentSessionInDb()
      } else {
        this.clearPhaseTimer()
      }

      const queues = this.buildInitialQueues()
      // Retrocompatibilità T01: se in party non viene passata una scaletta esplicita, parte da ['price']
      const requestedGames: PlayableId[] =
        req.mode.kind === 'single'
          ? [req.mode.game]
          : req.partyGames && req.partyGames.length > 0
            ? req.partyGames
            : ['price']

      const readyGames = requestedGames.filter((g) => this.hasContentForGame(g, queues))
      if (readyGames.length === 0) {
        return { ok: false, message: 'Nessun contenuto pronto per i giochi selezionati.' }
      }

      const intermezzoVariant: IntermezzoVariant =
        req.mode.kind === 'party'
          ? (req.intermezzo ?? (req.partyGames ? 'bandSlot' : 'off'))
          : 'off'

      const partyLength = req.mode.kind === 'party' ? (req.partyLength ?? 'short') : 'short'
      // In una nuova Serata i bicchieri sono un extra singolo. Le vecchie scalette restano intatte.
      const cupsExtra = req.mode.kind === 'party' && readyGames.includes('cups') && readyGames.some(g => g !== 'cups')
      const basePartyGames = readyGames.filter(g => !cupsExtra || g !== 'cups')
      const scheduledGames: PlayableId[] = []
      const blockBoundaryIndices: number[] = []
      const initialBlockCount = req.mode.kind === 'party' && partyLength === 'hour' ? 3 : 1

      for (let b = 0; b < initialBlockCount; b += 1) {
        const prevLast = scheduledGames.length > 0 ? scheduledGames[scheduledGames.length - 1]! : null
        const ordered = this.orderGamesWithAlternation(basePartyGames, b, prevLast)
        scheduledGames.push(...ordered)
        if (b < initialBlockCount - 1) {
          blockBoundaryIndices.push(scheduledGames.length - 1)
        }
      }

      const firstGame = scheduledGames[0]!
      const desiredCount = Math.max(1, req.questionCount ?? 1)
      const sessionId = `${req.mode.kind}-${randomUUID().slice(0, 8)}`

      const session: RuntimeSession = {
        id: sessionId,
        mode: req.mode,
        status: 'active',
        phase: 'lobby',
        revision: 1,
        paused: false,
        remainingMs: null,
        closesAtMs: null,
        createdAtMs: now,
        updatedAtMs: now,
        state: {
          game: firstGame,
          roundId: null,
          stepId: null,
          stepName: null,
          stepSeq: 0,
          questionIndex: 0,
          questionTotal: desiredCount,
          gameSchedule: scheduledGames,
          scheduleIndex: 0,
          partyLength,
          basePartyGames,
          cupsExtra,
          blockCount: initialBlockCount,
          blockBoundaryIndices,
          lastExtendedBlock: null,
          gameQueueCursors: {},
          seenGameIntros: [],
          cancelledInManche: 0,
          mancheEarnedPoints: {},
          intermezzoVariant,
          intermezzoDone: false,
          priorIntermezzoCounts: {},
          mancheAnsweredPlayerIds: [],
          comebackBonusEnabled: req.mode.kind === 'party' ? (req.comebackBonus ?? false) : false,
          firstGameStarted: false,
          comebackEligibleIds: [],
          comebackAwardedIds: [],
          enableFinale: req.mode.kind === 'party' ? (req.enableFinale ?? false) : false,
          inFinale: false,
          finaleIndex: 0,
          finaleTotal: Math.min(3, queues.priceQueue.length),
          finishAtBreakRequested: false,
          exactPriceHits: [],
          usedPriceIds: [],
          pinkCowHits: [],
          bestSingleDelta: null,
          awards: [],
          ...queues,
          activeModule: null,
          roundResolved: false,
          roundFractionSums: {},
          roundCreditedPoints: {},
          songLastAttemptAtMs: {},
          lastPersonalOutcomes: {},
          muteJokes: false,
          showQrOverride: false,
          cues: [],
        },
        players: new Map(),
      }

      this.persistSession(session)
      this.activeSession = session
      const result = { ok: true as const, sessionId }
      this.db.saveCommandLog('session', req.commandId, result, now)
      this.callbacks.onSessionSwitched?.(sessionId)
      this.callbacks.onBroadcast(sessionId)
      return result
    }

    if (req.action === 'resumeSession') {
      const row = this.db.getSession(req.sessionId)
      if (!row || row.status === 'ended') {
        return { ok: false, message: 'Sessione salvata non trovata o già conclusa.' }
      }

      if (this.activeSession && this.activeSession.id !== row.id) {
        this.clearPhaseTimer()
        if (this.activeSession.mode.kind === 'party' && this.activeSession.status !== 'ended') {
          this.suspendCurrentSessionInDb()
        }
      }

      const loaded = this.hydrateSession(row)
      if (loaded.phase !== 'lobby' && loaded.phase !== 'end') {
        loaded.paused = true
        loaded.status = 'paused'
        if (loaded.remainingMs === null) {
          loaded.remainingMs = this.defaultPhaseMs(loaded)
        }
        loaded.closesAtMs = null
      }
      loaded.revision += 1
      loaded.updatedAtMs = now
      this.persistSession(loaded)
      this.activeSession = loaded

      const result = { ok: true as const, sessionId: loaded.id }
      this.db.saveCommandLog('session', req.commandId, result, now)
      this.callbacks.onSessionSwitched?.(loaded.id)
      this.callbacks.onBroadcast(loaded.id)
      return result
    }

    if (req.action === 'rematch') {
      const source =
        this.activeSession?.id === req.sessionId
          ? this.activeSession
          : (() => {
              const row = this.db.getSession(req.sessionId)
              return row ? this.hydrateSession(row) : null
            })()

      if (!source || source.mode.kind !== 'single') {
        return { ok: false, message: 'La rivincita è disponibile solo in modalità singola.' }
      }

      this.clearPhaseTimer()
      const queues = this.buildInitialQueues()
      if (!this.hasContentForGame(source.mode.game, queues)) {
        return { ok: false, message: 'Nessun contenuto disponibile per la rivincita.' }
      }

      const newSessionId = `single-${randomUUID().slice(0, 8)}`
      const rematchSession: RuntimeSession = {
        id: newSessionId,
        mode: source.mode,
        status: 'active',
        phase: 'lobby',
        revision: 1,
        paused: false,
        remainingMs: null,
        closesAtMs: null,
        createdAtMs: now,
        updatedAtMs: now,
        state: {
          game: source.mode.game,
          roundId: null,
          stepId: null,
          stepName: null,
          stepSeq: 0,
          questionIndex: 0,
          questionTotal: source.state.questionTotal || 1,
          gameSchedule: [source.mode.game],
          scheduleIndex: 0,
          intermezzoVariant: 'off',
          intermezzoDone: false,
          priorIntermezzoCounts: {},
          mancheAnsweredPlayerIds: [],
          comebackBonusEnabled: false,
          firstGameStarted: false,
          comebackEligibleIds: [],
          comebackAwardedIds: [],
          enableFinale: false,
          inFinale: false,
          finaleIndex: 0,
          finaleTotal: 0,
          finishAtBreakRequested: false,
          exactPriceHits: [],
          usedPriceIds: [],
          pinkCowHits: [],
          bestSingleDelta: null,
          awards: [],
          ...queues,
          activeModule: null,
          roundResolved: false,
          roundFractionSums: {},
          roundCreditedPoints: {},
          songLastAttemptAtMs: {},
          lastPersonalOutcomes: {},
          muteJokes: source.state.muteJokes,
          showQrOverride: false,
          cues: [],
        },
        players: new Map(),
      }

      this.db.transaction(() => {
        rematchSession.state.profileColors = { ...source.state.profileColors }
        this.persistSession(rematchSession)
        for (const oldPlayer of source.players.values()) {
          const freshPlayer: RuntimePlayer = {
            playerId: oldPlayer.playerId,
            resumeToken: oldPlayer.resumeToken,
            name: oldPlayer.name,
            avatarId: oldPlayer.avatarId,
            selfieUrl: oldPlayer.selfieUrl,
            spectator: false,
            missedQuestions: 0,
            points: 0,
            lastDelta: 0,
            connected: oldPlayer.connected,
            createdAtMs: now,
          }
          rematchSession.players.set(freshPlayer.playerId, freshPlayer)
          this.db.upsertPlayer(this.toPlayerRow(newSessionId, freshPlayer))
        }
      })

      this.activeSession = rematchSession
      const result = { ok: true as const, sessionId: newSessionId }
      this.db.saveCommandLog('session', req.commandId, result, now)
      this.callbacks.onSessionSwitched?.(newSessionId)
      this.callbacks.onBroadcast(newSessionId)
      return result
    }

    if (req.action === 'returnToLobby') {
      if (this.activeSession && this.activeSession.id === req.sessionId) {
        this.clearPhaseTimer()
        const emptyLobby = this.activeSession.phase === 'lobby' && this.activeSession.players.size === 0
        const shouldPurge = Boolean(req.purgeMedia) || this.activeSession.status === 'ended' || emptyLobby
        if (emptyLobby) {
          this.db.deleteSession(req.sessionId)
        } else if (this.activeSession.status !== 'ended' && !req.purgeMedia) {
          this.suspendCurrentSessionInDb()
        } else {
          this.activeSession.status = 'ended'
          this.activeSession.phase = 'end'
          this.activeSession.updatedAtMs = now
          this.persistSession(this.activeSession)
        }
        if (shouldPurge) {
          this.callbacks.onPurgeSessionMedia?.(req.sessionId)
        }
        this.activeSession = null
        this.callbacks.onSessionSwitched?.(null)
      }
      const result = { ok: true as const, sessionId: req.sessionId }
      this.db.saveCommandLog('session', req.commandId, result, now)
      return result
    }

    if (req.action === 'renameSession') {
      const cleanLabel = req.label.trim().slice(0, 36) || null
      if (this.activeSession && this.activeSession.id === req.sessionId) {
        this.activeSession.state.label = cleanLabel
        this.activeSession.updatedAtMs = now
        this.persistSession(this.activeSession)
      } else {
        const row = this.db.getSession(req.sessionId)
        if (!row) {
          return { ok: false, message: 'Partita salvata non trovata.' }
        }
        const state = JSON.parse(row.state_json) as PersistedSessionState
        state.label = cleanLabel
        this.db.upsertSession({
          ...row,
          state_json: JSON.stringify(state),
          updated_at_ms: now,
        })
      }
      const result = { ok: true as const, sessionId: req.sessionId }
      this.db.saveCommandLog('session', req.commandId, result, now)
      return result
    }

    if (req.action === 'deleteSession') {
      if (this.activeSession && this.activeSession.id === req.sessionId) {
        this.clearPhaseTimer()
        this.activeSession = null
        this.callbacks.onSessionSwitched?.(null)
      }
      this.db.deleteSession(req.sessionId)
      this.callbacks.onPurgeSessionMedia?.(req.sessionId)
      const result = { ok: true as const, sessionId: req.sessionId }
      this.db.saveCommandLog('session', req.commandId, result, now)
      return result
    }

    if (req.action === 'clearSavedSessions') {
      this.clearPhaseTimer()
      if (this.activeSession) {
        this.activeSession = null
        this.callbacks.onSessionSwitched?.(null)
      }
      const deletedIds = this.db.deleteAllResumableSessions()
      for (const id of deletedIds) {
        this.callbacks.onPurgeSessionMedia?.(id)
      }
      const result = { ok: true as const, sessionId: 'cleared' }
      this.db.saveCommandLog('session', req.commandId, result, now)
      return result
    }

    return { ok: false, message: 'Azione di sessione non riconosciuta.' }
  }

  private suspendCurrentSessionInDb(): void {
    const s = this.activeSession
    if (!s) return
    this.clearPhaseTimer()
    const now = this.now()
    if (s.phase !== 'lobby' && s.phase !== 'end' && !s.paused) {
      s.remainingMs = s.closesAtMs !== null ? Math.max(0, s.closesAtMs - now) : this.defaultPhaseMs(s)
      s.paused = true
      s.closesAtMs = null
      s.status = 'paused'
    }
    s.updatedAtMs = now
    this.persistSession(s)
  }

  joinPlayer(req: JoinRequest): JoinResponse | JoinErrorResponse {
    const session = this.activeSession
    if (!session) {
      return { ok: false, code: 'no_session', message: 'Nessuna sala aperta. Apri Serata o Un gioco solo sulla TV.' }
    }
    if (session.status === 'ended') {
      return { ok: false, code: 'session_ended', message: 'Questa partita è già terminata.' }
    }

    const now = this.now()

    if (req.resumeToken) {
      for (const existing of session.players.values()) {
        if (existing.resumeToken === req.resumeToken) {
          existing.connected = true
          if (req.selfieUrl !== undefined) {
            existing.selfieUrl = this.sanitizeSelfieUrl(req.selfieUrl)
          } else {
            existing.selfieUrl = this.sanitizeSelfieUrl(existing.selfieUrl)
          }
          if (session.phase === 'lobby') {
            existing.spectator = false
            existing.missedQuestions = 0
          }
          this.db.upsertPlayer(this.toPlayerRow(session.id, existing))
          session.revision += 1
          session.updatedAtMs = now
          this.persistSession(session)
          this.callbacks.onBroadcast(session.id)
          return {
            ok: true,
            sessionId: session.id,
            playerId: existing.playerId,
            resumeToken: existing.resumeToken,
            name: existing.name,
            avatarId: existing.avatarId,
            selfieUrl: existing.selfieUrl,
          }
        }
      }
    }

    const cleanName = req.name.trim()
    if (!cleanName) {
      return { ok: false, code: 'invalid', message: 'Inserisci un nome valido.' }
    }

    const { assignedName, renamedPlayer } = this.resolveUniquePlayerName(session, cleanName)
    if (renamedPlayer) {
      this.db.upsertPlayer(this.toPlayerRow(session.id, renamedPlayer))
    }

    const playerId = `pl_${randomUUID().slice(0, 8)}`
    const resumeToken = `rt_${randomBytes(16).toString('hex')}`
    const player: RuntimePlayer = {
      playerId,
      resumeToken,
      name: assignedName,
      avatarId: req.avatarId || 'smile',
      selfieUrl: this.sanitizeSelfieUrl(req.selfieUrl),
      spectator: false,
      missedQuestions: 0,
      points: 0,
      lastDelta: 0,
      connected: true,
      createdAtMs: now,
    }

    session.players.set(playerId, player)
    if (req.color !== undefined) {
      session.state.profileColors ??= {}
      session.state.profileColors[playerId] = req.color
    }
    // Arrivo tardivo in Serata (dopo l'avvio del primo gioco): idoneo al bonus rientro +5 una tantum
    if (
      session.mode.kind === 'party' &&
      session.state.comebackBonusEnabled &&
      session.state.firstGameStarted &&
      !session.state.comebackAwardedIds.includes(playerId) &&
      !session.state.comebackEligibleIds.includes(playerId)
    ) {
      session.state.comebackEligibleIds.push(playerId)
    }

    this.db.upsertPlayer(this.toPlayerRow(session.id, player))
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)

    return {
      ok: true,
      sessionId: session.id,
      playerId,
      resumeToken,
      name: player.name,
      avatarId: player.avatarId,
      selfieUrl: player.selfieUrl,
    }
  }

  markPlayerDisconnected(sessionId: string, playerId: PlayerId): void {
    if (this.disposed) return
    const session = this.activeSession
    if (!session || session.id !== sessionId) return
    const player = session.players.get(playerId)
    if (!player) return

    player.connected = false
    if (session.phase === 'open' && session.state.activeModule) {
      const mod = session.state.activeModule
      if (mod.kind === 'price') {
        mod.data = priceGameModule.tick(mod.data, { kind: 'left', playerId }).state
      } else if (mod.kind === 'song') {
        const res = songGameModule.tick(mod.data, { kind: 'left', playerId })
        mod.data = res.state
        if (res.action === 'resolve') {
          this.resolveCurrentQuestion(session)
          return
        }
      } else if (mod.kind === 'hues') {
        const res = huesGameModule.tick(mod.data, { kind: 'left', playerId })
        mod.data = res.state
        if (res.action === 'nextStep') {
          this.advanceSubStep(session, mod.data.stepName)
          return
        }
        if (res.action === 'resolve') {
          this.resolveCurrentQuestion(session)
          return
        }
      }
    }
    session.revision += 1
    session.updatedAtMs = this.now()
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  handleTvAudioSignal(sessionId: string, roundId: string, status: 'started' | 'failed'): boolean {
    const session = this.activeSession
    if (!session || session.id !== sessionId || session.phase !== 'open' || session.paused) return false
    const mod = session.state.activeModule
    if (!mod || mod.kind !== 'song' || session.state.roundId !== roundId) return false

    const res = songGameModule.tick(mod.data, { kind: 'audio', status })
    mod.data = res.state
    if (res.action === 'nextStep') {
      this.advanceSubStep(session, mod.data.stepName)
      return true
    }
    if (res.action === 'resolve') {
      this.resolveCurrentQuestion(session)
      return true
    }
    return false
  }

  handleAnswer(playerId: PlayerId, answer: Answer): Receipt {
    const session = this.activeSession
    if (!session || session.id !== answer.sessionId) {
      return { commandId: answer.commandId, revision: session?.revision ?? 0, ok: false, code: 'stale' }
    }

    // 1. Idempotenza: ritrasmissione dello stesso commandId restituisce la ricevuta salvata
    const priorReceipt = this.db.getReceipt(session.id, playerId, answer.commandId)
    if (priorReceipt) {
      return priorReceipt
    }

    const now = this.now()
    const modForDiag = session.state.activeModule
    const playerForDiag = session.players.get(playerId)
    const inEligibleDiag = Boolean(modForDiag && modForDiag.data.eligible.includes(playerId))
    const logReceipt = (receipt: Receipt): Receipt => {
      this.recordVoteDiagnostic({
        atMs: now,
        phase: session.phase,
        game: session.state.game,
        roundId: session.state.roundId,
        stepId: session.state.stepId,
        playerId,
        connected: Boolean(playerForDiag?.connected),
        spectator: Boolean(playerForDiag?.spectator),
        inEligible: inEligibleDiag,
        commandId: answer.commandId,
        receiptOk: receipt.ok,
        receiptCode: receipt.ok ? 'ok' : receipt.code,
      })
      return receipt
    }
    const reject = (
      code: 'closed' | 'stale' | 'forbidden' | 'invalid' | 'paused' | 'already_answered',
    ): Receipt => {
      const receipt: Receipt = { commandId: answer.commandId, revision: session.revision, ok: false, code }
      this.db.saveRejectedReceipt({
        sessionId: session.id,
        playerId,
        commandId: answer.commandId,
        receipt,
        createdAtMs: now,
      })
      return logReceipt(receipt)
    }

    if (!session.players.has(playerId)) {
      return reject('forbidden')
    }

    const mod = session.state.activeModule
    const isSongListen =
      mod?.kind === 'song' &&
      session.phase === 'open' &&
      mod.data.stepName === 'listen' &&
      answer.game === 'song'

    // Per i giochi a risposta unica per step, respingi subito una seconda risposta distinta
    if (!isSongListen && this.db.hasAnswer(session.id, answer.roundId, answer.stepId, playerId)) {
      return reject('already_answered')
    }

    if (session.paused) {
      return reject('paused')
    }

    if (session.phase !== 'open' || !mod) {
      return reject('closed')
    }

    if (answer.game !== mod.kind) {
      return reject('invalid')
    }

    if (session.state.roundId !== answer.roundId || session.state.stepId !== answer.stepId) {
      return reject('stale')
    }

    // Cooldown 1s tra tentativi distinti di Indovina la canzone (senza bruciare tentativi)
    if (isSongListen) {
      const lastTry = session.state.songLastAttemptAtMs[playerId]
      if (lastTry !== undefined && now - lastTry < this.timings.songCooldownMs) {
        return reject('invalid')
      }
    }

    // Validazione specifica del modulo
    const validation = this.validateModuleInput(mod, playerId, answer.payload)
    if (!validation.ok) {
      return reject(validation.code)
    }

    if (isSongListen) {
      session.state.songLastAttemptAtMs[playerId] = now
    }

    const stepResult = this.applyModuleAnswer(mod, playerId, answer.payload)
    session.revision += 1
    session.updatedAtMs = now

    // Registra partecipazione effettiva nella manche ordinaria (per idoneità La slot delle bande)
    if (mod.kind !== 'cards' && !session.state.mancheAnsweredPlayerIds.includes(playerId)) {
      session.state.mancheAnsweredPlayerIds.push(playerId)
    }

    // Telemetria velocità di risposta per le pagelle creative (La Lumaca / Dito più veloce)
    if (mod.kind !== 'cards' && mod.kind !== 'song') {
      const stats = this.ensurePlayerAwardStats(session, playerId)
      const openedAt = session.state.stepOpenedAtMs ?? now
      const elapsedMs = Math.max(150, Math.min(30_000, now - openedAt))
      stats.responseTotalMs += elapsedMs
      stats.responseCount += 1
      if (!session.state.stepAnswerOrder) session.state.stepAnswerOrder = []
      if (!session.state.stepAnswerOrder.includes(playerId)) {
        session.state.stepAnswerOrder.push(playerId)
      }
    }

    let triesLeft: number | undefined
    let answerStepKey = answer.stepId
    if (mod.kind === 'song' && isSongListen) {
      const used = mod.data.attemptsUsed[playerId] ?? 0
      triesLeft = Math.max(0, SONG_MAX_TITLE_ATTEMPTS - used)
      answerStepKey = `${answer.stepId}:try-${used}`
    }

    const receipt: Receipt =
      triesLeft !== undefined
        ? { commandId: answer.commandId, revision: session.revision, ok: true, acceptedAtMs: now, triesLeft }
        : { commandId: answer.commandId, revision: session.revision, ok: true, acceptedAtMs: now }

    this.db.saveAnswerAndReceipt({
      sessionRow: this.toSessionRow(session),
      roundId: answer.roundId,
      stepId: answerStepKey,
      playerId,
      commandId: answer.commandId,
      payloadJson: JSON.stringify(answer.payload),
      acceptedAtMs: now,
      receipt,
    })

    if (stepResult === 'resolve') {
      this.resolveCurrentQuestion(session)
    } else if (stepResult === 'lock') {
      this.enterLockedPhase(session)
    } else if (stepResult === 'nextStep') {
      this.advanceSubStep(session, this.currentSubStepName(mod))
    } else {
      this.callbacks.onBroadcast(session.id)
    }

    return logReceipt(receipt)
  }

  private validateModuleInput(
    mod: ActiveModuleState,
    playerId: PlayerId,
    payload: unknown,
  ): { ok: true } | { ok: false, code: 'forbidden' | 'already_answered' | 'invalid' } {
    return validateModuleInput(mod, playerId, payload)
  }

  private applyModuleAnswer(
    mod: ActiveModuleState,
    playerId: PlayerId,
    payload: unknown,
  ): 'stay' | 'nextStep' | 'lock' | 'resolve' {
    return applyModuleAnswer(mod, playerId, payload)
  }

  private currentSubStepName(mod: ActiveModuleState): string {
    return currentSubStepName(mod)
  }

  private durationForCurrentOpenStep(mod: ActiveModuleState): number {
    return durationForCurrentOpenStep(mod, this.timings)
  }

  handleAdminControl(control: Control): Receipt {
    const session = this.activeSession
    if (!session || session.id !== control.sessionId) {
      return { commandId: control.commandId, revision: session?.revision ?? 0, ok: false, code: 'stale' }
    }

    const prior = this.db.getCommandLog<Receipt>(session.id, control.commandId)
    if (prior) {
      return prior
    }

    const now = this.now()
    const finish = (receipt: Receipt): Receipt => {
      this.db.saveCommandLog(session.id, control.commandId, receipt, now)
      return receipt
    }

    if (control.action === 'startRound') {
      if (session.phase !== 'lobby') {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'stale' })
      }
      const activeCount = this.countEligibleLobbyPlayers(session)

      // In modalità Serata, filtra i giochi della scaletta che richiedono più giocatori dei presenti
      if (session.mode.kind === 'party') {
        const baseGames = (session.state.basePartyGames ?? session.state.gameSchedule).filter((gid) => {
          const minP = getRegisteredGame(gid)?.minimumPlayers ?? PRICE_MIN_PLAYERS
          return activeCount >= minP
        })
        if (baseGames.length === 0) {
          return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
        }
        const blocks = Math.max(1, session.state.blockCount ?? 1)
        const nextSchedule: PlayableId[] = []
        const nextBoundaries: number[] = []
        for (let b = 0; b < blocks; b += 1) {
          const rot = b === 0 ? [...baseGames] : [...baseGames.slice(b % baseGames.length), ...baseGames.slice(0, b % baseGames.length)]
          if (b === 0 && session.state.cupsExtra && activeCount >= (getRegisteredGame('cups')?.minimumPlayers ?? 2)) {
            rot.splice(Math.min(2, rot.length), 0, 'cups')
          }
          nextSchedule.push(...rot)
          if (b < blocks - 1) nextBoundaries.push(nextSchedule.length - 1)
        }
        session.state.basePartyGames = baseGames
        session.state.gameSchedule = nextSchedule
        session.state.blockBoundaryIndices = nextBoundaries
        session.state.scheduleIndex = 0
        session.state.game = nextSchedule[0]!
        this.enterDrawPhase(session)
      } else {
        const minRequired = this.minimumPlayersForSession(session)
        if (activeCount < minRequired) {
          return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
        }
        this.enterIntroPhase(session)
      }
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'pause') {
      if (session.paused || session.phase === 'lobby' || session.phase === 'end') {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      this.pauseInternal(session)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'resume') {
      if (!session.paused) {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      this.resumeInternal(session)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'skip') {
      if (session.phase === 'lobby' || session.phase === 'end') {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      this.advanceOnSkip(session)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'merge') {
      const mod = session.state.activeModule
      if (
        session.phase !== 'locked' ||
        !mod ||
        mod.kind !== 'herd' ||
        session.state.roundId !== control.roundId
      ) {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'stale' })
      }
      const res = herdGameModule.tick(mod.data, { kind: 'merge', groupIds: control.groupIds })
      mod.data = res.state
      session.revision += 1
      session.updatedAtMs = now
      this.persistSession(session)
      this.callbacks.onBroadcast(session.id)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'finishAtBreak') {
      if (session.mode.kind !== 'party' || session.phase === 'lobby' || session.phase === 'end') {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      session.state.finishAtBreakRequested = true
      session.revision += 1
      session.updatedAtMs = now
      if (session.phase === 'break') {
        if (session.state.enableFinale) this.enterFinalePhase(session)
        else this.enterAwardsPhase(session)
      } else {
        this.persistSession(session)
        this.callbacks.onBroadcast(session.id)
      }
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'extendReveal10') {
      if (session.phase !== 'reveal' && session.phase !== 'standings') {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      const extraMs = 10_000
      if (session.paused) {
        session.remainingMs = Math.max(0, session.remainingMs ?? this.defaultPhaseMs(session)) + extraMs
      } else {
        const baseRemaining =
          session.closesAtMs !== null ? Math.max(0, session.closesAtMs - now) : this.defaultPhaseMs(session)
        const nextDuration = baseRemaining + extraMs
        if (session.phase === 'reveal') {
          this.schedulePhaseTimeout(session, nextDuration, () => this.afterReveal(session))
        } else {
          this.schedulePhaseTimeout(session, nextDuration, () => this.afterStandings(session))
        }
      }
      session.revision += 1
      session.updatedAtMs = now
      this.persistSession(session)
      this.callbacks.onBroadcast(session.id)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'extend15') {
      if (session.mode.kind !== 'party' || session.phase === 'lobby' || session.phase === 'end' || session.state.inFinale) {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      const currentBlock = this.currentBlockNumber(session)
      if (session.state.lastExtendedBlock === currentBlock) {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'stale' })
      }
      const rawAppendable = this.getExtendableGames(session)
      if (rawAppendable.length === 0) {
        return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
      }
      const prevLastIdx = session.state.gameSchedule.length - 1
      const prevLastGame = prevLastIdx >= 0 ? session.state.gameSchedule[prevLastIdx]! : null
      const ordered = this.orderGamesWithAlternation(rawAppendable, session.state.blockCount ?? 1, prevLastGame)
      const appendable = this.selectDurationTargetedExtensionBlock(session, ordered)
      const boundaries = session.state.blockBoundaryIndices ?? []
      if (prevLastIdx >= 0 && !boundaries.includes(prevLastIdx)) {
        boundaries.push(prevLastIdx)
      }
      session.state.blockBoundaryIndices = boundaries
      session.state.gameSchedule.push(...appendable)
      session.state.blockCount = (session.state.blockCount ?? 1) + 1
      session.state.lastExtendedBlock = currentBlock
      session.state.finishAtBreakRequested = false
      session.revision += 1
      session.updatedAtMs = now
      this.persistSession(session)
      this.callbacks.onBroadcast(session.id)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'discardTake') {
      const idx = session.state.takesQueue.findIndex((t) => t.isGuestSubmitted)
      if (idx !== -1) {
        session.state.takesQueue.splice(idx, 1)
      }
      session.revision += 1
      session.updatedAtMs = now
      this.persistSession(session)
      this.callbacks.onBroadcast(session.id)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'muteJokes') {
      session.state.muteJokes = control.value
      session.revision += 1
      session.updatedAtMs = now
      this.persistSession(session)
      this.callbacks.onBroadcast(session.id)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    if (control.action === 'toggleQr') {
      session.state.showQrOverride = control.value
      session.revision += 1
      session.updatedAtMs = now
      this.persistSession(session)
      this.callbacks.onBroadcast(session.id)
      return finish({ commandId: control.commandId, revision: session.revision, ok: true, acceptedAtMs: now })
    }

    return finish({ commandId: control.commandId, revision: session.revision, ok: false, code: 'invalid' })
  }

  private countEligibleLobbyPlayers(session: RuntimeSession): number {
    let count = 0
    for (const p of session.players.values()) {
      if (!p.spectator) count += 1
    }
    return count
  }

  private getEligiblePlayerIds(session: RuntimeSession): PlayerId[] {
    const ids: PlayerId[] = []
    for (const p of session.players.values()) {
      if (!p.spectator) ids.push(p.playerId)
    }
    return ids
  }

  private defaultPhaseMs(session: RuntimeSession): number {
    switch (session.phase) {
      case 'draw':
        return this.timings.drawMs
      case 'intro':
        return this.timings.introMs
      case 'open':
        return session.state.activeModule
          ? this.durationForCurrentOpenStep(session.state.activeModule)
          : this.timings.openMs
      case 'locked':
        return this.lockDuration(session)
      case 'reveal':
        return this.timings.revealMs
      case 'standings':
        return this.timings.standingsMs
      case 'break':
        return this.timings.breakMs
      default:
        return 3_000
    }
  }

  private schedulePhaseTimeout(session: RuntimeSession, durationMs: number, onExpire: () => void): void {
    this.clearPhaseTimer()
    const now = this.now()
    session.paused = false
    session.remainingMs = durationMs
    session.closesAtMs = now + durationMs
    this.phaseTimer = setTimeout(() => {
      this.phaseTimer = null
      if (this.disposed || this.activeSession?.id !== session.id || session.paused) return
      onExpire()
    }, durationMs)
  }

  private currentScheduledGame(session: RuntimeSession): PlayableId | null {
    return session.state.gameSchedule[session.state.scheduleIndex] ?? null
  }

  private getConnectedPreferredIds(session: RuntimeSession, candidates: readonly PlayerId[]): PlayerId[] {
    const connected = candidates.filter((id) => session.players.get(id)?.connected)
    return connected.length > 0 ? connected : [...candidates]
  }

  private nextQueueCursor(session: RuntimeSession, game: PlayableId): number {
    if (!session.state.gameQueueCursors) session.state.gameQueueCursors = {}
    const cursor = session.state.gameQueueCursors[game] ?? 0
    session.state.gameQueueCursors[game] = cursor + 1
    return cursor
  }

  private remainingQuestionsForGame(session: RuntimeSession, game: PlayableId): number {
    const cursor = session.state.gameQueueCursors?.[game] ?? 0
    const total = this.queueLengthForGame(session, game)
    const finaleReserve =
      game === 'price' &&
      total > 3 &&
      session.mode.kind === 'party' &&
      session.state.enableFinale &&
      !session.state.inFinale
        ? 3
        : 0
    if (game === 'hues' || game === 'cups') {
      return Math.max(6, total - cursor)
    }
    return Math.max(0, total - cursor - finaleReserve)
  }

  private currentBlockNumber(session: RuntimeSession): number {
    const boundaries = session.state.blockBoundaryIndices ?? []
    return boundaries.filter((idx) => idx < session.state.scheduleIndex).length + 1
  }

  private questionsForGameInParty(session: RuntimeSession, game: PlayableId): number {
    const base = Math.max(1, session.state.questionTotal || 1)
    if (session.mode.kind !== 'party') return base
    if (game === 'cups' && session.state.cupsExtra) return 1
    if (game === 'sketch') return 1 // a 15 giocatori 1 mano = ~120s di soli tratti + discussione + voto
    if (game === 'roll') return 1 // upload 45s + galleria a pagine + voto
    if (game === 'frames') return Math.min(base, 2) // 3 fotogrammi progressivi per opera
    return base
  }

  private estimateGameMancheMs(session: RuntimeSession, game: PlayableId): number {
    const activePlayers = Math.max(2, this.countEligibleLobbyPlayers(session))
    const qCount = this.questionsForGameInParty(session, game)
    const intro = this.timings.introRecallMs
    const perQBase = this.timings.revealMs
    let openPerQ = this.timings.openMs
    switch (game) {
      case 'higher': openPerQ = this.timings.higherOpenMs + this.timings.higherLockMs; break
      case 'price': openPerQ = this.timings.openMs + this.timings.priceLockMs; break
      case 'takes': openPerQ = this.timings.takesVoteMs + this.timings.takesEstimateMs; break
      case 'herd': openPerQ = this.timings.herdOpenMs + this.timings.herdLockMergeMs; break
      case 'hues': openPerQ = this.timings.huesClueMs + this.timings.huesGuessMs; break
      case 'cups': openPerQ = this.timings.cupsPeekMs + this.timings.cupsLockMs + 5_000 + this.timings.cupsPickMs; break
      case 'song': openPerQ = this.timings.songListenMs + this.timings.songVoteMs; break
      case 'year': openPerQ = this.timings.yearOpenMs + this.timings.yearLockMs; break
      case 'roll': openPerQ = this.timings.rollUploadMs + Math.max(this.timings.rollVoteMs, Math.ceil(activePlayers / 5) * 10_000 + 8_000); break
      case 'sketch': openPerQ = activePlayers * this.timings.sketchTurnMs + this.timings.sketchDiscussMs + this.timings.sketchVoteMs; break
      case 'age': openPerQ = this.timings.ageFirstMs + this.timings.ageClueMs; break
      case 'frames': openPerQ = this.timings.framesStepMs * 3; break
    }
    return this.timings.drawMs + intro + qCount * (openPerQ + perQBase) + this.timings.standingsMs
  }

  /**
   * T10-A2: seleziona un blocco estensione mirato a 12–18 minuti reali in base a partecipanti e contenuti residui.
   * Con scalette ridotte (<= 3 giochi) mantiene tutti i giochi estendibili disponibili.
   */
  private selectDurationTargetedExtensionBlock(session: RuntimeSession, ordered: readonly PlayableId[]): PlayableId[] {
    if (ordered.length <= 3) return [...ordered]
    const TARGET_MIN_MS = 12 * 60_000
    const TARGET_MAX_MS = 18 * 60_000
    const picked: PlayableId[] = []
    let accMs = 0
    for (const gid of ordered) {
      const est = this.estimateGameMancheMs(session, gid)
      if (picked.length >= 2 && accMs + est > TARGET_MAX_MS) {
        if (accMs >= TARGET_MIN_MS) break
      }
      picked.push(gid)
      accMs += est
      if (accMs >= TARGET_MIN_MS && picked.length >= 3) break
    }
    return picked.length > 0 ? picked : [ordered[0]!]
  }

  private queuedQuestionsForGame(session: RuntimeSession, game: PlayableId): number {
    const qTotal = this.questionsForGameInParty(session, game)
    let queued = 0

    // Quesiti non ancora estratti della manche corrente
    if (
      session.state.game === game &&
      !session.state.inFinale &&
      session.phase !== 'lobby' &&
      session.phase !== 'standings' &&
      session.phase !== 'break' &&
      session.phase !== 'finale' &&
      session.phase !== 'awards' &&
      session.phase !== 'end'
    ) {
      if (session.phase === 'draw') {
        queued += qTotal
      } else {
        queued += Math.max(0, qTotal - (session.state.questionIndex + 1))
      }
    }

    // Manche già accodate nei blocchi successivi (strettamente dopo scheduleIndex)
    for (let i = session.state.scheduleIndex + 1; i < session.state.gameSchedule.length; i += 1) {
      if (session.state.gameSchedule[i] === game) {
        queued += qTotal
      }
    }

    return queued
  }

  private availableUnscheduledQuestionsForGame(session: RuntimeSession, game: PlayableId): number {
    if (game === 'hues' || game === 'cups') {
      return Math.max(6, this.remainingQuestionsForGame(session, game))
    }
    const cursor = session.state.gameQueueCursors?.[game] ?? 0
    const total = this.queueLengthForGame(session, game)
    // Protegge sempre i 3 annunci inediti del Finale in modalità Serata quando il finale è attivo
    const finaleReserve =
      game === 'price' && session.mode.kind === 'party' && session.state.enableFinale && !session.state.inFinale
        ? 3
        : 0
    const remaining = Math.max(0, total - cursor - finaleReserve)
    const queued = this.queuedQuestionsForGame(session, game)
    return Math.max(0, remaining - queued)
  }

  /**
   * Alternanza categorie input per blocchi ed estensioni +15 min (ROADMAP §Durata e alternanza):
   * - scelta immediata (higher, cups) -> stima (price) -> conversazione (takes, herd) -> creatività/ascolto (hues, song)
   * - evita due giochi della stessa categoria o ripetizione sul confine tra blocchi consecutivi.
   */
  private orderGamesWithAlternation(
    games: readonly PlayableId[],
    blockIndex: number,
    prevLastGame: PlayableId | null,
  ): PlayableId[] {
    if (games.length <= 1) return [...games]
    // Preserva l'ordine esplicito sul primo blocco per scalette brevi/mirate (<= 3 giochi)
    if (blockIndex === 0 && games.length <= 3) return [...games]

    const categoryOf = (g: PlayableId): 'choice' | 'estimate' | 'social' | 'creative' => {
      switch (g) {
        case 'higher':
        case 'cups':
        case 'frames':
          return 'choice'
        case 'price':
        case 'year':
        case 'age':
          return 'estimate'
        case 'takes':
        case 'herd':
        case 'roll':
          return 'social'
        case 'hues':
        case 'song':
        case 'sketch':
          return 'creative'
      }
    }

    const rotated =
      blockIndex === 0
        ? [...games]
        : [...games.slice(blockIndex % games.length), ...games.slice(0, blockIndex % games.length)]

    const pool = [...rotated]
    const result: PlayableId[] = []

    if (blockIndex === 0) {
      // Apertura consigliata: scelta immediata -> stima -> conversazione
      const openingOrder: ('choice' | 'estimate' | 'social' | 'creative')[] = [
        'choice',
        'estimate',
        'social',
        'creative',
      ]
      for (const wantedCat of openingOrder) {
        const idx = pool.findIndex((g) => categoryOf(g) === wantedCat)
        if (idx >= 0) {
          result.push(pool.splice(idx, 1)[0]!)
        }
      }
    }

    while (pool.length > 0) {
      const last = result.length > 0 ? result[result.length - 1]! : prevLastGame
      const lastCat = last ? categoryOf(last) : null
      let pickIdx = pool.findIndex((g) => g !== last && categoryOf(g) !== lastCat)
      if (pickIdx < 0) {
        pickIdx = pool.findIndex((g) => g !== last)
      }
      if (pickIdx < 0) pickIdx = 0
      result.push(pool.splice(pickIdx, 1)[0]!)
    }

    return result
  }

  private getExtendableGames(session: RuntimeSession): PlayableId[] {
    if (
      session.mode.kind !== 'party' ||
      session.phase === 'lobby' ||
      session.phase === 'end' ||
      session.state.inFinale
    ) {
      return []
    }
    const currentBlock = this.currentBlockNumber(session)
    if (session.state.lastExtendedBlock === currentBlock) {
      return []
    }
    const activeCount = this.countEligibleLobbyPlayers(session)
    const baseGames = session.state.basePartyGames ?? [...new Set(session.state.gameSchedule)]
    return baseGames.filter((gid) => {
      const minP = getRegisteredGame(gid)?.minimumPlayers ?? PRICE_MIN_PLAYERS
      return activeCount >= minP && this.availableUnscheduledQuestionsForGame(session, gid) > 0
    })
  }

  private resolveUniquePlayerName(
    session: RuntimeSession,
    rawName: string,
  ): { assignedName: string, renamedPlayer?: RuntimePlayer } {
    const MAX_LEN = 28
    const norm = (s: string) => s.trim().toLocaleLowerCase('it-IT')
    const base = rawName.trim().slice(0, MAX_LEN)
    const baseNorm = norm(base)
    const existingPlayers = [...session.players.values()]
    const usedNames = new Set(existingPlayers.map((p) => norm(p.name)))

    const makeNumbered = (prefix: string, n: number): string => {
      const suffix = ` ${n}`
      const trimmedPrefix = prefix.slice(0, Math.max(1, MAX_LEN - suffix.length)).trimEnd()
      return `${trimmedPrefix}${suffix}`
    }

    const exactMatch = existingPlayers.find((p) => norm(p.name) === baseNorm)
    const hasNumberedSeries = usedNames.has(norm(makeNumbered(base, 1)))

    if (!exactMatch && !hasNumberedSeries) {
      return { assignedName: base }
    }

    let renamedPlayer: RuntimePlayer | undefined
    if (exactMatch && !hasNumberedSeries) {
      const candidate1 = makeNumbered(exactMatch.name, 1)
      if (!usedNames.has(norm(candidate1))) {
        usedNames.delete(norm(exactMatch.name))
        exactMatch.name = candidate1
        usedNames.add(norm(candidate1))
        renamedPlayer = exactMatch
      }
    }

    let n = 2
    while (usedNames.has(norm(makeNumbered(base, n)))) {
      n += 1
    }
    return { assignedName: makeNumbered(base, n), renamedPlayer }
  }

  private createModuleForQuestion(
    session: RuntimeSession,
    game: PlayableId,
    questionIndex: number,
  ): ActiveModuleState | null {
    const eligible = this.getEligiblePlayerIds(session)
    const priorScores: Record<PlayerId, number> = {}
    for (const p of session.players.values()) priorScores[p.playerId] = p.points

    const roundId = `${game}-m${session.state.scheduleIndex + 1}-q${questionIndex + 1}`
    const ctx = {
      sessionId: session.id,
      roundId,
      active: eligible,
      mode: session.mode,
      priorScores,
      draws: this.drawsProvider(4),
    }

    if (game === 'price') {
      session.state.priceQueue = filterAvailablePriceQuestions(session.state.priceQueue)
      const cursor = this.nextQueueCursor(session, 'price')
      const reserve = session.mode.kind === 'party' && session.state.enableFinale && !session.state.inFinale ? 3 : 0
      const usableLen =
        session.state.priceQueue.length > reserve ? session.state.priceQueue.length - reserve : session.state.priceQueue.length
      const q = cursor < usableLen ? session.state.priceQueue[cursor] : undefined
      if (!q) return null
      if (!session.state.usedPriceIds.includes(q.id)) {
        session.state.usedPriceIds.push(q.id)
      }
      return { kind: 'price', data: priceGameModule.create(ctx, q) }
    }
    if (game === 'higher') {
      const cursor = this.nextQueueCursor(session, 'higher')
      const q = session.state.higherQueue[cursor]
      if (!q) return null
      return { kind: 'higher', data: higherGameModule.create(ctx, q) }
    }
    if (game === 'takes') {
      const cursor = this.nextQueueCursor(session, 'takes')
      const q = session.state.takesQueue[cursor]
      if (!q) return null
      return { kind: 'takes', data: takesGameModule.create(ctx, q) }
    }
    if (game === 'herd') {
      const cursor = this.nextQueueCursor(session, 'herd')
      const q = session.state.herdQueue[cursor]
      if (!q) return null
      return { kind: 'herd', data: herdGameModule.create(ctx, q) }
    }
    if (game === 'song') {
      session.state.songQueue = filterAvailableSongQuestions(session.state.songQueue)
      const cursor = this.nextQueueCursor(session, 'song')
      const q = session.state.songQueue[cursor]
      if (!q) return null
      return { kind: 'song', data: songGameModule.create(ctx, q) }
    }
    if (game === 'hues') {
      const cursor = this.nextQueueCursor(session, 'hues')
      if (cursor >= session.state.huesQueue.length) {
        session.state.huesQueue.push(...loadHuesRounds())
      }
      const q = session.state.huesQueue[cursor]
      if (!q) return null
      const st = huesGameModule.create(ctx, q)
      // A6: evita di assegnare il suggeritore a un giocatore disconnesso se ci sono giocatori connessi
      if (!session.players.get(st.clueGiverId)?.connected) {
        const connected = this.getConnectedPreferredIds(session, st.eligible)
        if (connected.length > 0 && connected[0] !== st.clueGiverId) {
          st.clueGiverId = connected[0]!
        }
      }
      return { kind: 'hues', data: st }
    }
    if (game === 'cups') {
      const cursor = this.nextQueueCursor(session, 'cups')
      if (cursor >= session.state.cupsQueue.length) {
        session.state.cupsQueue.push(...loadCupsRounds())
      }
      const q = session.state.cupsQueue[cursor]
      if (!q) return null
      return { kind: 'cups', data: cupsGameModule.create(ctx, q) }
    }
    if (game === 'year') {
      const cursor = this.nextQueueCursor(session, 'year')
      const q = session.state.yearQueue?.[cursor]
      if (!q) return null
      return { kind: 'year', data: yearGameModule.create(ctx, q) }
    }
    if (game === 'roll') {
      const cursor = this.nextQueueCursor(session, 'roll')
      const q = session.state.rollQueue?.[cursor]
      if (!q || ctx.active.length < 3) return null
      return { kind: 'roll', data: rollGameModule.create(ctx, q) }
    }
    if (game === 'sketch') {
      const cursor = this.nextQueueCursor(session, 'sketch')
      const q = session.state.sketchQueue?.[cursor]
      if (!q || ctx.active.length < 4) return null
      return { kind: 'sketch', data: sketchGameModule.create(ctx, q) }
    }
    if (game === 'age') {
      const cursor = this.nextQueueCursor(session, 'age')
      const q = session.state.ageQueue?.[cursor]
      if (!q) return null
      return { kind: 'age', data: ageGameModule.create(ctx, q) }
    }
    if (game === 'frames') {
      const cursor = this.nextQueueCursor(session, 'frames')
      const q = session.state.framesQueue?.[cursor]
      if (!q) return null
      return { kind: 'frames', data: framesGameModule.create(ctx, q) }
    }
    return null
  }

  private enterDrawPhase(session: RuntimeSession): void {
    const game = this.currentScheduledGame(session)
    if (!game) {
      this.enterEndPhase(session)
      return
    }
    const now = this.now()
    session.phase = 'draw'
    session.status = 'active'
    session.state.game = game
    session.state.questionIndex = 0
    session.state.cancelledInManche = 0
    session.state.mancheEarnedPoints = {}
    session.state.roundFractionSums = {}
    session.state.roundCreditedPoints = {}
    session.state.mancheAnsweredPlayerIds = []
    session.revision += 1
    session.updatedAtMs = now
    this.schedulePhaseTimeout(session, this.timings.drawMs, () => {
      this.enterIntroPhase(session)
    })
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private enterIntroPhase(session: RuntimeSession): void {
    const game = this.currentScheduledGame(session)
    if (!game) {
      this.enterEndPhase(session)
      return
    }

    const now = this.now()
    const mod = this.createModuleForQuestion(session, game, session.state.questionIndex)
    if (!mod) {
      this.advanceToNextGameOrEnd(session)
      return
    }

    const roundId = mod.data.roundId
    const stepName = this.currentSubStepName(mod)
    session.state.game = game
    session.state.roundId = roundId
    session.state.stepSeq = 1
    session.state.stepName = stepName
    session.state.stepId = `${roundId}-${stepName}`
    session.state.roundResolved = false
    session.state.activeModule = mod
    session.state.songLastAttemptAtMs = {}

    if (!session.state.seenGameIntros) session.state.seenGameIntros = []
    const isFirstIntro = !session.state.seenGameIntros.includes(game)
    if (isFirstIntro) {
      session.state.seenGameIntros.push(game)
    }

    session.phase = 'intro'
    session.status = 'active'
    session.revision += 1
    session.updatedAtMs = now

    // A5: prima apparizione usa durata tutorial reale (6-12s) senza troncarla a 5s; richiami usano introRecallMs.
    // Nei test automatici con timings.introMs personalizzato (< DEFAULT), rispetta l'override esplicito.
    const hasCustomIntroOverride = this.timings.introMs !== DEFAULT_TIMINGS.introMs
    const introMs = hasCustomIntroOverride
      ? this.timings.introMs
      : isFirstIntro
        ? GAME_FIRST_INTRO_MS[game]
        : this.timings.introRecallMs

    this.schedulePhaseTimeout(session, introMs, () => {
      this.enterOpenPhase(session)
    })
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private enterOpenPhase(session: RuntimeSession): void {
    const now = this.now()
    if (!session.state.activeModule || session.state.roundResolved) {
      const game = this.currentScheduledGame(session)
      if (!game) {
        this.enterStandingsPhase(session)
        return
      }
      const mod = this.createModuleForQuestion(session, game, session.state.questionIndex)
      if (!mod) {
        this.enterStandingsPhase(session)
        return
      }
      const stepName = this.currentSubStepName(mod)
      session.state.game = game
      session.state.roundId = mod.data.roundId
      session.state.stepSeq = 1
      session.state.stepName = stepName
      session.state.stepId = `${mod.data.roundId}-${stepName}`
      session.state.roundResolved = false
      session.state.activeModule = mod
      session.state.songLastAttemptAtMs = {}
    } else if (session.state.activeModule.kind !== 'cards') {
      // Congela gli aventi diritto all'apertura (includendo chi è entrato in draw/intro)
      const eligible = this.getEligiblePlayerIds(session)
      session.state.activeModule.data.eligible = eligible
    }

    const mod = session.state.activeModule!
    if (!session.state.inFinale && mod.kind !== 'cards') {
      session.state.firstGameStarted = true
    }
    session.phase = 'open'
    session.status = 'active'
    session.revision += 1
    session.updatedAtMs = now
    session.state.stepOpenedAtMs = now
    session.state.stepAnswerOrder = []
    const duration = this.durationForCurrentOpenStep(mod)
    this.schedulePhaseTimeout(session, duration, () => this.handleOpenDeadline(session))
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private advanceSubStep(session: RuntimeSession, nextStepName: string): void {
    const mod = session.state.activeModule
    if (!mod) return
    const now = this.now()
    if (mod.kind === 'cups' && nextStepName === 'shuffle') {
      mod.data.shuffleStartedAtMs = now
    }
    this.recordStepLastAnswerer(session)
    session.state.stepSeq += 1
    session.state.stepName = nextStepName
    session.state.stepId = `${session.state.roundId}-${nextStepName}-${session.state.stepSeq}`
    session.state.songLastAttemptAtMs = {}
    session.phase = 'open'
    session.revision += 1
    session.updatedAtMs = now
    session.state.stepOpenedAtMs = now
    session.state.stepAnswerOrder = []
    const duration = this.durationForCurrentOpenStep(mod)
    this.schedulePhaseTimeout(session, duration, () => this.handleOpenDeadline(session))
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private lockDuration(session: RuntimeSession): number {
    switch (session.state.activeModule?.kind) {
      case 'cups': return this.timings.cupsLockMs
      case 'year': return this.timings.yearLockMs
      case 'price': return this.timings.priceLockMs
      case 'higher': return this.timings.higherLockMs
      default: return this.timings.herdLockMergeMs
    }
  }

  private enterLockedPhase(session: RuntimeSession): void {
    const now = this.now()
    session.phase = 'locked'
    session.revision += 1
    session.updatedAtMs = now
    this.schedulePhaseTimeout(session, this.lockDuration(session), () => {
      if (session.state.activeModule?.kind === 'herd') {
        const res = herdGameModule.tick(session.state.activeModule.data, { kind: 'deadline' })
        session.state.activeModule.data = res.state
      }
      this.resolveCurrentQuestion(session)
    })
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private handleOpenDeadline(session: RuntimeSession): void {
    const mod = session.state.activeModule
    if (!mod || session.state.roundResolved) return

    const action = tickModuleDeadline(mod)
    if (action === 'nextStep') {
      this.advanceSubStep(session, this.currentSubStepName(mod))
    } else if (action === 'lock') {
      this.enterLockedPhase(session)
    } else if (action === 'resolve') {
      this.resolveCurrentQuestion(session)
    }
  }

  private computeModuleOutcome(mod: ActiveModuleState) {
    return computeModuleOutcome(mod)
  }

  private didPlayerAnswerCurrent(mod: ActiveModuleState, playerId: PlayerId): boolean {
    return didPlayerAnswerCurrent(mod, playerId)
  }

  private resolveCurrentQuestion(session: RuntimeSession): void {
    const mod = session.state.activeModule
    if (session.state.roundResolved || !mod) return
    this.clearPhaseTimer()
    const preview = mod.kind === 'higher' || (mod.kind === 'cups' && Object.keys(mod.data.picks).length > 0) || (mod.kind === 'year' && Object.keys(mod.data.estimates).length > 0) || (mod.kind === 'price' && Object.keys(mod.data.estimates).length >= 2)
    if (preview && session.phase === 'open' && this.lockDuration(session) > 0) {
      this.enterLockedPhase(session)
      return
    }

    const now = this.now()
    const outcome = this.computeModuleOutcome(mod)
    const isCancelled = isCancelledModule(mod)
    if (isCancelled && !session.state.inFinale && mod.kind !== 'cards') {
      session.state.cancelledInManche = (session.state.cancelledInManche ?? 0) + 1
    }
    const questionTotal = Math.max(
      1,
      session.state.questionTotal - (isCancelled ? 0 : (session.state.cancelledInManche ?? 0)),
    )
    const roundId = session.state.roundId ?? `${mod.kind}-r1`
    const stepId = session.state.stepId ?? `${roundId}-end`
    const isIntermezzo = mod.kind === 'cards'
    const isOrdinaryManche = !isIntermezzo && !session.state.inFinale
    const comebackAwardedNow = new Set<PlayerId>()

    // Traccia statistiche verificabili per le pagelle finali
    this.recordStepLastAnswerer(session)
    for (const fact of outcome.facts) {
      if (fact.id === 'price.exact' && fact.data && typeof fact.data === 'object') {
        const pid = (fact.data as { playerId?: string }).playerId
        if (pid && !session.state.exactPriceHits.includes(pid)) session.state.exactPriceHits.push(pid)
      } else if (fact.id === 'herd.pinkCow' && fact.data && typeof fact.data === 'object') {
        const pids = (fact.data as { playerIds?: string[] }).playerIds ?? []
        for (const pid of pids) {
          if (!session.state.pinkCowHits.includes(pid)) session.state.pinkCowHits.push(pid)
          this.ensurePlayerAwardStats(session, pid).pinkCowCount += 1
        }
      }
    }

    if (!isCancelled) {
      if (mod.kind === 'price') {
        const target = mod.data.question.priceCents
        for (const [pid, cents] of Object.entries(mod.data.estimates)) {
          const diff = Math.abs(cents - target)
          const st = this.ensurePlayerAwardStats(session, pid)
          if (st.bestPriceDiffCents === null || diff < st.bestPriceDiffCents) st.bestPriceDiffCents = diff
          if (st.worstPriceDiffCents === null || diff > st.worstPriceDiffCents) st.worstPriceDiffCents = diff
        }
      } else if (mod.kind === 'herd') {
        for (const [pid, frac] of Object.entries(outcome.fractions)) {
          if (frac >= 0.99) this.ensurePlayerAwardStats(session, pid).herdWins += 1
        }
      } else if (mod.kind === 'higher' || mod.kind === 'takes') {
        for (const [pid, frac] of Object.entries(outcome.fractions)) {
          if (frac >= 0.85) this.ensurePlayerAwardStats(session, pid).oracleHits += 1
        }
      } else if (mod.kind === 'cups') {
        for (const [pid, frac] of Object.entries(outcome.fractions)) {
          if (frac >= 0.99) this.ensurePlayerAwardStats(session, pid).luckyWins += 1
        }
      } else if (mod.kind === 'song' && mod.data.winnerId) {
        this.ensurePlayerAwardStats(session, mod.data.winnerId).songWins += 1
      } else if (mod.kind === 'cards') {
        if (outcome.cardBonus && outcome.cardBonus.points > 0) {
          this.ensurePlayerAwardStats(session, outcome.cardBonus.playerId).luckyWins += 1
        } else if (outcome.groupBonuses) {
          for (const b of outcome.groupBonuses) {
            if (b.points > 0) this.ensurePlayerAwardStats(session, b.playerId).luckyWins += 1
          }
        }
      }
    }

    const ledgerEntries: LedgerEntryInput[] = []
    const playerUpdates: { playerId: string, spectator: number, missedQuestions: number, lastDelta: number }[] = []
    const deltasByPlayer: Record<PlayerId, number> = {}

    // Mappa bonus intermezzo (mai cardBonus e groupBonuses insieme!)
    const intermezzoBonusByPlayer = new Map<PlayerId, { points: number, reason: string }>()
    if (outcome.cardBonus && outcome.cardBonus.points > 0) {
      intermezzoBonusByPlayer.set(outcome.cardBonus.playerId, {
        points: outcome.cardBonus.points,
        reason: 'intermezzo.cards',
      })
    } else if (outcome.groupBonuses) {
      for (const b of outcome.groupBonuses) {
        if (b.points > 0) {
          intermezzoBonusByPlayer.set(b.playerId, { points: b.points, reason: b.reason })
        }
      }
    }

    for (const player of session.players.values()) {
      const wasEligible = mod.data.eligible.includes(player.playerId)
      const answered = this.didPlayerAnswerCurrent(mod, player.playerId)
      let delta = 0

      if (isIntermezzo) {
        const bonus = intermezzoBonusByPlayer.get(player.playerId)
        if (bonus) {
          delta = bonus.points
          ledgerEntries.push({
            sessionId: session.id,
            eventId: `${roundId}:intermezzo`,
            playerId: player.playerId,
            reason: bonus.reason,
            points: bonus.points,
            createdAtMs: now,
          })
        }
      } else if (wasEligible) {
        const fraction = isCancelled ? 0 : (outcome.fractions[player.playerId] ?? 0)
        const prevSum = session.state.roundFractionSums[player.playerId] ?? 0
        const nextSum = prevSum + fraction
        const prevCredited = session.state.roundCreditedPoints[player.playerId] ?? 0
        const nextTotalForManche = Math.round((100 * nextSum) / questionTotal)
        delta = isCancelled ? 0 : Math.max(0, nextTotalForManche - prevCredited)

        session.state.roundFractionSums[player.playerId] = nextSum
        session.state.roundCreditedPoints[player.playerId] = prevCredited + delta

        if (answered) {
          player.missedQuestions = 0
        } else if (shouldCountUnansweredAsAbsence(mod, player.connected)) {
          player.missedQuestions += 1
          if (player.missedQuestions >= 2) {
            player.spectator = true
          }
        }

        if (delta > 0) {
          ledgerEntries.push({
            sessionId: session.id,
            eventId: `${roundId}:${stepId}`,
            playerId: player.playerId,
            reason: session.state.inFinale ? 'finale.round' : `${mod.kind}.round`,
            points: delta,
            createdAtMs: now,
          })
        }

        // Bonus rientro +5 una tantum: solo Serata ordinaria (no finale/intermezzi/singola), frazione >= 0.8
        if (
          !isCancelled &&
          isOrdinaryManche &&
          session.mode.kind === 'party' &&
          session.state.comebackBonusEnabled &&
          fraction >= 0.8 &&
          session.state.comebackEligibleIds.includes(player.playerId) &&
          !session.state.comebackAwardedIds.includes(player.playerId)
        ) {
          session.state.comebackAwardedIds.push(player.playerId)
          session.state.comebackEligibleIds = session.state.comebackEligibleIds.filter(
            (id) => id !== player.playerId,
          )
          comebackAwardedNow.add(player.playerId)
          delta += 5
          ledgerEntries.push({
            sessionId: session.id,
            eventId: 'comeback',
            playerId: player.playerId,
            reason: 'comeback.bonus',
            points: 5,
            createdAtMs: now,
          })
        }

        if (!session.state.mancheEarnedPoints) session.state.mancheEarnedPoints = {}
        session.state.mancheEarnedPoints[player.playerId] =
          (session.state.mancheEarnedPoints[player.playerId] ?? 0) + delta

        if (
          delta > 0 &&
          (!session.state.bestSingleDelta || delta > session.state.bestSingleDelta.delta)
        ) {
          session.state.bestSingleDelta = { playerId: player.playerId, delta }
        }
      }

      deltasByPlayer[player.playerId] = delta
      player.lastDelta = delta
      playerUpdates.push({
        playerId: player.playerId,
        spectator: player.spectator ? 1 : 0,
        missedQuestions: player.missedQuestions,
        lastDelta: delta,
      })
    }

    session.state.roundResolved = true
    mod.data.resolved = true
    session.phase = 'reveal'
    session.revision += 1
    session.updatedAtMs = now

    const revealDurationMs = this.computeRevealDurationMs(mod, outcome, isCancelled)
    this.schedulePhaseTimeout(session, revealDurationMs, () => {
      this.afterReveal(session)
    })

    const updatedTotals = this.db.applyLedgerAndSaveSession({
      sessionRow: this.toSessionRow(session),
      entries: ledgerEntries,
      playerUpdates,
    })

    for (const player of session.players.values()) {
      player.points = updatedTotals[player.playerId] ?? player.points
    }

    const ranked = this.computeRankedPlayers(session)
    const rankCounts = new Map<number, number>()
    for (const r of ranked) rankCounts.set(r.rank, (rankCounts.get(r.rank) ?? 0) + 1)

    const playersById = new Map<PlayerId, OutcomePeerInfo>()
    for (const p of session.players.values()) {
      playersById.set(p.playerId, {
        playerId: p.playerId,
        name: p.name,
        avatarId: p.avatarId,
        selfieUrl: p.selfieUrl,
      })
    }

    for (const r of ranked) {
      const delta = deltasByPlayer[r.playerId] ?? 0
      const wasEligible = mod.data.eligible.includes(r.playerId)
      const answered = this.didPlayerAnswerCurrent(mod, r.playerId)
      const estimateCents =
        mod.kind === 'price' && typeof mod.data.estimates[r.playerId] === 'number'
          ? mod.data.estimates[r.playerId]!
          : null
      const targetPriceCents = mod.kind === 'price' ? mod.data.question.priceCents : null
      const fraction = !isIntermezzo ? (outcome.fractions[r.playerId] ?? 0) : null

      const rich = buildRichPersonalOutcomeData({
        mod,
        outcome,
        playerId: r.playerId,
        wasEligible,
        answered,
        delta,
        fraction,
        isCancelled,
        playersById,
      })
      const summary = comebackAwardedNow.has(r.playerId)
        ? `${rich.summary} · +5 bonus rientro`
        : rich.summary

      session.state.lastPersonalOutcomes[r.playerId] = {
        game: mod.kind,
        roundId,
        stepId,
        answered,
        status: rich.status,
        groupResult: mod.kind === 'higher' ? {
          correct: mod.data.eligible.filter(id => (outcome.fractions[id] ?? 0) > 0).length,
          total: mod.data.eligible.length,
        } : undefined,
        summary,
        choiceLabel: rich.choiceLabel,
        solutionLabel: rich.solutionLabel,
        comparison: rich.comparison,
        peers: rich.peers,
        peersTotalCount: rich.peersTotalCount,
        playerCount: ranked.length,
        estimateCents,
        targetPriceCents,
        fraction,
        pointsDelta: delta,
        totalPoints: r.points,
        rank: r.rank,
        tied: ranked.length > 1 && (rankCounts.get(r.rank) ?? 0) > 1,
      }
    }

    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private computeRevealDurationMs(
    mod: ActiveModuleState,
    outcome: Outcome,
    isCancelled: boolean,
  ): number {
    if (isCancelled || mod.kind === 'cards') return this.timings.revealMs
    const eligibleCount = mod.data.eligible.length
    if (eligibleCount < 2) return this.timings.revealMs

    if (mod.kind === 'roll' && this.timings.revealMs === DEFAULT_TIMINGS.revealMs) {
      return Math.max(this.timings.revealMs, Math.ceil(mod.data.gallery.length / 5) * 4500)
    }
    const highWinners = mod.data.eligible.filter((pid) => (outcome.fractions[pid] ?? 0) >= 0.8).length
    if (mod.kind === 'higher' && this.timings.revealMs === DEFAULT_TIMINGS.revealMs) {
      if (highWinners === 1 && eligibleCount >= 4) return 11_000
      if (highWinners === 0 || highWinners === eligibleCount || highWinners === 1) return 8_000
      return 4_800
    }
    if (this.timings.revealMs === DEFAULT_TIMINGS.revealMs && mod.kind !== 'roll' && mod.kind !== 'sketch') {
      if (mod.kind === 'hues' || mod.kind === 'herd') return eligibleCount > 8 ? 8500 : 6500
      if (mod.kind === 'song' && mod.data.performed) return 7200
      if (highWinners === 1 && eligibleCount >= 4) return 8500
      if (highWinners === 0 || highWinners === eligibleCount) return 6500
      if (mod.kind === 'price' || mod.kind === 'takes') return 6200
      return eligibleCount > 9 ? 6500 : 5300
    }
    const allWrong = highWinners === 0
    const soloWinner = highWinners === 1 && (eligibleCount >= 3 || mod.kind === 'higher' || mod.kind === 'cups')
    if (allWrong || soloWinner) return this.timings.revealDramaticMs

    if (mod.kind === 'higher') {
      const picks = Object.values(mod.data.picks)
      if (picks.length >= 2) {
        const higherCnt = picks.filter((p) => p === 'higher').length
        const lowerCnt = picks.length - higherCnt
        const minorityRatio = Math.min(higherCnt, lowerCnt) / picks.length
        if (minorityRatio >= 0.3) return this.timings.revealDramaticMs
      }
    } else if (mod.kind === 'takes') {
      const rev = outcome.reveal as { exactYesPercent?: number | null } | null
      if (typeof rev?.exactYesPercent === 'number' && rev.exactYesPercent >= 30 && rev.exactYesPercent <= 70) {
        return this.timings.revealDramaticMs
      }
    } else if (mod.kind === 'herd') {
      const rev = outcome.reveal as { pinkCowPlayerId?: string | null, groups?: unknown[] } | null
      if (rev?.pinkCowPlayerId || (rev?.groups && rev.groups.length >= 3)) {
        return this.timings.revealDramaticMs
      }
    }

    return this.timings.revealMs
  }

  private buildPersonalSummary(mod: ActiveModuleState, playerId: PlayerId, delta: number): string {
    return buildPersonalSummary(mod, playerId, delta)
  }

  private afterReveal(session: RuntimeSession): void {
    const mod = session.state.activeModule
    if (mod?.kind === 'cards') {
      this.advanceToNextGameOrEnd(session)
      return
    }

    if (session.state.inFinale) {
      const nextFinale = session.state.finaleIndex + 1
      if (nextFinale < session.state.finaleTotal) {
        session.state.finaleIndex = nextFinale
        this.startNextFinaleQuestion(session)
      } else {
        this.enterAwardsPhase(session)
      }
      return
    }

    const nextIndex = session.state.questionIndex + 1
    const game = this.currentScheduledGame(session)
    const remaining = game ? this.remainingQuestionsForGame(session, game) : 0
    const targetTotal = game ? this.questionsForGameInParty(session, game) : session.state.questionTotal
    if (nextIndex < targetTotal && remaining > 0) {
      session.state.questionIndex = nextIndex
      this.enterOpenPhase(session)
    } else {
      this.enterStandingsPhase(session)
    }
  }

  private queueLengthForGame(session: RuntimeSession, game: PlayableId): number {
    switch (game) {
      case 'price':
        return session.state.priceQueue.length
      case 'higher':
        return session.state.higherQueue.length
      case 'takes':
        return session.state.takesQueue.length
      case 'herd':
        return session.state.herdQueue.length
      case 'song':
        return session.state.songQueue.length
      case 'hues':
        return session.state.huesQueue.length
      case 'cups':
        return session.state.cupsQueue.length
      case 'year':
        return session.state.yearQueue?.length ?? 0
      case 'roll':
        return session.state.rollQueue?.length ?? 0
      case 'sketch':
        return session.state.sketchQueue?.length ?? 0
      case 'age':
        return session.state.ageQueue?.length ?? 0
      case 'frames':
        return session.state.framesQueue?.length ?? 0
      default:
        return 0
    }
  }

  private enterStandingsPhase(session: RuntimeSession): void {
    const now = this.now()
    // Gestione scadenza/attivazione idoneità bonus rientro a fine manche ordinaria
    if (session.mode.kind === 'party' && session.state.comebackBonusEnabled && !session.state.inFinale) {
      // Chi ha partecipato alla manche appena conclusa esaurisce l'eventuale finestra di rientro
      session.state.comebackEligibleIds = session.state.comebackEligibleIds.filter(
        (id) => !session.state.mancheAnsweredPlayerIds.includes(id),
      )
      // Chi ha saltato l'intera manche appena conclusa diventa idoneo per la prossima manche ordinaria (se non l'ha già usato)
      for (const player of session.players.values()) {
        if (
          !session.state.mancheAnsweredPlayerIds.includes(player.playerId) &&
          !session.state.comebackAwardedIds.includes(player.playerId) &&
          !session.state.comebackEligibleIds.includes(player.playerId)
        ) {
          session.state.comebackEligibleIds.push(player.playerId)
        }
      }
    }

    // A6: in classifica (standings) mostra il delta complessivo della manche appena conclusa, non solo l'ultimo quesito
    if (session.state.mancheEarnedPoints) {
      for (const player of session.players.values()) {
        const mancheDelta = session.state.mancheEarnedPoints[player.playerId] ?? 0
        player.lastDelta = mancheDelta
        this.db.upsertPlayer(this.toPlayerRow(session.id, player))
      }
    }

    session.phase = 'standings'
    session.revision += 1
    session.updatedAtMs = now
    const readingMs = this.timings.standingsMs === DEFAULT_TIMINGS.standingsMs
      ? tableTime(this.computeRankedPlayers(session).length) : this.timings.standingsMs
    this.schedulePhaseTimeout(session, readingMs, () => {
      this.afterStandings(session)
    })
    this.persistSession(session)
    if (this.backupDir) {
      this.db.createBackupSnapshot(this.backupDir, `${session.id}-m${session.state.scheduleIndex + 1}`)
    }
    this.callbacks.onBroadcast(session.id)
  }

  private enterBreakPhase(session: RuntimeSession): void {
    this.clearPhaseTimer()
    const now = this.now()
    session.phase = 'break'
    session.revision += 1
    session.updatedAtMs = now
    this.schedulePhaseTimeout(session, this.timings.breakMs, () => {
      this.afterBreak(session)
    })
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private afterBreak(session: RuntimeSession): void {
    if (session.state.finishAtBreakRequested) {
      if (session.state.enableFinale) this.enterFinalePhase(session)
      else this.enterAwardsPhase(session)
      return
    }
    this.advanceToNextGameOrEnd(session)
  }

  private afterStandings(session: RuntimeSession): void {
    if (session.mode.kind === 'single') {
      this.enterEndPhase(session)
      return
    }

    // Conclusione anticipata richiesta dalla regia -> salta al Finale (o Pagelle/Fine)
    if (session.state.finishAtBreakRequested) {
      if (session.state.enableFinale) {
        this.enterFinalePhase(session)
      } else {
        this.enterAwardsPhase(session)
      }
      return
    }

    const justFinished = this.currentScheduledGame(session)
    const isMultiBlock = (session.state.blockCount ?? 1) > 1
    const midScheduleIdx = Math.max(0, Math.floor(session.state.gameSchedule.length / 2) - 1)
    const shouldTriggerIntermezzo =
      session.state.intermezzoVariant !== 'off' &&
      !session.state.intermezzoDone &&
      (isMultiBlock
        ? session.state.scheduleIndex >= midScheduleIdx
        : justFinished === 'price' || session.state.scheduleIndex === session.state.gameSchedule.length - 1)

    if (shouldTriggerIntermezzo) {
      const started = this.tryStartIntermezzo(session)
      if (started) return
    }

    // A4: pausa tra blocchi nella Serata da 1 ora (o dopo estensione +15 min)
    const boundaries = session.state.blockBoundaryIndices ?? []
    if (boundaries.includes(session.state.scheduleIndex)) {
      this.enterBreakPhase(session)
      return
    }

    this.advanceToNextGameOrEnd(session)
  }

  private enterFinalePhase(session: RuntimeSession): void {
    const allAvailable = filterAvailablePriceQuestions(this.priceProvider())
    const unseen = allAvailable.filter((q) => !session.state.usedPriceIds.includes(q.id))
    // Usa sempre annunci inediti per il Finale (ripiega sul resto solo nei test ridotti con <= 3 demo)
    session.state.priceQueue = unseen.length >= 3 ? unseen : [...unseen, ...allAvailable.filter((q) => session.state.usedPriceIds.includes(q.id))]
    const total = Math.min(3, session.state.priceQueue.length)
    if (total === 0) {
      this.enterAwardsPhase(session)
      return
    }
    session.state.inFinale = true
    session.state.finaleIndex = 0
    session.state.finaleTotal = total
    session.state.questionIndex = 0
    session.state.questionTotal = total
    session.state.roundFractionSums = {}
    session.state.roundCreditedPoints = {}
    session.phase = 'finale'
    session.state.game = 'price'
    session.revision += 1
    session.updatedAtMs = this.now()
    this.schedulePhaseTimeout(session, this.timings.introMs, () => {
      this.startNextFinaleQuestion(session)
    })
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private startNextFinaleQuestion(session: RuntimeSession): void {
    const q = session.state.priceQueue[session.state.finaleIndex]
    if (!q) {
      this.enterAwardsPhase(session)
      return
    }
    const eligible = this.getEligiblePlayerIds(session)
    const priorScores: Record<PlayerId, number> = {}
    for (const p of session.players.values()) priorScores[p.playerId] = p.points
    const roundId = `finale-q${session.state.finaleIndex + 1}`
    const st = priceGameModule.create(
      {
        sessionId: session.id,
        roundId,
        active: eligible,
        mode: session.mode,
        priorScores,
        draws: [session.state.finaleIndex],
      },
      q,
    )
    session.state.game = 'price'
    session.state.roundId = roundId
    session.state.stepSeq = 1
    session.state.stepName = 'estimate'
    session.state.stepId = `${roundId}-estimate`
    session.state.questionIndex = session.state.finaleIndex
    session.state.questionTotal = session.state.finaleTotal
    session.state.roundResolved = false
    session.state.activeModule = { kind: 'price', data: st }
    this.enterOpenPhase(session)
  }

  private enterAwardsPhase(session: RuntimeSession): void {
    this.clearPhaseTimer()
    const now = this.now()
    session.state.awards = computePartyAwards(this.computeRankedPlayers(session), session.state)
    session.phase = 'awards'
    session.revision += 1
    session.updatedAtMs = now
    const hasCustomStandings = this.timings.standingsMs !== DEFAULT_TIMINGS.standingsMs
    const awardsDurationMs = hasCustomStandings
      ? this.timings.standingsMs
      : Math.max(1000, programme(session.state.awards).total)
    this.schedulePhaseTimeout(session, awardsDurationMs, () => {
      this.enterEndPhase(session)
    })
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private tryStartIntermezzo(session: RuntimeSession): boolean {
    const variant = session.state.intermezzoVariant
    if (variant === 'off') return false

    const activeIds = this.getEligiblePlayerIds(session)
    const eligible =
      variant === 'bandSlot'
        ? activeIds.filter((id) => session.state.mancheAnsweredPlayerIds.includes(id))
        : activeIds

    session.state.intermezzoDone = true
    if (eligible.length < INTERMEZZO_MIN_PLAYERS) {
      return false
    }

    const now = this.now()
    const priorScores: Record<PlayerId, number> = {}
    for (const p of session.players.values()) priorScores[p.playerId] = p.points

    const roundId = `intermezzo-${variant}-1`
    const ctx = {
      sessionId: session.id,
      roundId,
      active: eligible,
      mode: session.mode,
      priorScores,
      draws: this.drawsProvider(16),
    }

    let mod: ActiveModuleState
    if (variant === 'chests') {
      const st = chestsIntermezzoModule.create(ctx, {
        variant: 'chests',
        priorIntermezzoCounts: { ...session.state.priorIntermezzoCounts },
      })
      // A6: se lo scelto è disconnesso ma ci sono giocatori connessi, passa al giocatore connesso con meno punti
      if (!session.players.get(st.chosenPlayerId)?.connected) {
        const connected = this.getConnectedPreferredIds(session, st.eligible)
        if (connected.length > 0) {
          connected.sort((a, b) => (priorScores[a] ?? 0) - (priorScores[b] ?? 0))
          st.chosenPlayerId = connected[0]!
        }
      }
      session.state.priorIntermezzoCounts[st.chosenPlayerId] =
        (session.state.priorIntermezzoCounts[st.chosenPlayerId] ?? 0) + 1
      mod = { kind: 'cards', variant: 'chests', data: st }
    } else {
      const st = bandSlotIntermezzoModule.create(ctx, {
        variant: 'bandSlot',
        priorIntermezzoCounts: { ...session.state.priorIntermezzoCounts },
      })
      if (!session.players.get(st.spinnerId)?.connected) {
        const connected = this.getConnectedPreferredIds(session, st.eligible)
        if (connected.length > 0) {
          connected.sort((a, b) => (priorScores[a] ?? 0) - (priorScores[b] ?? 0))
          st.spinnerId = connected[0]!
        }
      }
      session.state.priorIntermezzoCounts[st.spinnerId] =
        (session.state.priorIntermezzoCounts[st.spinnerId] ?? 0) + 1
      mod = { kind: 'cards', variant: 'bandSlot', data: st }
    }

    const stepName = this.currentSubStepName(mod)
    session.state.game = 'cards'
    session.state.roundId = roundId
    session.state.stepSeq = 1
    session.state.stepName = stepName
    session.state.stepId = `${roundId}-${stepName}`
    session.state.roundResolved = false
    session.state.activeModule = mod

    session.phase = 'open'
    session.revision += 1
    session.updatedAtMs = now
    const duration = this.durationForCurrentOpenStep(mod)
    this.schedulePhaseTimeout(session, duration, () => this.handleOpenDeadline(session))
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
    return true
  }

  private advanceToNextGameOrEnd(session: RuntimeSession): void {
    const activeCount = this.countEligibleLobbyPlayers(session)
    let nextIdx = session.state.scheduleIndex + 1
    while (nextIdx < session.state.gameSchedule.length) {
      const candidate = session.state.gameSchedule[nextIdx]!
      const minP = getRegisteredGame(candidate)?.minimumPlayers ?? PRICE_MIN_PLAYERS
      if (activeCount >= minP && this.remainingQuestionsForGame(session, candidate) > 0) {
        session.state.scheduleIndex = nextIdx
        this.enterDrawPhase(session)
        return
      }
      nextIdx += 1
    }
    if (session.mode.kind === 'party' && session.state.enableFinale && !session.state.inFinale) {
      this.enterFinalePhase(session)
      return
    }
    this.enterEndPhase(session)
  }

  private ensurePlayerAwardStats(session: RuntimeSession, playerId: PlayerId): PlayerAwardStats {
    if (!session.state.playerStats) session.state.playerStats = {}
    let st = session.state.playerStats[playerId]
    if (!st) {
      st = {
        responseTotalMs: 0,
        responseCount: 0,
        lastToAnswerCount: 0,
        herdWins: 0,
        pinkCowCount: 0,
        oracleHits: 0,
        luckyWins: 0,
        songWins: 0,
        bestPriceDiffCents: null,
        worstPriceDiffCents: null,
      }
      session.state.playerStats[playerId] = st
    }
    return st
  }

  private recordStepLastAnswerer(session: RuntimeSession): void {
    const order = session.state.stepAnswerOrder
    if (!order || order.length < 2) return
    const lastPid = order[order.length - 1]
    if (lastPid) {
      this.ensurePlayerAwardStats(session, lastPid).lastToAnswerCount += 1
    }
    session.state.stepAnswerOrder = []
  }

  private enterEndPhase(session: RuntimeSession): void {
    this.clearPhaseTimer()
    const now = this.now()
    session.phase = 'end'
    session.status = 'ended'
    session.paused = false
    session.closesAtMs = null
    session.remainingMs = null
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    if (this.backupDir) {
      this.db.createBackupSnapshot(this.backupDir, `${session.id}-end`)
    }
    if (this.recapDir && session.mode.kind === 'party') {
      try {
        exportPartyRecapHtml(this.recapDir, {
          sessionId: session.id,
          mode: session.mode,
          endedAtMs: now,
          players: this.computeRankedPlayers(session),
          awards: session.state.awards,
        })
      } catch {
        // Un errore di scrittura su disco non deve mai bloccare la schermata finale
      }
    }
    this.callbacks.onBroadcast(session.id)
  }

  private pauseInternal(session: RuntimeSession): void {
    this.clearPhaseTimer()
    const now = this.now()
    const remaining =
      session.closesAtMs !== null
        ? Math.max(0, session.closesAtMs - now)
        : (session.remainingMs ?? this.defaultPhaseMs(session))
    session.paused = true
    session.status = 'paused'
    session.remainingMs = remaining
    session.closesAtMs = null
    session.revision += 1
    session.updatedAtMs = now
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private resumeInternal(session: RuntimeSession): void {
    const now = this.now()
    const remaining = Math.max(250, session.remainingMs ?? this.defaultPhaseMs(session))
    session.paused = false
    session.status = 'active'
    session.revision += 1
    session.updatedAtMs = now

    // Riallinea l'orologio di animazione dello shuffle di Bicchieri matti dopo una pausa
    const activeMod = session.state.activeModule
    if (session.phase === 'open' && activeMod?.kind === 'cups' && activeMod.data.stepName === 'shuffle') {
      const totalShuffleMs = this.timings.cupsShuffleMsOverride ?? computeShuffleTotalMs(activeMod.data.round)
      const alreadyElapsedMs = Math.max(0, totalShuffleMs - remaining)
      activeMod.data.shuffleStartedAtMs = now - alreadyElapsedMs
    }

    const onExpire = (): void => {
      switch (session.phase) {
        case 'draw':
          this.enterIntroPhase(session)
          break
        case 'intro':
          this.enterOpenPhase(session)
          break
        case 'open':
          this.handleOpenDeadline(session)
          break
        case 'locked':
          if (session.state.activeModule?.kind === 'herd') {
            session.state.activeModule.data = herdGameModule.tick(session.state.activeModule.data, {
              kind: 'deadline',
            }).state
          }
          this.resolveCurrentQuestion(session)
          break
        case 'reveal':
          this.afterReveal(session)
          break
        case 'standings':
          this.afterStandings(session)
          break
        case 'break':
          this.afterBreak(session)
          break
        case 'finale':
          this.startNextFinaleQuestion(session)
          break
        case 'awards':
          this.enterEndPhase(session)
          break
        default:
          break
      }
    }

    this.schedulePhaseTimeout(session, remaining, onExpire)
    this.persistSession(session)
    this.callbacks.onBroadcast(session.id)
  }

  private advanceOnSkip(session: RuntimeSession): void {
    this.clearPhaseTimer()
    session.paused = false
    switch (session.phase) {
      case 'draw':
        this.enterIntroPhase(session)
        break
      case 'intro':
        this.enterOpenPhase(session)
        break
      case 'open':
        // Salta prima della chiusura annulla il quesito/intermezzo senza accreditare punti
        session.state.roundResolved = true
        this.afterReveal(session)
        break
      case 'locked':
        this.resolveCurrentQuestion(session)
        break
      case 'reveal':
        this.afterReveal(session)
        break
      case 'standings':
        this.afterStandings(session)
        break
      case 'break':
        this.afterBreak(session)
        break
      case 'finale':
        this.startNextFinaleQuestion(session)
        break
      case 'awards':
        this.enterEndPhase(session)
        break
      default:
        break
    }
  }

  private computeRankedPlayers(session: RuntimeSession): PlayerPublicInfo[] {
    const list = [...session.players.values()].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      return a.createdAtMs - b.createdAtMs
    })

    const result: PlayerPublicInfo[] = []
    let currentRank = 1
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i]!
      if (i > 0 && p.points < list[i - 1]!.points) {
        currentRank = i + 1
      }
      result.push({
        playerId: p.playerId,
        name: p.name,
        color: session.state.profileColors?.[p.playerId],
        avatarId: p.avatarId,
        selfieUrl: p.selfieUrl,
        connected: p.connected,
        spectator: p.spectator,
        points: p.points,
        lastDelta: p.lastDelta,
        rank: currentRank,
      })
    }
    return result
  }

  private buildClock(session: RuntimeSession) {
    const now = this.now()
    const remainingMs = session.paused
      ? session.remainingMs
      : session.closesAtMs !== null
        ? Math.max(0, session.closesAtMs - now)
        : null

    return {
      sessionId: session.id,
      mode: session.mode,
      revision: session.revision,
      game: session.state.game,
      roundId: session.state.roundId,
      stepId: session.state.stepId,
      stepName: session.state.stepName,
      phase: session.phase,
      serverNowMs: now,
      closesAtMs: session.paused ? null : session.closesAtMs,
      paused: session.paused,
      remainingMs,
    }
  }

  getTvSnapshot(): Extract<Snapshot, { role: 'tv' }> | null {
    const session = this.activeSession
    if (!session) return null

    const board: Json =
      session.phase === 'awards'
        ? ({ kind: 'awards', ...programme(session.state.awards) } as unknown as Json)
        : session.phase === 'finale'
          ? ({ kind: 'finale', total: session.state.finaleTotal } as unknown as Json)
          : session.phase === 'break'
            ? ({
                kind: 'break',
                blockCount: session.state.blockCount ?? 1,
                currentBlock:
                  (session.state.blockBoundaryIndices ?? []).filter((idx) => idx < session.state.scheduleIndex).length + 1,
              } as unknown as Json)
            : session.state.activeModule !== null
              ? renderModuleBoard(session.state.activeModule, session.phase)
              : null

    const currentGame = session.state.game
    const seenList = session.state.seenGameIntros ?? []
    const isFirstIntro =
      session.phase === 'intro' &&
      currentGame !== null &&
      currentGame !== 'cards' &&
      seenList.indexOf(currentGame) === seenList.length - 1 &&
      session.state.scheduleIndex === session.state.gameSchedule.indexOf(currentGame)

    return {
      ...this.buildClock(session),
      role: 'tv',
      board,
      cues: session.state.cues.filter((c) => c.expiresAtMs > this.now()),
      players: this.computeRankedPlayers(session),
      minimumPlayers: this.minimumPlayersForSession(session),
      questionIndex: Math.min(session.state.questionIndex + 1, session.state.questionTotal),
      questionTotal: session.state.game === 'cups' && session.state.cupsExtra ? 1 : session.state.questionTotal,
      lanUrl: this.lanUrl,
      qrSvg: this.qrSvg,
      showQr:
        (Boolean(session.state.showQrOverride) && session.phase !== 'end') ||
        session.phase === 'break',
      introVariant: session.phase === 'intro' ? (isFirstIntro ? 'first' : 'recall') : undefined,
      blockInfo:
        session.mode.kind === 'party'
          ? {
              currentBlock: this.currentBlockNumber(session),
              totalBlocks: Math.max(1, session.state.blockCount ?? 1),
            }
          : undefined,
    }
  }

  getPlayerSnapshot(playerId: PlayerId, isAdminPaired = false): Extract<Snapshot, { role: 'player' }> | null {
    const session = this.activeSession
    if (!session) return null
    const player = session.players.get(playerId)
    if (!player) return null

    const ranked = this.computeRankedPlayers(session)
    const me = ranked.find((r) => r.playerId === playerId)
    const rank = me?.rank ?? 1
    const tied = ranked.length > 1 && ranked.filter((r) => r.rank === rank).length > 1
    const mod = session.state.activeModule

    const answered = mod ? hasPlayerAnsweredActiveStep(mod, playerId) : false

    let prompt: Prompt
    if (session.phase === 'lobby') {
      prompt = { kind: 'wait', message: 'Sei dentro! Guarda la TV in attesa dell’avvio.' }
    } else if (session.phase === 'draw') {
      prompt = { kind: 'wait', message: 'Estrazione del prossimo gioco…' }
    } else if (session.phase === 'intro') {
      const title = session.state.game ? (getRegisteredGame(session.state.game)?.title ?? 'BOTTO!') : 'BOTTO!'
      prompt = { kind: 'wait', message: `Guarda la TV: sta per iniziare ${title}.` }
    } else if (session.phase === 'open' && mod) {
      if (session.paused) {
        prompt = { kind: 'wait', message: 'Partita in pausa. Attendi la ripresa.' }
      } else if (!mod.data.eligible.includes(playerId)) {
        const hasMoreInGame = session.state.questionIndex + 1 < session.state.questionTotal
        const whenMsg = player.spectator
          ? 'Sei in pausa: tocca «Rientro in gioco» per entrare dal prossimo quesito.'
          : hasMoreInGame
            ? 'Sei dentro! Questo turno era già aperto: giochi dal prossimo quesito.'
            : session.mode.kind === 'party'
              ? 'Sei dentro! Questo turno era già aperto: giochi dal prossimo minigioco.'
              : 'Sei dentro! Questo turno era già aperto: giochi dalla prossima partita.'
        prompt = { kind: 'wait', message: whenMsg }
      } else {
        prompt = renderModulePrompt(mod, playerId)
      }
    } else if (session.phase === 'locked') {
      const locked = session.state.activeModule
      if (locked?.kind === 'cups') {
        prompt = locked.data.picks[playerId] !== undefined ? cupsGameModule.prompt(locked.data,playerId) : {kind:'wait',message:'Scelte chiuse! Guarda la TV.'}
      } else prompt = { kind: 'wait', message: ['year','price'].includes(session.state.activeModule?.kind ?? '') ? 'Stime chiuse! Guarda la TV.' : 'Risposte chiuse! Controllo gruppi in corso sulla TV…' }
    } else if (session.phase === 'reveal') {
      prompt = { kind: 'wait', message: 'Guarda il risultato sulla TV!' }
    } else if (session.phase === 'standings') {
      prompt = { kind: 'wait', message: 'Classifica aggiornata sulla TV.' }
    } else if (session.phase === 'break') {
      prompt = { kind: 'wait', message: 'Pausa tra i blocchi! Ricarica i bicchieri e guarda la TV.' }
    } else if (session.phase === 'finale') {
      prompt = { kind: 'wait', message: 'Gran Finale · Stime da fare: ' + session.state.finaleTotal }
    } else if (session.phase === 'awards') {
      prompt = { kind: 'wait', message: 'Pagelle della serata sulla TV!' }
    } else {
      prompt = { kind: 'wait', message: 'Partita conclusa. Guarda la TV.' }
    }

    return {
      ...this.buildClock(session),
      role: 'player',
      playerId,
      playerName: player.name,
      color: session.state.profileColors?.[playerId],
      allowsOpinion: session.state.gameSchedule.includes('takes'),
      avatarId: player.avatarId,
      selfieUrl: player.selfieUrl,
      spectator: player.spectator,
      prompt,
      answered,
      points: player.points,
      rank,
      tied,
      playerCount: ranked.length,
      questionIndex: Math.min(session.state.questionIndex + 1, session.state.questionTotal),
      questionTotal: session.state.game === 'cups' && session.state.cupsExtra ? 1 : session.state.questionTotal,
      lastOutcome:
        session.phase === 'reveal' || session.phase === 'standings' || session.phase === 'end'
          ? (session.state.lastPersonalOutcomes[playerId] ?? null)
          : null,
      isAdminPaired,
      blockInfo:
        session.mode.kind === 'party'
          ? {
              currentBlock: this.currentBlockNumber(session),
              totalBlocks: Math.max(1, session.state.blockCount ?? 1),
            }
          : undefined,
    }
  }

  getAdminSnapshot(): Extract<Snapshot, { role: 'admin' }> | null {
    const session = this.activeSession
    if (!session) return null

    const actions: Control['action'][] = []
    const minPlayers = this.minimumPlayersForSession(session)
    const activeCount = this.countEligibleLobbyPlayers(session)
    const canStart =
      session.phase === 'lobby' &&
      (session.mode.kind === 'party'
        ? session.state.gameSchedule.some((gid) => activeCount >= (getRegisteredGame(gid)?.minimumPlayers ?? 2))
        : activeCount >= minPlayers)

    if (session.phase === 'lobby') {
      actions.push('startRound')
    } else if (session.phase !== 'end') {
      actions.push(session.paused ? 'resume' : 'pause')
      if (session.phase === 'reveal' || session.phase === 'standings') {
        actions.push('extendReveal10')
      }
      actions.push('skip')
      actions.push('muteJokes')
      actions.push('toggleQr')
      if (session.mode.kind === 'party' && !session.state.inFinale && !session.state.finishAtBreakRequested) {
        actions.push('finishAtBreak')
      }
      if (session.mode.kind === 'party' && !session.state.inFinale) {
        if (this.getExtendableGames(session).length > 0) actions.push('extend15')
      }
      if (session.phase === 'locked' && session.state.activeModule?.kind === 'herd') {
        actions.push('merge')
      }
    }

    // Review riservata alla regia (MAI soluzioni anticipate e MAI nomi accanto a risposte libere di herd!)
    const review: Json = session.state.activeModule
      ? buildAdminReview(session.state.activeModule, session.phase)
      : null

    const baseGames = session.state.basePartyGames ?? [...new Set(session.state.gameSchedule)]
    const lowReserveGames = baseGames.filter(
      (gid) => gid !== 'cups' && this.availableUnscheduledQuestionsForGame(session, gid) < session.state.questionTotal,
    )
    const currentBlock = this.currentBlockNumber(session)
    const totalBlocks = Math.max(1, session.state.blockCount ?? 1)

    return {
      ...this.buildClock(session),
      role: 'admin',
      actions,
      review,
      players: this.computeRankedPlayers(session),
      minimumPlayers: minPlayers,
      canStart,
      showQr: Boolean(session.state.showQrOverride),
      questionIndex: Math.min(session.state.questionIndex + 1, session.state.questionTotal),
      questionTotal: session.state.game === 'cups' && session.state.cupsExtra ? 1 : session.state.questionTotal,
      guestTakes: session.state.takesQueue
        .filter((q) => q.isGuestSubmitted)
        .map((q) => ({ id: q.id, statement: q.statement })),
      blockInfo:
        session.mode.kind === 'party'
          ? {
              currentBlock,
              totalBlocks,
              canExtend15: actions.includes('extend15'),
              lowReserveGames,
            }
          : undefined,
    }
  }

  private toPlayerRow(sessionId: string, player: RuntimePlayer): PlayerRow {
    return {
      session_id: sessionId,
      player_id: player.playerId,
      resume_token: player.resumeToken,
      name: player.name,
      avatar_id: player.avatarId,
      selfie_url: player.selfieUrl,
      spectator: player.spectator ? 1 : 0,
      missed_questions: player.missedQuestions,
      points: player.points,
      last_delta: player.lastDelta,
      created_at_ms: player.createdAtMs,
    }
  }
}
