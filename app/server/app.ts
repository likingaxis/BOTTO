import { existsSync } from 'node:fs'
import { createServer, type Server as HttpServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import express, { type Request, type Response } from 'express'
import { Server as SocketIOServer, type Socket } from 'socket.io'
import {
  AnswerSchema,
  AudioSignalSchema,
  ClaimRequestSchema,
  ControlSchema,
  GuestTakeSchema,
  JoinRequestSchema,
  PairRequestSchema,
  RebindRequestSchema,
  ResyncRequestSchema,
  SessionRequestSchema,
  SpectatorToggleSchema,
  type ClaimErrorResponse,
  type HostInfoResponse,
  type JoinErrorResponse,
  type JoinResponse,
  type PairErrorResponse,
  type PairResponse,
  type Receipt,
} from '../shared/index.js'
import { listAvailablePlayableGames } from '../registry/index.js'
import type { PriceQuestionPrivate } from '../games/price/server.js'
import { createRealContentProviders } from './content-loader.js'
import { BottoDatabase } from './db.js'
import { GameEngine, type ContentProviders, type TimingConfig } from './engine.js'
import { detectLanInfo, generateQrSvg } from './network.js'
import { SettingsSchema, SettingsStore } from './settings.js'
import { SelfieStore } from './selfies.js'
import { RollMediaStore } from './roll-media.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function resolveAppRoot(): string {
  const candidates = [
    resolve(__dirname, '..'),
    resolve(__dirname, '../../..'),
  ]
  for (const dir of candidates) {
    if (existsSync(resolve(dir, 'package.json'))) return dir
  }
  return candidates[0]!
}

function isLocalhostRequest(req: Request): boolean {
  const ip = req.ip || req.socket.remoteAddress || ''
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'
}

interface SocketSessionMeta {
  role: 'tv' | 'player' | 'admin' | null
  sessionId: string | null
  playerId: string | null
  adminToken: string | null
}

export interface BottoServerHandle {
  httpServer: HttpServer
  io: SocketIOServer
  engine: GameEngine
  db: BottoDatabase
  port: number
  lanUrl: string
  localUrl: string
  pairingCode: string
  close: () => Promise<void>
}

export interface CreateBottoServerOptions {
  port?: number
  host?: string
  dbPath?: string
  backupDir?: string
  recapDir?: string
  settingsPath?: string
  selfieDir?: string
  rollMediaDir?: string
  useRealContent?: boolean
  timings?: Partial<TimingConfig>
  questionsProvider?: () => PriceQuestionPrivate[]
  contentProviders?: ContentProviders
  pairingCode?: string
  drawsProvider?: (count: number) => number[]
}

export async function createBottoServer(options: CreateBottoServerOptions = {}): Promise<BottoServerHandle> {
  const appRoot = resolveAppRoot()
  const dbPath = options.dbPath ?? resolve(appRoot, 'data/botto.sqlite')
  const backupDir = options.backupDir ?? (dbPath === ':memory:' ? undefined : resolve(dirname(dbPath), 'backups'))
  const recapDir = options.recapDir ?? (dbPath === ':memory:' ? undefined : resolve(dirname(dbPath), 'storico'))
  const settingsPath = options.settingsPath ?? resolve(appRoot, 'data/settings.json')
  const selfieDir = options.selfieDir ?? resolve(appRoot, 'data/session-selfies')
  const rollMediaDir = options.rollMediaDir ?? resolve(dirname(selfieDir), 'session-roll-media')
  const requestedPort = options.port ?? Number(process.env.PORT ?? 3000)
  const host = options.host ?? '0.0.0.0'

  const db = new BottoDatabase(dbPath)
  const settingsStore = new SettingsStore(settingsPath)
  const selfieStore = new SelfieStore(selfieDir)
  const rollMediaStore = new RollMediaStore(rollMediaDir)
  const initialLan = detectLanInfo(requestedPort || 3000)
  const initialQr = await generateQrSvg(initialLan.lanUrl)

  const app = express()
  app.use(express.json({ limit: '2mb' }))
  const httpServer = createServer(app)
  const io = new SocketIOServer(httpServer, {
    cors: { origin: true, credentials: true },
  })

  const socketMeta = new Map<string, SocketSessionMeta>()

  const contentProviders =
    options.contentProviders ?? (options.useRealContent ? createRealContentProviders() : undefined)

  const engine = new GameEngine({
    db,
    lanUrl: initialLan.lanUrl,
    qrSvg: initialQr,
    backupDir,
    recapDir,
    timings: options.timings,
    questionsProvider: options.questionsProvider,
    contentProviders,
    pairingCode: options.pairingCode,
    drawsProvider: options.drawsProvider,
    validateSelfieUrl: (url) => selfieStore.hasUrl(url),
  })

  const sendSnapshotToSocket = (socket: Socket): void => {
    const meta = socketMeta.get(socket.id)
    if (!meta) return

    if (meta.role === 'tv') {
      const snap = engine.getTvSnapshot()
      socket.emit('snapshot', snap)
      return
    }
    if (meta.role === 'admin') {
      if (!engine.isAdminTokenValid(meta.adminToken ?? undefined)) return
      const snap = engine.getAdminSnapshot()
      socket.emit('snapshot', snap)
      return
    }
    if (meta.role === 'player' && meta.playerId) {
      const isAdmin = engine.isAdminTokenValid(meta.adminToken ?? undefined)
      const snap = engine.getPlayerSnapshot(meta.playerId, isAdmin)
      socket.emit('snapshot', snap)
      if (isAdmin) {
        socket.emit('admin:snapshot', engine.getAdminSnapshot())
      }
    }
  }

  const broadcastAll = (): void => {
    for (const socket of io.sockets.sockets.values()) {
      const meta = socketMeta.get(socket.id)
      if (!meta) continue
      // Se è cambiata la sessione (es. rivincita o cambio modalità), riallinea il sessionId dei player presenti
      const activeId = engine.getActiveSessionId()
      if (meta.role === 'player' && meta.playerId && activeId) {
        meta.sessionId = activeId
      }
      sendSnapshotToSocket(socket)
    }
  }

  engine.setCallbacks({
    onBroadcast: () => broadcastAll(),
    onSessionSwitched: (sessionId) => {
      io.emit('session:changed', { sessionId })
    },
    onPurgeSessionMedia: (sessionId) => {
      selfieStore.cleanupSession(sessionId)
      rollMediaStore.cleanupSession(sessionId)
    },
  })

  // --- API HTTP ---

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      activeSessionId: engine.getActiveSessionId(),
      availableGames: listAvailablePlayableGames(engine.getSongQuestionsCatalog()),
    })
  })

  // B6 · Elenco pubblico LAN dei profili in sala per ingresso «Chi gioca?» (ZERO resumeToken, ZERO soluzioni)
  app.get('/api/room-profiles', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store')
    res.json(engine.getRoomProfiles())
  })

  // Endpoint privato per il PC host (localhost) o regia autenticata
  app.get('/api/host-info', async (req: Request, res: Response) => {
    const token = req.header('x-admin-token') ?? undefined
    const allowed = isLocalhostRequest(req) || engine.isAdminTokenValid(token)
    if (!allowed) {
      res.status(403).json({ ok: false, message: 'Accesso riservato al PC host o alla regia abbinata.' })
      return
    }

    const address = httpServer.address()
    const boundPort = typeof address === 'object' && address ? address.port : requestedPort
    const lan = detectLanInfo(boundPort)
    const qrSvg = await generateQrSvg(lan.lanUrl)

    const diagnostics = engine.getContentDiagnostics()
    const payload: HostInfoResponse = {
      lanUrl: lan.lanUrl,
      localUrl: lan.localUrl,
      qrSvg,
      pairingCode: isLocalhostRequest(req) ? engine.getPairingCode() : '',
      activeSession: engine.getActiveSessionSummary(),
      resumableParty: engine.getResumablePartySummary(),
      savedSessions: engine.getSavedSessionsSummary(),
      settings: settingsStore.get(),
      availableGames: listAvailablePlayableGames(engine.getSongQuestionsCatalog()).filter(game => !diagnostics.unavailableReasons[game.id]),
      diagnostics,
    }
    res.json(payload)
  })

  app.get('/api/settings', (req: Request, res: Response) => {
    const token = req.header('x-admin-token') ?? undefined
    if (!isLocalhostRequest(req) && !engine.isAdminTokenValid(token)) {
      res.status(403).json({ ok: false, message: 'Accesso riservato.' })
      return
    }
    res.json(settingsStore.get())
  })

  app.put('/api/settings', (req: Request, res: Response) => {
    const token = req.header('x-admin-token') ?? undefined
    if (!isLocalhostRequest(req) && !engine.isAdminTokenValid(token)) {
      res.status(403).json({ ok: false, message: 'Accesso riservato.' })
      return
    }
    const parsed = SettingsSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Impostazioni non valide.' })
      return
    }
    const saved = settingsStore.save(parsed.data)
    res.json({ ok: true, settings: saved })
  })

  // Upload selfie HTTP separato (<= 1 MB, nessuna dipendenza da getUserMedia su LAN HTTP)
  app.post('/api/selfie', (req: Request, res: Response) => {
    const sessionId = engine.getActiveSessionId()
    if (!sessionId) {
      res.status(400).json({ ok: false, message: 'Nessuna sala attiva per caricare il selfie.' })
      return
    }
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : ''
    const saved = selfieStore.saveDataUrl(sessionId, dataUrl)
    res.status(saved.ok ? 200 : 400).json(saved)
  })

  app.get('/media/selfie/:sessionId/:selfieId', (req: Request, res: Response) => {
    const filePath = selfieStore.resolvePath(
      String(req.params.sessionId ?? ''),
      String(req.params.selfieId ?? ''),
    )
    if (!filePath) {
      res.status(404).json({ ok: false, message: 'Selfie non trovato.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  // T08-B · Upload foto temporanea Sfida Rullino (separata dai selfie, <= 1 MB, EXIF rimossi)
  app.post('/api/roll/photo', (req: Request, res: Response) => {
    const sessionId = engine.getActiveSessionId()
    if (!sessionId) {
      res.status(400).json({ ok: false, message: 'Nessuna sala attiva per caricare la foto.' })
      return
    }
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : ''
    const saved = rollMediaStore.saveDataUrl(sessionId, dataUrl)
    res.status(saved.ok ? 200 : 400).json(saved)
  })

  app.get('/media/roll/:sessionId/:photoId', (req: Request, res: Response) => {
    const filePath = rollMediaStore.resolvePath(
      String(req.params.sessionId ?? ''),
      String(req.params.photoId ?? ''),
    )
    if (!filePath) {
      res.status(404).json({ ok: false, message: 'Foto Rullino non trovata.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  // Invio anonimo di un Hot Take durante l'attesa (senza mai salvare identità autore)
  app.post('/api/takes/submit', (req: Request, res: Response) => {
    const parsed = GuestTakeSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Scrivi una frase tra 6 e 140 caratteri.' })
      return
    }
    const result = engine.submitAnonymousGuestTake(parsed.data.statement)
    res.status(result.ok ? 200 : 400).json(result)
  })

  app.post('/api/session', (req: Request, res: Response) => {
    const token = req.header('x-admin-token') ?? undefined
    const allowed = isLocalhostRequest(req) || engine.isAdminTokenValid(token)
    if (!allowed) {
      res.status(403).json({ ok: false, message: 'Solo PC host o regia possono gestire la sessione.' })
      return
    }
    const parsed = SessionRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Richiesta sessione non valida.' })
      return
    }
    const result = engine.handleSessionRequest(parsed.data)
    res.status(result.ok ? 200 : 400).json(result)
  })

  // Media pubblici con ID neutri (nessuna soluzione o prezzo nel path o negli header)
  app.get('/media/price/:assetId', (req: Request, res: Response) => {
    const assetId = String(req.params.assetId ?? '')
    const filePath = engine.getQuestionAssetPath(assetId)
    if (!filePath || !existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Immagine non trovata.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  app.get('/media/higher/:assetId', (req: Request, res: Response) => {
    const assetId = String(req.params.assetId ?? '')
    const filePath = engine.getHigherAssetPath(assetId)
    if (!filePath || !existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Immagine confronto non trovata.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  app.get('/media/song/:clipId', (req: Request, res: Response) => {
    const clipId = String(req.params.clipId ?? '')
    const filePath = engine.getSongAudioPath(clipId)
    if (!filePath || !existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Clip audio non trovata.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  // T08-A/D/E · Media pubblici con ID neutri (zero titolo/età/anno nel path o negli header)
  app.get('/media/age/:assetId', (req: Request, res: Response) => {
    const assetId = String(req.params.assetId ?? '')
    const filePath = engine.getAgeAssetPath(assetId)
    if (!filePath || !existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Ritratto non trovato.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  app.get('/media/frames/:assetId', (req: Request, res: Response) => {
    const assetId = String(req.params.assetId ?? '')
    const filePath = engine.getFramesAssetPath(assetId)
    if (!filePath || !existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Fotogramma non trovato.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  app.get('/media/year/:assetId', (req: Request, res: Response) => {
    const assetId = String(req.params.assetId ?? '')
    const filePath = engine.getYearAssetPath(assetId)
    if (!filePath || !existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Immagine evento non trovata.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.sendFile(filePath)
  })

  // Icone pubbliche (es. Prezzo.svg)
  const assetsDir = resolve(appRoot, 'assets')
  if (existsSync(assetsDir)) {
    app.use('/assets/icons', express.static(resolve(assetsDir, 'icons')))
  }

  // Distribuzione statica compilata (modalità party / produzione offline)
  const distPublicDir = resolve(appRoot, 'dist/public')
  if (existsSync(distPublicDir)) {
    app.use(express.static(distPublicDir))
    app.get('/', (_req: Request, res: Response) => {
      res.sendFile(resolve(distPublicDir, 'index.html'))
    })
    app.get('/tv', (_req: Request, res: Response) => {
      res.sendFile(resolve(distPublicDir, 'tv.html'))
    })
    app.get('/admin', (_req: Request, res: Response) => {
      res.sendFile(resolve(distPublicDir, 'admin.html'))
    })
  } else {
    app.get('/', (_req: Request, res: Response) => {
      res.type('text/plain').send('BOTTO! server attivo. Avvia `npm run build` oppure usa Vite su :5173.')
    })
  }

  // --- Socket.IO ---

  io.on('connection', (socket: Socket) => {
    socketMeta.set(socket.id, {
      role: null,
      sessionId: null,
      playerId: null,
      adminToken: null,
    })

    socket.on('tv:subscribe', () => {
      const meta = socketMeta.get(socket.id)
      if (!meta) return
      if (meta.role !== 'tv') {
        meta.role = 'tv'
        engine.onTvConnected()
      }
      meta.sessionId = engine.getActiveSessionId()
      sendSnapshotToSocket(socket)
    })

    socket.on('tv:audio', (raw: unknown) => {
      const meta = socketMeta.get(socket.id)
      if (!meta || meta.role !== 'tv') return
      const parsed = AudioSignalSchema.safeParse(raw)
      if (!parsed.success) return
      engine.handleTvAudioSignal(parsed.data.sessionId, parsed.data.roundId, parsed.data.status)
    })

    socket.on('join', (raw: unknown, ack?: (res: JoinResponse | JoinErrorResponse) => void) => {
      const parsed = JoinRequestSchema.safeParse(raw)
      if (!parsed.success) {
        ack?.({ ok: false, code: 'invalid', message: 'Inserisci un nome valido (1–28 caratteri).' })
        return
      }
      const res = engine.joinPlayer(parsed.data)
      if (res.ok) {
        const meta = socketMeta.get(socket.id)
        if (meta) {
          meta.role = 'player'
          meta.sessionId = res.sessionId
          meta.playerId = res.playerId
        }
        ack?.(res)
        sendSnapshotToSocket(socket)
      } else {
        ack?.(res)
      }
    })

    // Recupero profilo su un nuovo telefono/browser tramite codice monouso generato dalla Regia
    socket.on('rebind', (raw: unknown, ack?: (res: JoinResponse | JoinErrorResponse) => void) => {
      const parsed = RebindRequestSchema.safeParse(raw)
      if (!parsed.success) {
        ack?.({ ok: false, code: 'invalid', message: 'Inserisci un codice a 4 cifre valido.' })
        return
      }
      const res = engine.rebindPlayerByCode(parsed.data.code)
      if (res.ok) {
        const meta = socketMeta.get(socket.id)
        if (meta) {
          meta.role = 'player'
          meta.sessionId = res.sessionId
          meta.playerId = res.playerId
        }
        ack?.(res)
        sendSnapshotToSocket(socket)
      } else {
        ack?.(res)
      }
    })

    // B6 · Ingresso rapido 1-tap su profilo offline o takeover confermato su profilo online
    socket.on('claim', (raw: unknown, ack?: (res: JoinResponse | ClaimErrorResponse) => void) => {
      const parsed = ClaimRequestSchema.safeParse(raw)
      if (!parsed.success) {
        ack?.({ ok: false, code: 'invalid', message: 'Richiesta profilo non valida.' })
        return
      }
      const res = engine.claimProfile(parsed.data.playerId, Boolean(parsed.data.confirmTakeover))
      if (res.ok) {
        // Se il profilo era attivo su un altro socket, lo scollega pulendo prima i metadati
        for (const [otherId, otherMeta] of socketMeta.entries()) {
          if (otherId !== socket.id && otherMeta.playerId === res.playerId && otherMeta.sessionId === res.sessionId) {
            otherMeta.role = null
            otherMeta.playerId = null
            otherMeta.sessionId = null
            const otherSocket = io.sockets.sockets.get(otherId)
            if (otherSocket) {
              otherSocket.emit('profile:takenOver', {
                playerId: res.playerId,
                message: 'Il profilo è stato spostato su un altro telefono.',
              })
              otherSocket.disconnect(true)
            }
          }
        }
        const meta = socketMeta.get(socket.id)
        if (meta) {
          meta.role = 'player'
          meta.sessionId = res.sessionId
          meta.playerId = res.playerId
        }
        ack?.(res)
        sendSnapshotToSocket(socket)
      } else {
        ack?.(res)
      }
    })

    // Generazione codice recupero profilo (riservata alla Regia abbinata)
    socket.on(
      'admin:rebindCode',
      (
        raw: unknown,
        ack?: (res: { ok: boolean, playerId?: string, playerName?: string, code?: string, expiresAtMs?: number, message?: string }) => void,
      ) => {
        const meta = socketMeta.get(socket.id)
        if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
          ack?.({ ok: false, message: 'Non autorizzato.' })
          return
        }
        const playerId = typeof raw === 'object' && raw !== null ? String((raw as { playerId?: unknown }).playerId ?? '') : ''
        ack?.(engine.issuePlayerRebindCode(playerId))
      },
    )

    socket.on(
      'admin:renamePlayer',
      (raw: unknown, ack?: (res: { ok: boolean, name?: string, message?: string }) => void) => {
        const meta = socketMeta.get(socket.id)
        if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
          ack?.({ ok: false, message: 'Non autorizzato.' })
          return
        }
        const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
        const playerId = String(obj.playerId ?? '')
        const name = String(obj.name ?? '')
        const commandId = typeof obj.commandId === 'string' && obj.commandId.length > 0 ? obj.commandId : undefined
        ack?.(engine.renamePlayer(playerId, name, commandId))
      },
    )

    socket.on(
      'admin:removePlayer',
      (raw: unknown, ack?: (res: { ok: boolean, playerName?: string, message?: string }) => void) => {
        const meta = socketMeta.get(socket.id)
        if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
          ack?.({ ok: false, message: 'Non autorizzato.' })
          return
        }
        const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
        const playerId = String(obj.playerId ?? '')
        const commandId = typeof obj.commandId === 'string' && obj.commandId.length > 0 ? obj.commandId : undefined
        ack?.(engine.removePlayer(playerId, commandId))
      },
    )

    socket.on(
      'admin:adjustPoints',
      (
        raw: unknown,
        ack?: (res: { ok: boolean, points?: number, appliedDelta?: number, playerName?: string, message?: string }) => void,
      ) => {
        const meta = socketMeta.get(socket.id)
        if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
          ack?.({ ok: false, message: 'Non autorizzato.' })
          return
        }
        const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
        const playerId = String(obj.playerId ?? '')
        const delta = Number(obj.delta ?? 0)
        const commandId = typeof obj.commandId === 'string' && obj.commandId.length > 0 ? obj.commandId : undefined
        ack?.(engine.adjustPlayerPoints(playerId, delta, commandId))
      },
    )

    socket.on(
      'admin:discardGuestTake',
      (raw: unknown, ack?: (res: { ok: boolean, message?: string }) => void) => {
        const meta = socketMeta.get(socket.id)
        if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
          ack?.({ ok: false, message: 'Non autorizzato.' })
          return
        }
        const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
        const takeId = String(obj.takeId ?? '')
        const commandId = typeof obj.commandId === 'string' && obj.commandId.length > 0 ? obj.commandId : undefined
        ack?.(engine.discardPendingGuestTake(takeId, commandId))
      },
    )

    socket.on('admin:testAudio', (_raw: unknown, ack?: (res: { ok: boolean }) => void) => {
      const meta = socketMeta.get(socket.id)
      if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
        ack?.({ ok: false })
        return
      }
      io.emit('tv:testAudio')
      ack?.({ ok: true })
    })

    // Pausa volontaria / rientro dal telefono
    socket.on('player:color', (color: number, ack?: (res: { ok: boolean }) => void) => {
      const meta = socketMeta.get(socket.id)
      const ok = !!(meta?.sessionId && meta.playerId && engine.setPlayerColor(meta.sessionId, meta.playerId, color))
      ack?.({ ok })
    })

    socket.on('player:spectator', (raw: unknown, ack?: (res: { ok: boolean }) => void) => {
      const meta = socketMeta.get(socket.id)
      const parsed = SpectatorToggleSchema.safeParse(raw)
      if (!meta || !meta.playerId || !meta.sessionId || !parsed.success) {
        ack?.({ ok: false })
        return
      }
      const ok = engine.setPlayerSpectator(meta.sessionId, meta.playerId, parsed.data.spectator)
      ack?.({ ok })
    })

    socket.on('pair', (raw: unknown, ack?: (res: PairResponse | PairErrorResponse) => void) => {
      const parsed = PairRequestSchema.safeParse(raw)
      if (!parsed.success) {
        ack?.({ ok: false, code: 'invalid_code', message: 'Codice regia non valido.' })
        return
      }
      const res = engine.pairAdmin(parsed.data.code, parsed.data.adminToken)
      if (res.ok) {
        const meta = socketMeta.get(socket.id)
        if (meta) {
          meta.adminToken = res.adminToken
          // Se il client non è già un giocatore sul telefono, imposta ruolo admin dedicato
          if (meta.role === null) {
            meta.role = 'admin'
          }
          meta.sessionId = engine.getActiveSessionId()
        }
        ack?.(res)
        if (meta?.role === 'admin') {
          sendSnapshotToSocket(socket)
        } else {
          // Player che ha abbinato la regia dal proprio telefono: invia sia player snapshot sia admin snapshot
          sendSnapshotToSocket(socket)
          socket.emit('admin:snapshot', engine.getAdminSnapshot())
        }
      } else {
        ack?.(res)
      }
    })

    socket.on('answer', (raw: unknown, ack?: (receipt: Receipt) => void) => {
      const meta = socketMeta.get(socket.id)
      const parsed = AnswerSchema.safeParse(raw)
      if (!parsed.success) {
        const cmdId =
          typeof raw === 'object' && raw !== null && 'commandId' in raw
            ? String((raw as { commandId?: unknown }).commandId ?? 'unknown')
            : 'unknown'
        const r: Receipt = { commandId: cmdId, revision: 0, ok: false, code: 'invalid' }
        socket.emit('receipt', r)
        ack?.(r)
        return
      }
      if (!meta || !meta.playerId) {
        const r: Receipt = { commandId: parsed.data.commandId, revision: 0, ok: false, code: 'forbidden' }
        socket.emit('receipt', r)
        ack?.(r)
        return
      }
      const receipt = engine.handleAnswer(meta.playerId, parsed.data as Parameters<GameEngine['handleAnswer']>[1])
      socket.emit('receipt', receipt)
      ack?.(receipt)
    })

    socket.on('admin', (raw: unknown, ack?: (receipt: Receipt) => void) => {
      const meta = socketMeta.get(socket.id)
      const parsed = ControlSchema.safeParse(raw)
      if (!parsed.success) {
        const cmdId =
          typeof raw === 'object' && raw !== null && 'commandId' in raw
            ? String((raw as { commandId?: unknown }).commandId ?? 'unknown')
            : 'unknown'
        const r: Receipt = { commandId: cmdId, revision: 0, ok: false, code: 'invalid' }
        socket.emit('receipt', r)
        ack?.(r)
        return
      }
      if (!meta || !engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
        const r: Receipt = { commandId: parsed.data.commandId, revision: 0, ok: false, code: 'forbidden' }
        socket.emit('receipt', r)
        ack?.(r)
        return
      }
      const receipt = engine.handleAdminControl(parsed.data)
      socket.emit('receipt', receipt)
      ack?.(receipt)
      // Se il comando arriva da un telefono giocatore con pannello regia, aggiorna anche admin:snapshot
      if (meta.role === 'player') {
        socket.emit('admin:snapshot', engine.getAdminSnapshot())
      }
    })

    socket.on('session:request', (raw: unknown, ack?: (res: { ok: boolean, sessionId?: string, message?: string }) => void) => {
      const meta = socketMeta.get(socket.id)
      const remoteAddr = socket.handshake.address || ''
      const isLocal = remoteAddr === '127.0.0.1' || remoteAddr === '::1' || remoteAddr === '::ffff:127.0.0.1'
      const isAdmin = Boolean(meta && engine.isAdminTokenValid(meta.adminToken ?? undefined))
      if (!isLocal && !isAdmin) {
        ack?.({ ok: false, message: 'Non autorizzato.' })
        return
      }
      const parsed = SessionRequestSchema.safeParse(raw)
      if (!parsed.success) {
        ack?.({ ok: false, message: 'Comando sessione non valido.' })
        return
      }
      const res = engine.handleSessionRequest(parsed.data)
      ack?.(res)
    })

    socket.on('resync', (raw: unknown) => {
      const parsed = ResyncRequestSchema.safeParse(raw)
      const meta = socketMeta.get(socket.id)
      if (!parsed.success || !meta) return

      if (parsed.data.role === 'tv') {
        if (meta.role !== 'tv') {
          meta.role = 'tv'
          engine.onTvConnected()
        }
        sendSnapshotToSocket(socket)
      } else if (parsed.data.role === 'admin') {
        if (engine.isAdminTokenValid(meta.adminToken ?? undefined)) {
          if (meta.role === 'player') {
            socket.emit('admin:snapshot', engine.getAdminSnapshot())
          } else {
            meta.role = 'admin'
            sendSnapshotToSocket(socket)
          }
        }
      } else if (parsed.data.role === 'player') {
        sendSnapshotToSocket(socket)
      }
    })

    socket.on(
      'player:leave',
      (ack?: (res: { ok: boolean, removedFromLobby?: boolean }) => void) => {
        const meta = socketMeta.get(socket.id)
        if (!meta || meta.role !== 'player' || !meta.playerId || !meta.sessionId) {
          ack?.({ ok: true, removedFromLobby: false })
          return
        }
        const { playerId, sessionId } = meta
        meta.role = null
        meta.playerId = null
        meta.sessionId = null

        const snap = engine.getTvSnapshot()
        if (snap && snap.sessionId === sessionId && snap.phase === 'lobby') {
          const res = engine.removePlayer(playerId)
          ack?.({ ok: res.ok, removedFromLobby: res.ok })
          return
        }

        engine.markPlayerDisconnected(sessionId, playerId)
        ack?.({ ok: true, removedFromLobby: false })
      },
    )

    socket.on('disconnect', () => {
      const meta = socketMeta.get(socket.id)
      socketMeta.delete(socket.id)
      if (!meta) return
      if (meta.role === 'tv') {
        engine.onTvDisconnected()
      } else if (meta.role === 'player' && meta.sessionId && meta.playerId) {
        // Verifica che non esista un altro socket attivo per lo stesso playerId
        let stillConnected = false
        for (const other of socketMeta.values()) {
          if (other.playerId === meta.playerId && other.sessionId === meta.sessionId) {
            stillConnected = true
            break
          }
        }
        if (!stillConnected) {
          engine.markPlayerDisconnected(meta.sessionId, meta.playerId)
        }
      }
    })
  })

  await new Promise<void>((resolveListen, rejectListen) => {
    httpServer.once('error', rejectListen)
    httpServer.listen(requestedPort, host, () => {
      httpServer.off('error', rejectListen)
      resolveListen()
    })
  })

  const addr = httpServer.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort
  const lan = detectLanInfo(actualPort)
  const qrSvg = await generateQrSvg(lan.lanUrl)
  engine.updateNetworkInfo(lan.lanUrl, qrSvg)

  const close = async (): Promise<void> => {
    engine.dispose()
    await new Promise<void>((res) => io.close(() => res()))
    await new Promise<void>((res) => httpServer.close(() => res()))
    db.close()
  }

  return {
    httpServer,
    io,
    engine,
    db,
    port: actualPort,
    lanUrl: lan.lanUrl,
    localUrl: lan.localUrl,
    pairingCode: engine.getPairingCode(),
    close,
  }
}
