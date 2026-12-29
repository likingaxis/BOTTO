import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import {
  getBasePriceAccounting,
  loadRawSongCatalog,
  loadRealHerdPack,
  loadRealHigherPack,
  loadRealPricePack,
  loadRealSongPack,
  loadRealTakesPack,
} from '../server/content-loader.js'

const tempDirs: string[] = []
const servers: BottoServerHandle[] = []

function makeTempWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'botto-resilience-'))
  tempDirs.push(dir)
  return {
    dir,
    dbPath: join(dir, 'botto.sqlite'),
    backupDir: join(dir, 'backups'),
    recapDir: join(dir, 'storico'),
    settingsPath: join(dir, 'settings.json'),
    selfieDir: join(dir, 'selfies'),
  }
}

afterEach(async () => {
  while (servers.length > 0) await servers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('Pacchetto base offline (separato dalle espansioni personali) e 4 paracadute di emergenza', () => {
  it('loads all base offline content packs with explicit Price accounting (54 = 1 tutorial + 3 finale + 50 ordinary) and existing local media', async () => {
    const accounting = getBasePriceAccounting()
    expect(accounting.sourceTotal).toBe(54)
    expect(accounting.tutorial).toBe(1)
    expect(accounting.finale).toBe(3)
    expect(accounting.ordinary).toBe(50)
    expect(accounting.playableTotal).toBe(53)
    expect(accounting.validMediaTotal).toBe(54)

    // Caricamento esplicito del solo pacchetto base (customContentDir: null) separato dalle espansioni personali
    const price = loadRealPricePack({ customContentDir: null })
    const higher = loadRealHigherPack({ customContentDir: null })
    const herd = loadRealHerdPack({ customContentDir: null })
    const takes = loadRealTakesPack({ customContentDir: null })

    expect(price.length).toBe(53)
    expect(price.some((q) => q.assetId === 'item-23')).toBe(false)
    expect(price.every((q) => !q.isDemo && existsSync(q.assetPath) && q.priceCents > 0)).toBe(true)
    expect(higher.length).toBe(36)
    expect(
      higher.every(
        (q) =>
          typeof q.assetPathA === 'string' &&
          existsSync(q.assetPathA) &&
          typeof q.assetPathB === 'string' &&
          existsSync(q.assetPathB),
      ),
    ).toBe(true)
    expect(herd.length).toBe(48)
    expect(takes.length).toBe(45)

    const ws = makeTempWorkspace()
    const server = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      useRealContent: true,
    })
    servers.push(server)

    // Verifica serving HTTP dell'immagine reale via ID neutro (nessun prezzo nel path)
    const first = price[0]!
    const mediaRes = await fetch(`${server.localUrl}/media/price/${first.assetId}`)
    expect(mediaRes.status).toBe(200)
    expect(mediaRes.headers.get('content-type')).toMatch(/image\/(jpeg|png|webp|avif)/)
  })

  it('supports profile rebind code (no duplicate), pause/toggle QR overlay, voluntary spectator pause, and rotating SQLite backups', async () => {
    const ws = makeTempWorkspace()
    const server = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      timings: { drawMs: 5000, introMs: 5000, openMs: 5000, revealMs: 5000, standingsMs: 5000 },
    })
    servers.push(server)

    const start = server.engine.handleSessionRequest({
      commandId: 'start-res',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['price'],
      intermezzo: 'off',
      questionCount: 1,
    })
    const sid = start.ok ? start.sessionId : ''

    const p1 = server.engine.joinPlayer({ name: 'Mario', avatarId: 'smile' })
    const p2 = server.engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })
    if (!p1.ok || !p2.ok) throw new Error('join failed')

    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'go', expectedRevision: 1, action: 'startRound' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk1', expectedRevision: 1, action: 'skip' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk2', expectedRevision: 1, action: 'skip' })

    const openSnap = server.engine.getTvSnapshot()!
    expect(openSnap.showQr).toBe(false)

    // 1. Toggle QR dalla regia -> showQr diventa true
    server.engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'qr-on',
      expectedRevision: openSnap.revision,
      action: 'toggleQr',
      value: true,
    })
    expect(server.engine.getTvSnapshot()?.showQr).toBe(true)

    // 2. B3: con toggleQr=false, la pausa NON forza automaticamente il QR (QR solo su richiesta Q/Regia)
    server.engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'qr-off',
      expectedRevision: openSnap.revision + 1,
      action: 'toggleQr',
      value: false,
    })
    server.engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'pause-qr',
      expectedRevision: openSnap.revision + 2,
      action: 'pause',
    })
    expect(server.engine.getTvSnapshot()?.showQr).toBe(false)

    server.engine.handleAdminControl({
      kind: 'admin',
      sessionId: sid,
      commandId: 'resume-qr',
      expectedRevision: openSnap.revision + 3,
      action: 'resume',
    })
    expect(server.engine.getTvSnapshot()?.showQr).toBe(false)

    // 3. Mario invia la stima, poi "perde il telefono" -> Regia genera codice recupero monouso
    server.engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'price',
      sessionId: sid,
      roundId: openSnap.roundId!,
      stepId: openSnap.stepId!,
      commandId: 'mario-ans',
      payload: { cents: 5000 },
    })

    const codeRes = server.engine.issuePlayerRebindCode(p1.playerId)
    expect(codeRes.ok).toBe(true)
    const code = codeRes.ok ? codeRes.code : ''

    // Nuovo browser si ricollega con codice -> stesso playerId, token ruotato, zero duplicati!
    const rebound = server.engine.rebindPlayerByCode(code)
    expect(rebound.ok).toBe(true)
    if (rebound.ok) {
      expect(rebound.playerId).toBe(p1.playerId)
      expect(rebound.resumeToken).not.toBe(p1.resumeToken)
      expect(rebound.name).toBe('Mario')
    }
    expect(server.engine.getTvSnapshot()?.players).toHaveLength(2)

    // Il codice è monouso: un secondo tentativo viene respinto
    const replayCode = server.engine.rebindPlayerByCode(code)
    expect(replayCode.ok).toBe(false)

    // 4. Pausa volontaria / rientro spettatore
    expect(server.engine.setPlayerSpectator(sid, p2.playerId, true)).toBe(true)
    expect(server.engine.getPlayerSnapshot(p2.playerId)?.spectator).toBe(true)
    expect(server.engine.setPlayerSpectator(sid, p2.playerId, false)).toBe(true)
    expect(server.engine.getPlayerSnapshot(p2.playerId)?.spectator).toBe(false)

    // 5. Fine manche -> crea automaticamente backup SQLite in backupDir!
    server.engine.handleAnswer(p2.playerId, {
      kind: 'answer',
      game: 'price',
      sessionId: sid,
      roundId: openSnap.roundId!,
      stepId: openSnap.stepId!,
      commandId: 'giulia-ans',
      payload: { cents: 4000 },
    })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'sk-rev', expectedRevision: 1, action: 'skip' }) // reveal->standings (crea backup!)

    expect(existsSync(ws.backupDir)).toBe(true)
    const backups = readdirSync(ws.backupDir).filter((f) => f.endsWith('.sqlite'))
    expect(backups.length).toBeGreaterThanOrEqual(1)
  })

  it('validates the 36-song catalog metadata, stays hidden with 0 local clips, and auto-activates as soon as mp3/wav clips exist', async () => {
    const raw = loadRawSongCatalog()
    expect(raw.length).toBe(36)

    const ids = new Set(raw.map((r) => r.id))
    const clips = new Set(raw.map((r) => r.clipId))
    expect(ids.size).toBe(36)
    expect(clips.size).toBe(36)
    expect(raw.every((r) => /^clip-\d{2}$/.test(r.clipId) && r.title.length > 0 && r.artist.length > 0)).toBe(true)

    // Con 0 file audio reali presenti, il pacchetto resta vuoto (canale auto-nascosto in Piazza)
    const tempEmptyRoot = mkdtempSync(join(tmpdir(), 'botto-song-empty-'))
    tempDirs.push(tempEmptyRoot)
    mkdirSync(join(tempEmptyRoot, 'song', 'media'), { recursive: true })
    copyFileSync(
      resolve(process.cwd(), 'content/song/pack.json'),
      join(tempEmptyRoot, 'song', 'pack.json'),
    )
    expect(loadRealSongPack(tempEmptyRoot)).toHaveLength(0)

    // Appena arrivano file mp3/wav/m4a/ogg non vuoti, vengono caricati automaticamente
    writeFileSync(join(tempEmptyRoot, 'song', 'media', 'clip-01.mp3'), Buffer.from('FAKE-MP3-BYTES'))
    writeFileSync(join(tempEmptyRoot, 'song', 'media', 'clip-02.wav'), Buffer.from('FAKE-WAV-BYTES'))
    writeFileSync(join(tempEmptyRoot, 'song', 'media', 'clip-03.mp3'), Buffer.alloc(0)) // file vuoto ignorato!

    const loaded = loadRealSongPack(tempEmptyRoot)
    expect(loaded).toHaveLength(2)
    expect(loaded.map((q) => q.clipId)).toEqual(['clip-01', 'clip-02'])

    // Verifica reale end-to-end dei 36 file MP3 sul disco + serving HTTP /media/song/clip-01 senza leak nei header
    const realSongs = loadRealSongPack()
    expect(realSongs.length).toBe(36)
    const ws = makeTempWorkspace()
    const srv = await createBottoServer({
      port: 0,
      dbPath: ws.dbPath,
      backupDir: ws.backupDir,
      recapDir: ws.recapDir,
      settingsPath: ws.settingsPath,
      selfieDir: ws.selfieDir,
      useRealContent: true,
    })
    servers.push(srv)

    const audioRes = await fetch(`${srv.localUrl}/media/song/clip-01`)
    expect(audioRes.status).toBe(200)
    expect(audioRes.headers.get('content-type')).toMatch(/audio\/mpeg|audio\/mp3/)
    expect(audioRes.headers.get('cache-control')).toBe('no-store')
    const bytes = new Uint8Array(await audioRes.arrayBuffer())
    expect(bytes.byteLength).toBeGreaterThan(100_000)
  })

  it('supports Regia live controls (rename, remove duplicate, atomic ledger adjust, anonymous guest take moderation) and exports Party Recap HTML', async () => {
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

    const start = server.engine.handleSessionRequest({
      commandId: 'start-regia-tools',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['price'],
      intermezzo: 'off',
      enableFinale: false,
      questionCount: 1,
    })
    const sid = start.ok ? start.sessionId : ''

    const p1 = server.engine.joinPlayer({ name: 'Luva', avatarId: 'smile' })
    const p2 = server.engine.joinPlayer({ name: 'Sara', avatarId: 'wink' })
    const ghost = server.engine.joinPlayer({ name: 'Duplicato', avatarId: 'flat' })
    if (!p1.ok || !p2.ok || !ghost.ok) throw new Error('join failed')

    // 1. Rinomina refuso
    const renamed = server.engine.renamePlayer(p1.playerId, 'Luca')
    expect(renamed.ok).toBe(true)
    expect(server.engine.getTvSnapshot()?.players.find((p) => p.playerId === p1.playerId)?.name).toBe('Luca')

    // 2. Rimuovi duplicato/fantasma
    const removed = server.engine.removePlayer(ghost.playerId)
    expect(removed.ok).toBe(true)
    expect(server.engine.getTvSnapshot()?.players).toHaveLength(2)

    // 3. Modifica manuale punti tracciata nel ledger SQLite
    const adj = server.engine.adjustPlayerPoints(p1.playerId, 10)
    expect(adj.ok).toBe(true)
    expect(server.engine.getTvSnapshot()?.players.find((p) => p.playerId === p1.playerId)?.points).toBe(10)
    expect(server.db.listLedger(sid).some((e) => e.player_id === p1.playerId && e.reason === 'admin_adjust' && e.points === 10)).toBe(true)

    // 4. Moderazione anonima Hot Take ospite
    expect(server.engine.submitAnonymousGuestTake('La carbonara con la panna dovrebbe essere illegale')).toEqual({ ok: true })
    const adminSnapBefore = server.engine.getAdminSnapshot()
    expect(adminSnapBefore?.guestTakes?.length).toBe(1)
    const takeId = adminSnapBefore!.guestTakes![0]!.id
    expect(server.engine.discardPendingGuestTake(takeId)).toEqual({ ok: true })
    expect(server.engine.getAdminSnapshot()?.guestTakes?.length).toBe(0)

    // 5. Fine Serata -> genera automaticamente "Ricordo della Serata" HTML in recapDir (e NON prima durante pausa!)
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 's1', expectedRevision: 1, action: 'startRound' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'p-check', expectedRevision: 1, action: 'pause' })
    expect(existsSync(ws.recapDir)).toBe(false)
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'r-check', expectedRevision: 1, action: 'resume' })
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 's2', expectedRevision: 1, action: 'skip' }) // draw->intro
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 's3', expectedRevision: 1, action: 'skip' }) // intro->open
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 's4', expectedRevision: 1, action: 'skip' }) // open->standings
    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 's5', expectedRevision: 1, action: 'skip' }) // standings->end

    expect(server.engine.getTvSnapshot()?.phase).toBe('end')
    expect(existsSync(ws.recapDir)).toBe(true)
    const recaps = readdirSync(ws.recapDir).filter((f) => f.endsWith('.html'))
    expect(recaps.length).toBe(1)
  })
})
