import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import {
  createRealContentProviders,
  loadCustomContentReport,
  loadRealAgePack,
  loadRealFramesPack,
  loadRealRollPack,
  loadRealSketchPack,
  loadRealYearPack,
} from '../server/content-loader.js'

const tempDirs: string[] = []
const servers: BottoServerHandle[] = []
const originalEnvDir = process.env.BOTTO_CUSTOM_CONTENT_DIR

function makeSyntheticPng(width = 400, height = 300): Buffer {
  const buf = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0)
  buf.writeUInt32BE(13, 8)
  buf.write('IHDR', 12, 'ascii')
  buf.writeUInt32BE(width, 16)
  buf.writeUInt32BE(height, 20)
  buf[24] = 8
  buf[25] = 2
  return buf
}

afterEach(async () => {
  if (originalEnvDir === undefined) delete process.env.BOTTO_CUSTOM_CONTENT_DIR
  else process.env.BOTTO_CUSTOM_CONTENT_DIR = originalEnvDir
  while (servers.length > 0) await servers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('T10-A1 · Importazione reale senza rebuild per age, frames, year, roll, sketch', () => {
  it('adds +1 playable entry to age, frames, year, roll, sketch, serves HTTP 200 media, plays real rounds, rejects broken rows selectively, and restores exact base counts on removal', async () => {
    const customDir = mkdtempSync(join(tmpdir(), 'botto-t10a-a1-'))
    tempDirs.push(customDir)
    mkdirSync(join(customDir, 'media'), { recursive: true })
    mkdirSync(join(customDir, 'sketch'), { recursive: true })

    const baseCounts = {
      age: loadRealAgePack({ customContentDir: null }).length,
      frames: loadRealFramesPack({ customContentDir: null }).length,
      year: loadRealYearPack({ customContentDir: null }).length,
      roll: loadRealRollPack({ customContentDir: null }).length,
      sketch: loadRealSketchPack({ customContentDir: null }).length,
    }

    // 1. Aggiungi 4 PNG sintetici distinti (1 per age, 3 ordinati per frames)
    writeFileSync(join(customDir, 'media', 'ritratto-prova.png'), makeSyntheticPng(400, 500))
    writeFileSync(join(customDir, 'media', 'fr-prova-1.png'), makeSyntheticPng(640, 360))
    writeFileSync(join(customDir, 'media', 'fr-prova-2.png'), makeSyntheticPng(640, 360))
    writeFileSync(join(customDir, 'media', 'fr-prova-3.png'), makeSyntheticPng(640, 360))

    writeFileSync(
      join(customDir, 'age.csv'),
      [
        'nome,data_nascita,data_foto,indizio,fonte,foto',
        'Profilo Prova A1,1996-02-29,2023-03-01,Indizio test bisestile,Archivio test,ritratto-prova.png',
      ].join('\n'),
      'utf8',
    )
    writeFileSync(
      join(customDir, 'frames.csv'),
      [
        'titolo,categoria,varianti,foto_1,foto_2,foto_3,fonte',
        'Opera Prova A1,Cinema,Opera Test;Test Film,fr-prova-1.png,fr-prova-2.png,fr-prova-3.png,Archivio test',
      ].join('\n'),
      'utf8',
    )
    writeFileSync(
      join(customDir, 'year.csv'),
      'evento,anno,categoria,fonte,foto\nEvento Prova A1,2014,Test,Archivio test,\n',
      'utf8',
    )
    writeFileSync(join(customDir, 'roll.txt'), 'Tema Rullino Prova A1\n', 'utf8')
    writeFileSync(join(customDir, 'sketch', 'prova.txt'), 'lampione\n', 'utf8')

    // 2. Verifica incremento esatto +1 su tutti e 5 i provider
    const providers = createRealContentProviders({ customContentDir: customDir })
    const loadedAge = providers.age!()
    const loadedFrames = providers.frames!()
    expect(loadedAge.length).toBe(baseCounts.age + 1)
    expect(loadedFrames.length).toBe(baseCounts.frames + 1)
    expect(providers.year!().length).toBe(baseCounts.year + 1)
    expect(providers.roll!().length).toBe(baseCounts.roll + 1)
    expect(providers.sketch!().length).toBe(baseCounts.sketch + 1)

    const customAge = loadedAge.find((q) => q.id.startsWith('custom-age-'))!
    const customFrames = loadedFrames.find((q) => q.id.startsWith('custom-frames-'))!
    expect(customAge.ageAtPhoto).toBe(27) // nato 1996-02-29, scatto 2023-03-01 -> 27 anni esatti!
    expect(customFrames.aliases).toContain('Opera Test')
    expect(customFrames.assetIds).toHaveLength(3)

    // 3. Server reale con BOTTO_CUSTOM_CONTENT_DIR -> HTTP 200 sui media + partita giocata
    process.env.BOTTO_CUSTOM_CONTENT_DIR = customDir
    const ws = mkdtempSync(join(tmpdir(), 'botto-t10a-srv-'))
    tempDirs.push(ws)
    const server = await createBottoServer({
      port: 0,
      dbPath: join(ws, 'botto.sqlite'),
      backupDir: join(ws, 'backups'),
      settingsPath: join(ws, 'settings.json'),
      selfieDir: join(ws, 'selfies'),
      rollMediaDir: join(ws, 'roll-media'),
      useRealContent: true,
      contentProviders: {
        age: () => [customAge],
        frames: () => [customFrames],
      },
    })
    servers.push(server)

    const ageMediaRes = await fetch(`${server.localUrl}/media/age/${customAge.assetId}`)
    expect(ageMediaRes.status).toBe(200)
    expect(ageMediaRes.headers.get('content-type')).toMatch(/image\/png/)

    for (const aid of customFrames.assetIds) {
      const frRes = await fetch(`${server.localUrl}/media/frames/${aid}`)
      expect(frRes.status).toBe(200)
      expect(frRes.headers.get('content-type')).toMatch(/image\/png/)
    }

    // Gioca una mano reale di Fotogrammi con la voce personalizzata e verifica esito + punti
    const start = server.engine.handleSessionRequest({
      commandId: 'a1-frames-start',
      action: 'start',
      mode: { kind: 'single', game: 'frames' },
      questionCount: 1,
    })
    expect(start.ok).toBe(true)
    const sid = start.ok ? start.sessionId : ''
    const p1 = server.engine.joinPlayer({ name: 'Luca', avatarId: 'smile' })
    const p2 = server.engine.joinPlayer({ name: 'Sara', avatarId: 'wink' })
    if (!p1.ok || !p2.ok) throw new Error('join failed')

    server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: 'a1-go', expectedRevision: 1, action: 'startRound' })
    while (server.engine.getTvSnapshot()?.phase !== 'open') {
      server.engine.handleAdminControl({ kind: 'admin', sessionId: sid, commandId: `a1-s-${Math.random()}`, expectedRevision: 1, action: 'skip' })
    }
    const openSnap = server.engine.getTvSnapshot()!
    expect(openSnap.phase).toBe('open')
    server.engine.handleAnswer(p1.playerId, {
      kind: 'answer',
      game: 'frames',
      sessionId: sid,
      roundId: openSnap.roundId!,
      stepId: openSnap.stepId!,
      commandId: 'a1-p1',
      payload: { title: 'Opera Test', step: 'frame1' },
    })
    server.engine.handleAnswer(p2.playerId, {
      kind: 'answer',
      game: 'frames',
      sessionId: sid,
      roundId: openSnap.roundId!,
      stepId: openSnap.stepId!,
      commandId: 'a1-p2',
      payload: { title: 'Test Film', step: 'frame1' },
    })
    expect(server.engine.getTvSnapshot()?.phase).toBe('reveal')
    expect(server.engine.getPlayerSnapshot(p1.playerId)?.points).toBeGreaterThan(0)

    // 4. Righe difettose (foto mancante, data invalida, doppione) -> scartate selettivamente, valide intatte
    writeFileSync(
      join(customDir, 'age.csv'),
      [
        'nome,data_nascita,data_foto,indizio,fonte,foto',
        'Profilo Prova A1,1996-02-29,2023-03-01,Indizio test bisestile,Archivio test,ritratto-prova.png',
        'Foto Mancante,1990-01-01,2020-01-01,Indizio,Fonte,non-esiste.png',
        'Data Invalida,1990-02-29,2020-01-01,Indizio,Fonte,ritratto-prova.png',
        'Profilo Prova A1,1996-02-29,2023-03-01,Duplicato,Archivio test,ritratto-prova.png',
      ].join('\n'),
      'utf8',
    )
    writeFileSync(
      join(customDir, 'frames.csv'),
      [
        'titolo,categoria,varianti,foto_1,foto_2,foto_3,fonte',
        'Opera Prova A1,Cinema,Opera Test;Test Film,fr-prova-1.png,fr-prova-2.png,fr-prova-3.png,Archivio test',
        'Opera Monca,Cinema,,fr-prova-1.png,fr-prova-2.png,manca.png,Archivio test',
        'Opera Prova A1,Cinema,,fr-prova-1.png,fr-prova-2.png,fr-prova-3.png,Duplicato',
      ].join('\n'),
      'utf8',
    )

    const report = loadCustomContentReport({ customContentDir: customDir })
    expect(report.age).toHaveLength(1)
    expect(report.frames).toHaveLength(1)
    expect(report.counts.errors).toBe(5)

    // 5. Rimozione file personali -> ritorno esatto ai conteggi base senza ricompilare
    unlinkSync(join(customDir, 'age.csv'))
    unlinkSync(join(customDir, 'frames.csv'))
    unlinkSync(join(customDir, 'year.csv'))
    unlinkSync(join(customDir, 'roll.txt'))
    unlinkSync(join(customDir, 'sketch', 'prova.txt'))

    expect(loadRealAgePack({ customContentDir: customDir }).length).toBe(baseCounts.age)
    expect(loadRealFramesPack({ customContentDir: customDir }).length).toBe(baseCounts.frames)
    expect(loadRealYearPack({ customContentDir: customDir }).length).toBe(baseCounts.year)
    expect(loadRealRollPack({ customContentDir: customDir }).length).toBe(baseCounts.roll)
    expect(loadRealSketchPack({ customContentDir: customDir }).length).toBe(baseCounts.sketch)
  })
})
