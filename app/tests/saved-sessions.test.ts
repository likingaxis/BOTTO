import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'

const tempDirs: string[] = []

function makeTempDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-saved-'))
  tempDirs.push(dir)
  return join(dir, 'botto.sqlite')
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('Partite salvate & stale selfie sanitization', () => {
  it('gestisce più tornei salvati: rinomina, ripresa, eliminazione singola e svuota tutto', () => {
    const db = new BottoDatabase(makeTempDb())
    const purged: string[] = []
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      callbacks: {
        onBroadcast: () => {},
        onPurgeSessionMedia: (sid) => purged.push(sid),
      },
    })

    // 1. Prima serata con 2 giocatori
    const s1 = engine.handleSessionRequest({
      commandId: 'c1',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher', 'price'],
      questionCount: 2,
    })
    expect(s1.ok).toBe(true)
    const id1 = s1.ok ? s1.sessionId : ''
    engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    engine.joinPlayer({ name: 'Giulia', avatarId: 'wink' })

    // 2. Seconda serata con 1 giocatore (la prima resta salvata in DB)
    const s2 = engine.handleSessionRequest({
      commandId: 'c2',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['takes'],
      questionCount: 2,
    })
    expect(s2.ok).toBe(true)
    const id2 = s2.ok ? s2.sessionId : ''
    engine.joinPlayer({ name: 'Marco', avatarId: 'joy' })

    expect(engine.getSavedSessionsSummary().map((s) => s.sessionId)).toEqual(
      expect.arrayContaining([id1, id2]),
    )

    // 3. Rinomina la prima serata
    const ren = engine.handleSessionRequest({
      commandId: 'c3',
      action: 'renameSession',
      sessionId: id1,
      label: 'Torneo Capodanno',
    })
    expect(ren.ok).toBe(true)
    expect(engine.getSavedSessionsSummary().find((s) => s.sessionId === id1)?.label).toBe(
      'Torneo Capodanno',
    )

    // 4. Elimina solo la seconda serata
    const del = engine.handleSessionRequest({
      commandId: 'c4',
      action: 'deleteSession',
      sessionId: id2,
    })
    expect(del.ok).toBe(true)
    expect(purged).toContain(id2)
    expect(engine.getSavedSessionsSummary().map((s) => s.sessionId)).toEqual([id1])

    // 5. Svuota tutto
    const clr = engine.handleSessionRequest({
      commandId: 'c5',
      action: 'clearSavedSessions',
    })
    expect(clr.ok).toBe(true)
    expect(purged).toContain(id1)
    expect(engine.getSavedSessionsSummary()).toEqual([])
    expect(engine.getActiveSessionId()).toBeNull()

    engine.dispose()
    db.close()
  })

  it('al riavvio non blocca la TV su una lobby non avviata ma la conserva in Partite salvate', () => {
    const dbPath = makeTempDb()
    const db1 = new BottoDatabase(dbPath)
    const eng1 = new GameEngine({
      db: db1,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
    })
    const s = eng1.handleSessionRequest({
      commandId: 's-lobby',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher'],
      questionCount: 2,
    })
    const sid = s.ok ? s.sessionId : ''
    eng1.joinPlayer({ name: 'Sbers', avatarId: 'smile' })
    eng1.dispose()
    db1.close()

    const db2 = new BottoDatabase(dbPath)
    const eng2 = new GameEngine({
      db: db2,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
    })
    // Apre pulito sulla Home (activeSession null) ma la sala è salvata e riprendibile
    expect(eng2.getActiveSessionId()).toBeNull()
    expect(eng2.getSavedSessionsSummary().map((x) => x.sessionId)).toEqual([sid])

    const resumed = eng2.handleSessionRequest({
      commandId: 'res-lobby',
      action: 'resumeSession',
      sessionId: sid,
    })
    expect(resumed.ok).toBe(true)
    expect(eng2.getActiveSessionId()).toBe(sid)
    expect(eng2.getTvSnapshot()?.players.map((p) => p.name)).toEqual(['Sbers'])

    eng2.dispose()
    db2.close()
  })

  it('pulisce automaticamente selfieUrl mancanti su disco al join', () => {
    const db = new BottoDatabase(makeTempDb())
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      validateSelfieUrl: (url) => url.endsWith('ok.jpg'),
    })
    engine.handleSessionRequest({
      commandId: 's-sf',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['higher'],
    })

    const bad = engine.joinPlayer({
      name: 'Sbers',
      avatarId: 'smile',
      selfieUrl: '/media/selfie/old-session/missing.jpg',
    })
    expect(bad.ok).toBe(true)
    if (bad.ok) expect(bad.selfieUrl).toBeNull()

    const good = engine.joinPlayer({
      name: 'Luca',
      avatarId: 'wink',
      selfieUrl: '/media/selfie/cur/ok.jpg',
    })
    expect(good.ok).toBe(true)
    if (good.ok) expect(good.selfieUrl).toBe('/media/selfie/cur/ok.jpg')

    engine.dispose()
    db.close()
  })
})
