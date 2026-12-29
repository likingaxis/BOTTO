import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Mode, Phase, Receipt } from '../shared/contracts.js'

export interface SessionRow {
  id: string
  mode_kind: Mode['kind']
  mode_game: string | null
  status: 'active' | 'paused' | 'ended'
  phase: Phase
  revision: number
  paused: number
  remaining_ms: number | null
  closes_at_ms: number | null
  state_json: string
  created_at_ms: number
  updated_at_ms: number
}

export interface PlayerRow {
  session_id: string
  player_id: string
  resume_token: string
  name: string
  avatar_id: string
  selfie_url: string | null
  spectator: number
  missed_questions: number
  points: number
  last_delta: number
  created_at_ms: number
}

export interface LedgerEntryInput {
  sessionId: string
  eventId: string
  playerId: string
  reason: string
  points: number
  createdAtMs: number
}

export class BottoDatabase {
  private readonly db: DatabaseSync
  private readonly dbPath: string

  constructor(dbPath: string) {
    this.dbPath = dbPath
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true })
    }
    this.db = new DatabaseSync(dbPath)
    this.db.exec('PRAGMA journal_mode = WAL;')
    this.db.exec('PRAGMA foreign_keys = ON;')
    this.initSchema()
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        mode_kind TEXT NOT NULL,
        mode_game TEXT,
        status TEXT NOT NULL,
        phase TEXT NOT NULL,
        revision INTEGER NOT NULL,
        paused INTEGER NOT NULL DEFAULT 0,
        remaining_ms INTEGER,
        closes_at_ms INTEGER,
        state_json TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS players (
        session_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        resume_token TEXT NOT NULL,
        name TEXT NOT NULL,
        avatar_id TEXT NOT NULL,
        selfie_url TEXT,
        spectator INTEGER NOT NULL DEFAULT 0,
        missed_questions INTEGER NOT NULL DEFAULT 0,
        points INTEGER NOT NULL DEFAULT 0,
        last_delta INTEGER NOT NULL DEFAULT 0,
        created_at_ms INTEGER NOT NULL,
        PRIMARY KEY (session_id, player_id),
        UNIQUE (session_id, resume_token),
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS receipts (
        session_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        command_id TEXT NOT NULL,
        revision INTEGER NOT NULL,
        receipt_json TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL,
        PRIMARY KEY (session_id, player_id, command_id),
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS answers (
        session_id TEXT NOT NULL,
        round_id TEXT NOT NULL,
        step_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        command_id TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        accepted_at_ms INTEGER NOT NULL,
        PRIMARY KEY (session_id, round_id, step_id, player_id),
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS point_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        reason TEXT NOT NULL,
        points INTEGER NOT NULL,
        created_at_ms INTEGER NOT NULL,
        UNIQUE (session_id, event_id, player_id, reason),
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS command_log (
        scope TEXT NOT NULL,
        command_id TEXT NOT NULL,
        result_json TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL,
        PRIMARY KEY (scope, command_id)
      );
    `)
    // Migrazione leggera per database già creati in T01 privi della colonna selfie_url
    const cols = this.db.prepare('PRAGMA table_info(players)').all() as { name: string }[]
    if (!cols.some((c) => c.name === 'selfie_url')) {
      this.db.exec('ALTER TABLE players ADD COLUMN selfie_url TEXT;')
    }
  }

  close(): void {
    this.db.close()
  }

  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      this.db.exec('COMMIT')
      return result
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  upsertSession(row: SessionRow): void {
    const stmt = this.db.prepare(`
      INSERT INTO sessions (
        id, mode_kind, mode_game, status, phase, revision,
        paused, remaining_ms, closes_at_ms, state_json, created_at_ms, updated_at_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        mode_kind = excluded.mode_kind,
        mode_game = excluded.mode_game,
        status = excluded.status,
        phase = excluded.phase,
        revision = excluded.revision,
        paused = excluded.paused,
        remaining_ms = excluded.remaining_ms,
        closes_at_ms = excluded.closes_at_ms,
        state_json = excluded.state_json,
        updated_at_ms = excluded.updated_at_ms
    `)
    stmt.run(
      row.id,
      row.mode_kind,
      row.mode_game,
      row.status,
      row.phase,
      row.revision,
      row.paused,
      row.remaining_ms,
      row.closes_at_ms,
      row.state_json,
      row.created_at_ms,
      row.updated_at_ms,
    )
  }

  getSession(sessionId: string): SessionRow | null {
    const row = this.db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as unknown as SessionRow | undefined
    return row ?? null
  }

  listSessions(): SessionRow[] {
    return this.db
      .prepare('SELECT * FROM sessions ORDER BY updated_at_ms DESC')
      .all() as unknown as SessionRow[]
  }

  getLatestResumablePartySession(): SessionRow | null {
    const row = this.db
      .prepare(`
        SELECT * FROM sessions
        WHERE mode_kind = 'party' AND status != 'ended'
        ORDER BY updated_at_ms DESC
        LIMIT 1
      `)
      .get() as unknown as SessionRow | undefined
    return row ?? null
  }

  getLatestOpenSession(): SessionRow | null {
    const row = this.db
      .prepare(`
        SELECT * FROM sessions
        WHERE status != 'ended'
        ORDER BY updated_at_ms DESC
        LIMIT 1
      `)
      .get() as unknown as SessionRow | undefined
    return row ?? null
  }

  listResumableSessions(limit = 20): SessionRow[] {
    return this.db
      .prepare(`
        SELECT * FROM sessions
        WHERE status != 'ended'
        ORDER BY updated_at_ms DESC
        LIMIT ?
      `)
      .all(limit) as unknown as SessionRow[]
  }

  deleteSession(sessionId: string): boolean {
    const res = this.db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId)
    return Number(res.changes ?? 0) > 0
  }

  deleteAllResumableSessions(): string[] {
    return this.transaction(() => {
      const rows = this.db
        .prepare("SELECT id FROM sessions WHERE status != 'ended'")
        .all() as { id: string }[]
      const ids = rows.map((r) => r.id)
      if (ids.length > 0) {
        this.db.prepare("DELETE FROM sessions WHERE status != 'ended'").run()
      }
      return ids
    })
  }

  upsertPlayer(row: PlayerRow): void {
    const stmt = this.db.prepare(`
      INSERT INTO players (
        session_id, player_id, resume_token, name, avatar_id, selfie_url,
        spectator, missed_questions, points, last_delta, created_at_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id, player_id) DO UPDATE SET
        resume_token = excluded.resume_token,
        name = excluded.name,
        avatar_id = excluded.avatar_id,
        selfie_url = excluded.selfie_url,
        spectator = excluded.spectator,
        missed_questions = excluded.missed_questions,
        points = excluded.points,
        last_delta = excluded.last_delta
    `)
    stmt.run(
      row.session_id,
      row.player_id,
      row.resume_token,
      row.name,
      row.avatar_id,
      row.selfie_url,
      row.spectator,
      row.missed_questions,
      row.points,
      row.last_delta,
      row.created_at_ms,
    )
  }

  listPlayers(sessionId: string): PlayerRow[] {
    return this.db
      .prepare('SELECT * FROM players WHERE session_id = ? ORDER BY created_at_ms ASC, player_id ASC')
      .all(sessionId) as unknown as PlayerRow[]
  }

  deletePlayer(sessionId: string, playerId: string): void {
    this.db
      .prepare('DELETE FROM players WHERE session_id = ? AND player_id = ?')
      .run(sessionId, playerId)
  }

  findPlayerByResumeToken(sessionId: string, resumeToken: string): PlayerRow | null {
    const row = this.db
      .prepare('SELECT * FROM players WHERE session_id = ? AND resume_token = ?')
      .get(sessionId, resumeToken) as unknown as PlayerRow | undefined
    return row ?? null
  }

  getReceipt(sessionId: string, playerId: string, commandId: string): Receipt | null {
    const row = this.db
      .prepare('SELECT receipt_json FROM receipts WHERE session_id = ? AND player_id = ? AND command_id = ?')
      .get(sessionId, playerId, commandId) as { receipt_json: string } | undefined
    return row ? (JSON.parse(row.receipt_json) as Receipt) : null
  }

  hasAnswer(sessionId: string, roundId: string, stepId: string, playerId: string): boolean {
    const row = this.db
      .prepare(
        'SELECT 1 as found FROM answers WHERE session_id = ? AND round_id = ? AND step_id = ? AND player_id = ?',
      )
      .get(sessionId, roundId, stepId, playerId) as { found: number } | undefined
    return Boolean(row?.found)
  }

  saveAnswerAndReceipt(params: {
    sessionRow: SessionRow
    roundId: string
    stepId: string
    playerId: string
    commandId: string
    payloadJson: string
    acceptedAtMs: number
    receipt: Receipt
  }): void {
    this.transaction(() => {
      this.db
        .prepare(`
          INSERT INTO answers (session_id, round_id, step_id, player_id, command_id, payload_json, accepted_at_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          params.sessionRow.id,
          params.roundId,
          params.stepId,
          params.playerId,
          params.commandId,
          params.payloadJson,
          params.acceptedAtMs,
        )

      this.db
        .prepare(`
          INSERT INTO receipts (session_id, player_id, command_id, revision, receipt_json, created_at_ms)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(
          params.sessionRow.id,
          params.playerId,
          params.commandId,
          params.receipt.revision,
          JSON.stringify(params.receipt),
          params.acceptedAtMs,
        )

      this.upsertSession(params.sessionRow)
    })
  }

  saveRejectedReceipt(params: {
    sessionId: string
    playerId: string
    commandId: string
    receipt: Receipt
    createdAtMs: number
  }): void {
    this.db
      .prepare(`
        INSERT OR IGNORE INTO receipts (session_id, player_id, command_id, revision, receipt_json, created_at_ms)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        params.sessionId,
        params.playerId,
        params.commandId,
        params.receipt.revision,
        JSON.stringify(params.receipt),
        params.createdAtMs,
      )
  }

  /**
   * Registra accrediti nel ledger con vincolo di unicità (session_id, event_id, player_id, reason),
   * ricalcola i totali dal ledger in modo atomico e aggiorna la sessione.
   * Restituisce i totali aggiornati per giocatore.
   */
  applyLedgerAndSaveSession(params: {
    sessionRow: SessionRow
    entries: LedgerEntryInput[]
    playerUpdates: { playerId: string, spectator: number, missedQuestions: number, lastDelta: number }[]
  }): Record<string, number> {
    return this.transaction(() => {
      const insertLedger = this.db.prepare(`
        INSERT OR IGNORE INTO point_ledger (session_id, event_id, player_id, reason, points, created_at_ms)
        VALUES (?, ?, ?, ?, ?, ?)
      `)

      for (const entry of params.entries) {
        insertLedger.run(
          entry.sessionId,
          entry.eventId,
          entry.playerId,
          entry.reason,
          entry.points,
          entry.createdAtMs,
        )
      }

      const totals: Record<string, number> = {}
      const sumStmt = this.db.prepare(`
        SELECT COALESCE(SUM(points), 0) AS total
        FROM point_ledger
        WHERE session_id = ? AND player_id = ?
      `)
      const updatePlayer = this.db.prepare(`
        UPDATE players
        SET points = ?, last_delta = ?, spectator = ?, missed_questions = ?
        WHERE session_id = ? AND player_id = ?
      `)

      for (const upd of params.playerUpdates) {
        const sumRow = sumStmt.get(params.sessionRow.id, upd.playerId) as { total: number } | undefined
        const total = Number(sumRow?.total ?? 0)
        totals[upd.playerId] = total
        updatePlayer.run(
          total,
          upd.lastDelta,
          upd.spectator,
          upd.missedQuestions,
          params.sessionRow.id,
          upd.playerId,
        )
      }

      this.upsertSession(params.sessionRow)
      return totals
    })
  }

  listLedger(sessionId: string): { event_id: string, player_id: string, reason: string, points: number }[] {
    return this.db
      .prepare('SELECT event_id, player_id, reason, points FROM point_ledger WHERE session_id = ? ORDER BY id ASC')
      .all(sessionId) as unknown as { event_id: string, player_id: string, reason: string, points: number }[]
  }

  getCommandLog<T>(scope: string, commandId: string): T | null {
    const row = this.db
      .prepare('SELECT result_json FROM command_log WHERE scope = ? AND command_id = ?')
      .get(scope, commandId) as { result_json: string } | undefined
    return row ? (JSON.parse(row.result_json) as T) : null
  }

  saveCommandLog(scope: string, commandId: string, result: unknown, createdAtMs: number): void {
    this.db
      .prepare(`
        INSERT OR IGNORE INTO command_log (scope, command_id, result_json, created_at_ms)
        VALUES (?, ?, ?, ?)
      `)
      .run(scope, commandId, JSON.stringify(result), createdAtMs)
  }

  /**
   * Crea uno snapshot atomico del database tramite VACUUM INTO (sicuro anche in WAL mode)
   * e conserva automaticamente gli ultimi `maxKeep` backup rotativi.
   */
  createBackupSnapshot(backupDir: string, tag: string, maxKeep = 10): string | null {
    if (this.dbPath === ':memory:') return null
    try {
      mkdirSync(backupDir, { recursive: true })
      const safeTag = tag.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'snap'
      const filename = `botto-${safeTag}-${Date.now()}.sqlite`
      const targetPath = join(backupDir, filename)
      const escaped = targetPath.replace(/'/g, "''")
      this.db.exec(`VACUUM INTO '${escaped}';`)

      const files = readdirSync(backupDir)
        .filter((f) => f.startsWith('botto-') && f.endsWith('.sqlite'))
        .sort()
      while (files.length > maxKeep) {
        const oldest = files.shift()
        if (oldest) rmSync(join(backupDir, oldest), { force: true })
      }
      return targetPath
    } catch {
      return null
    }
  }

  countBackups(backupDir: string): number {
    if (!existsSync(backupDir)) return 0
    return readdirSync(backupDir).filter((f) => f.startsWith('botto-') && f.endsWith('.sqlite')).length
  }
}
