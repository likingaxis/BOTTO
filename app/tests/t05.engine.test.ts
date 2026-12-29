import { describe, expect, it } from 'vitest'
import { BottoDatabase } from '../server/db.js'
import { GameEngine } from '../server/engine.js'
import { createRealContentProviders } from '../server/content-loader.js'

function makePricePack(count: number) {
  return createRealContentProviders().price!().slice(0, count)
}

function makeTakesPack(count: number) {
  return createRealContentProviders().takes!().slice(0, count)
}

describe('T05 · D1 (extend15 + riserve), O1 (nomi duplicati), O2 (blockInfo)', () => {
  it('D1: allows at most one extend15 per break even across two Regia commands, pause/resume, and reload, then allows one in the next break', () => {
    const db = new BottoDatabase(':memory:')
    const real = createRealContentProviders()
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: real,
      timings: { drawMs: 2000, introMs: 2000, revealMs: 2000, standingsMs: 2000, breakMs: 60_000 },
    })

    const start = engine.handleSessionRequest({
      commandId: 'd1-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['takes', 'herd'],
      partyLength: 'hour',
      intermezzo: 'off',
      enableFinale: false,
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''

    const players = Array.from({ length: 4 }, (_, i) => {
      const r = engine.joinPlayer({ name: `RegiaTest${i + 1}`, avatarId: 'smile' })
      if (!r.ok) throw new Error('join failed')
      return r.playerId
    })

    let seq = 0
    const ctrl = (action: 'startRound' | 'skip' | 'pause' | 'resume' | 'extend15', customId?: string) =>
      engine.handleAdminControl({
        kind: 'admin',
        sessionId: sid,
        commandId: customId ?? `c-${++seq}`,
        expectedRevision: 1,
        action,
      })

    expect(ctrl('startRound').ok).toBe(true)

    // Avanza fino alla prima pausa (fine blocco 1)
    for (let guard = 0; guard < 30; guard += 1) {
      if (engine.getTvSnapshot()!.phase === 'break') break
      ctrl('skip')
    }
    expect(engine.getTvSnapshot()!.phase).toBe('break')
    expect(engine.getAdminSnapshot()!.blockInfo).toMatchObject({
      currentBlock: 1,
      totalBlocks: 3,
      canExtend15: true,
    })
    expect(engine.getAdminSnapshot()!.actions).toContain('extend15')

    // O2: blockInfo allineato tra TV, Player e Admin
    expect(engine.getTvSnapshot()!.blockInfo).toEqual({ currentBlock: 1, totalBlocks: 3 })
    expect(engine.getPlayerSnapshot(players[0]!)!.blockInfo).toEqual({ currentBlock: 1, totalBlocks: 3 })

    // Prima estensione dalla Regia A
    const r1 = ctrl('extend15', 'regia-A-ext-1')
    expect(r1.ok).toBe(true)
    expect(engine.getAdminSnapshot()!.blockInfo).toMatchObject({
      currentBlock: 1,
      totalBlocks: 4,
      canExtend15: false,
    })
    expect(engine.getAdminSnapshot()!.actions).not.toContain('extend15')
    expect(engine.getTvSnapshot()!.blockInfo).toEqual({ currentBlock: 1, totalBlocks: 4 })
    expect(engine.getPlayerSnapshot(players[0]!)!.blockInfo).toEqual({ currentBlock: 1, totalBlocks: 4 })

    // Seconda estensione nella stessa pausa da una seconda Regia con commandId distinto -> RESPINTA
    const r2 = ctrl('extend15', 'regia-B-ext-2')
    expect(r2.ok).toBe(false)
    if (!r2.ok) expect(r2.code).toBe('stale')
    expect(engine.getAdminSnapshot()!.blockInfo?.totalBlocks).toBe(4)

    // Pausa e ripresa nella stessa pausa non riabilitano extend15
    expect(ctrl('pause').ok).toBe(true)
    expect(ctrl('resume').ok).toBe(true)
    expect(engine.getAdminSnapshot()!.blockInfo?.canExtend15).toBe(false)
    expect(ctrl('extend15', 'regia-A-after-pause').ok).toBe(false)

    // Ripresa da DB (simula riavvio del server durante la pausa) non riabilita extend15
    const resumed = engine.handleSessionRequest({
      action: 'resumeSession',
      sessionId: sid,
      commandId: 'd1-resume-db',
    })
    expect(resumed.ok).toBe(true)
    expect(ctrl('resume').ok).toBe(true)
    expect(engine.getAdminSnapshot()!.blockInfo?.canExtend15).toBe(false)
    expect(ctrl('extend15', 'regia-A-after-reload').ok).toBe(false)

    // Riprende nel blocco 2 e raggiunge la pausa successiva (fine blocco 2)
    ctrl('skip') // esce dal break 1 -> blocco 2
    expect(engine.getAdminSnapshot()!.blockInfo?.currentBlock).toBe(2)
    expect(engine.getTvSnapshot()!.blockInfo).toEqual({ currentBlock: 2, totalBlocks: 4 })

    for (let guard = 0; guard < 30; guard += 1) {
      if (engine.getTvSnapshot()!.phase === 'break') break
      ctrl('skip')
    }
    expect(engine.getTvSnapshot()!.phase).toBe('break')
    expect(engine.getAdminSnapshot()!.blockInfo).toMatchObject({
      currentBlock: 2,
      totalBlocks: 4,
      canExtend15: true,
    })

    // Nella seconda pausa può estendere una volta, poi di nuovo bloccato
    expect(ctrl('extend15', 'regia-break2-1').ok).toBe(true)
    expect(engine.getAdminSnapshot()!.blockInfo?.totalBlocks).toBe(5)
    expect(engine.getAdminSnapshot()!.blockInfo?.canExtend15).toBe(false)
    expect(ctrl('extend15', 'regia-break2-2').ok).toBe(false)

    engine.dispose()
    db.close()
  })

  it('D1: computes reserves net of already-queued blocks and strictly protects 3 unseen Finale items', () => {
    const db = new BottoDatabase(':memory:')
    // 6 annunci Prezzo: in 3 blocchi (1 domanda/blocco) ne sono prenotati 3 + 3 riservati al Finale = 0 liberi!
    // 3 opinioni Hot Take: 3 blocchi prenotano tutti e 3 = 0 liberi!
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: {
        price: () => makePricePack(6),
        takes: () => makeTakesPack(3),
      },
      timings: { drawMs: 1000, introMs: 1000, revealMs: 1000, standingsMs: 1000, breakMs: 60_000 },
    })

    const start = engine.handleSessionRequest({
      commandId: 'res-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['price', 'takes'],
      partyLength: 'hour',
      intermezzo: 'off',
      enableFinale: true,
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''
    for (let i = 0; i < 4; i += 1) {
      engine.joinPlayer({ name: `Res${i + 1}`, avatarId: 'smile' })
    }

    let seq = 0
    const ctrl = (action: 'startRound' | 'skip' | 'extend15') =>
      engine.handleAdminControl({
        kind: 'admin',
        sessionId: sid,
        commandId: `rc-${++seq}`,
        expectedRevision: 1,
        action,
      })

    const regularPriceItems = new Set<string>()
    const finalePriceItems = new Set<string>()
    let inFinale = false
    const recordPrice = () => {
      const snap = engine.getTvSnapshot()!
      if (snap.phase === 'finale') inFinale = true
      if (snap.phase === 'open' && snap.game === 'price') {
        const assetUrl = (snap.board as { assetUrl?: string } | null)?.assetUrl
        if (assetUrl) {
          if (inFinale) finalePriceItems.add(assetUrl)
          else regularPriceItems.add(assetUrl)
        }
      }
    }

    ctrl('startRound')
    for (let guard = 0; guard < 30; guard += 1) {
      recordPrice()
      if (engine.getTvSnapshot()!.phase === 'break') break
      ctrl('skip')
    }
    expect(engine.getTvSnapshot()!.phase).toBe('break')
    // Nessuna riserva libera al netto dei blocchi già in coda e dei 3 oggetti del Finale
    expect(engine.getAdminSnapshot()!.blockInfo?.canExtend15).toBe(false)
    expect(engine.getAdminSnapshot()!.actions).not.toContain('extend15')
    const rejected = ctrl('extend15')
    expect(rejected.ok).toBe(false)
    if (!rejected.ok) expect(rejected.code).toBe('invalid')

    // Avanza fino al Gran Finale e verifica che i 3 annunci del Finale siano tutti inediti
    for (let guard = 0; guard < 120; guard += 1) {
      const snap = engine.getTvSnapshot()!
      if (snap.phase === 'end') break
      recordPrice()
      ctrl('skip')
    }
    expect(regularPriceItems.size).toBe(3)
    expect(finalePriceItems.size).toBe(3)
    for (const url of finalePriceItems) {
      expect(regularPriceItems.has(url)).toBe(false)
    }

    engine.dispose()
    db.close()
  })

  it('D1: partial reserve extends only games with unscheduled questions and skips Finale-protected price', () => {
    const db = new BottoDatabase(':memory:')
    // price ha esattamente 6 annunci (3 per i 3 blocchi + 3 Finale -> 0 liberi)
    // takes ha 10 opinioni (3 per i 3 blocchi -> 7 liberi -> estendibile!)
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: {
        price: () => makePricePack(6),
        takes: () => makeTakesPack(10),
      },
      timings: { drawMs: 1000, introMs: 1000, revealMs: 1000, standingsMs: 1000, breakMs: 60_000 },
    })

    const start = engine.handleSessionRequest({
      commandId: 'mix-start',
      action: 'start',
      mode: { kind: 'party' },
      partyGames: ['price', 'takes'],
      partyLength: 'hour',
      intermezzo: 'off',
      enableFinale: true,
      questionCount: 1,
    })
    const sid = start.ok ? start.sessionId : ''
    for (let i = 0; i < 4; i += 1) engine.joinPlayer({ name: `Mix${i + 1}`, avatarId: 'smile' })

    let seq = 0
    const ctrl = (action: 'startRound' | 'skip' | 'extend15') =>
      engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: `mc-${++seq}`, expectedRevision: 1, action })

    const regularPriceItems = new Set<string>()
    const finalePriceItems = new Set<string>()
    let inFinale = false
    const recordPrice = () => {
      const snap = engine.getTvSnapshot()!
      if (snap.phase === 'finale') inFinale = true
      if (snap.phase === 'open' && snap.game === 'price') {
        const assetUrl = (snap.board as { assetUrl?: string } | null)?.assetUrl
        if (assetUrl) {
          if (inFinale) finalePriceItems.add(assetUrl)
          else regularPriceItems.add(assetUrl)
        }
      }
    }

    ctrl('startRound')
    for (let guard = 0; guard < 30; guard += 1) {
      recordPrice()
      if (engine.getTvSnapshot()!.phase === 'break') break
      ctrl('skip')
    }
    expect(engine.getAdminSnapshot()!.blockInfo?.lowReserveGames).toContain('price')
    expect(engine.getAdminSnapshot()!.blockInfo?.lowReserveGames).not.toContain('takes')
    expect(ctrl('extend15').ok).toBe(true)

    // Verifica che il Finale riceva comunque 3 annunci inediti mai usati nelle manche
    for (let guard = 0; guard < 160; guard += 1) {
      const snap = engine.getTvSnapshot()!
      if (snap.phase === 'end') break
      recordPrice()
      ctrl('skip')
    }
    expect(regularPriceItems.size).toBe(3)
    expect(finalePriceItems.size).toBe(3)
    for (const url of finalePriceItems) {
      expect(regularPriceItems.has(url)).toBe(false)
    }

    engine.dispose()
    db.close()
  })

  it('O1: disambiguates duplicate names as Marta 1, Marta 2, Marta 3 while preserving single joins and resumeToken reconnects', () => {
    const db = new BottoDatabase(':memory:')
    const engine = new GameEngine({
      db,
      lanUrl: 'http://127.0.0.1:3000',
      qrSvg: '<svg/>',
      contentProviders: { price: () => makePricePack(6) },
    })

    const start = engine.handleSessionRequest({
      commandId: 'o1-start',
      action: 'start',
      mode: { kind: 'single', game: 'price' },
      questionCount: 1,
    })
    expect(start.ok).toBe(true)

    // 1° ingresso: nome unico resta "Marta"
    const p1 = engine.joinPlayer({ name: 'Marta', avatarId: 'smile' })
    expect(p1.ok).toBe(true)
    if (!p1.ok) throw new Error('p1 failed')
    expect(p1.name).toBe('Marta')

    // 2° ingresso duplicato: il primo diventa "Marta 1", il secondo "Marta 2"
    const p2 = engine.joinPlayer({ name: 'Marta', avatarId: 'wink' })
    expect(p2.ok).toBe(true)
    if (!p2.ok) throw new Error('p2 failed')
    expect(p2.name).toBe('Marta 2')
    expect(engine.getPlayerSnapshot(p1.playerId)!.playerName).toBe('Marta 1')
    expect(engine.getTvSnapshot()!.players.map((p) => p.name)).toEqual(['Marta 1', 'Marta 2'])

    // 3° ingresso duplicato (case-insensitive): diventa "marta 3" senza toccare Marta 1 e Marta 2
    const p3 = engine.joinPlayer({ name: 'marta', avatarId: 'joy' })
    expect(p3.ok).toBe(true)
    if (!p3.ok) throw new Error('p3 failed')
    expect(p3.name).toBe('marta 3')

    // Riconnessione con resumeToken mantiene esattamente "Marta 1"
    const p1Re = engine.joinPlayer({ name: 'Marta', avatarId: 'smile', resumeToken: p1.resumeToken })
    expect(p1Re.ok).toBe(true)
    if (!p1Re.ok) throw new Error('p1Re failed')
    expect(p1Re.playerId).toBe(p1.playerId)
    expect(p1Re.name).toBe('Marta 1')

    // Nome lungo al limite dei 28 caratteri duplicato resta <= 28 caratteri
    const longName = 'Alessandro Della Montagna XY' // 28 chars
    const l1 = engine.joinPlayer({ name: longName, avatarId: 'cool' })
    const l2 = engine.joinPlayer({ name: longName, avatarId: 'wow' })
    expect(l1.ok && l2.ok).toBe(true)
    if (!l1.ok || !l2.ok) throw new Error('long failed')
    const l1Now = engine.getPlayerSnapshot(l1.playerId)!.playerName
    expect(l1Now.endsWith(' 1')).toBe(true)
    expect(l2.name.endsWith(' 2')).toBe(true)
    expect(l1Now.length).toBeLessThanOrEqual(28)
    expect(l2.name.length).toBeLessThanOrEqual(28)

    // renamePlayer accetta fino a 28 caratteri (coerente con join)
    const renamed = engine.renamePlayer(p1.playerId, 'Alessandro Della Montagna 28', 'ren-28')
    expect(renamed.ok).toBe(true)
    if (renamed.ok) expect(renamed.name).toBe('Alessandro Della Montagna 28')

    engine.dispose()
    db.close()
  })
})
