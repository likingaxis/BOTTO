import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createBottoServer, type BottoServerHandle } from '../server/app.js'
import {
  getBasePriceAccounting,
  loadCustomContentReport,
  loadRealHerdPack,
  loadRealHigherPack,
  loadRealPricePack,
  loadRealTakesPack,
} from '../server/content-loader.js'

const tempDirs: string[] = []
const servers: BottoServerHandle[] = []
const originalEnvDir = process.env.BOTTO_CUSTOM_CONTENT_DIR

/**
 * Crea un PNG valido sintetico (header PNG + IHDR con larghezza/altezza reali).
 */
function makeSyntheticPng(width = 640, height = 480): Buffer {
  const buf = Buffer.alloc(33)
  // PNG signature
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0)
  // IHDR chunk length (13) + type 'IHDR'
  buf.writeUInt32BE(13, 8)
  buf.write('IHDR', 12, 'ascii')
  buf.writeUInt32BE(width, 16)
  buf.writeUInt32BE(height, 20)
  buf[24] = 8 // bit depth
  buf[25] = 2 // color type RGB
  return buf
}

function makeTempCustomDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'botto-custom-'))
  tempDirs.push(dir)
  mkdirSync(join(dir, 'media'), { recursive: true })
  return dir
}

afterEach(async () => {
  if (originalEnvDir === undefined) {
    delete process.env.BOTTO_CUSTOM_CONTENT_DIR
  } else {
    process.env.BOTTO_CUSTOM_CONTENT_DIR = originalEnvDir
  }
  while (servers.length > 0) await servers.pop()?.close()
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('T06.6-D · Contenuti personali esterni senza ricompilare + Controlla contenuti', () => {
  it('adds +1 text take, +1 herd gregge/gemello, +1 higher, and +1 price with synthetic PNG, survives broken rows, keeps stable IDs on reorder, and returns cleanly to base on removal', async () => {
    const customDir = makeTempCustomDir()
    const basePrice = loadRealPricePack({ customContentDir: null })
    const baseHigher = loadRealHigherPack({ customContentDir: null })
    const baseHerd = loadRealHerdPack({ customContentDir: null })
    const baseTakes = loadRealTakesPack({ customContentDir: null })

    // 0. Verifica contabilizzazione esplicita 54 = 1 tutorial + 3 finale + 50 ordinary
    const accounting = getBasePriceAccounting()
    expect(accounting).toMatchObject({
      sourceTotal: 54,
      tutorial: 1,
      finale: 3,
      ordinary: 50,
      playableTotal: 53,
    })

    // 1. Cartella esempi/ non deve MAI mescolarsi alle domande giocabili
    mkdirSync(join(customDir, 'esempi'), { recursive: true })
    writeFileSync(
      join(customDir, 'esempi', 'takes.txt'),
      'Questa frase dentro esempi non deve mai comparire in partita.\n',
      'utf8',
    )
    expect(loadRealTakesPack({ customContentDir: customDir }).length).toBe(baseTakes.length)

    // 2. Aggiungi 1 testo valido in takes.txt + 1 foto PNG sintetica in media/ + 1 annuncio in price.csv
    writeFileSync(
      join(customDir, 'takes.txt'),
      '# Commento ignorato\nLa moka da 3 tazze e\' sempre meglio della macchinetta a cialde.\n',
      'utf8',
    )
    writeFileSync(
      join(customDir, 'herd-gregge.txt'),
      'Un oggetto che trovi sempre sul comodino\n',
      'utf8',
    )
    writeFileSync(
      join(customDir, 'herd-gemello.txt'),
      'Una serie TV anni 2000 | breaking bad=breakingbad; prison break=prisonbreak\n',
      'utf8',
    )
    writeFileSync(join(customDir, 'media', 'moka-test.png'), makeSyntheticPng(800, 600))
    writeFileSync(
      join(customDir, 'price.csv'),
      [
        'titolo,prezzo_euro,fonte,foto',
        '"Moka Bialetti 3 tazze edizione test",24.50,"Annuncio personale verificato",moka-test.png',
      ].join('\n'),
      'utf8',
    )
    writeFileSync(
      join(customDir, 'higher.csv'),
      [
        'voce_a;valore_a;voce_b;valore_b;metrica;periodo;fonte;foto_a;foto_b',
        'Torre Eiffel;330;Colosseo;48;Altezza in metri;Dato storico;Enciclopedia;;',
      ].join('\n'),
      'utf8',
    )

    // Verifica aumento esatto di +1 per ciascun pacchetto (herd +2: 1 gregge + 1 gemello)
    const takesAfter = loadRealTakesPack({ customContentDir: customDir })
    const priceAfter = loadRealPricePack({ customContentDir: customDir })
    const higherAfter = loadRealHigherPack({ customContentDir: customDir })
    const herdAfter = loadRealHerdPack({ customContentDir: customDir })

    expect(takesAfter.length).toBe(baseTakes.length + 1)
    expect(priceAfter.length).toBe(basePrice.length + 1)
    expect(higherAfter.length).toBe(baseHigher.length + 1)
    expect(herdAfter.length).toBe(baseHerd.length + 2)

    const customPriceItem = priceAfter.find((q) => q.id.startsWith('custom-price-'))!
    expect(customPriceItem).toBeDefined()
    expect(customPriceItem.priceCents).toBe(2450)
    expect(customPriceItem.aspectRatio).toBe('landscape')
    expect(customPriceItem.assetId).not.toContain('2450')
    expect(customPriceItem.assetId).not.toContain('24.50')

    const customGemello = herdAfter.find((q) => q.id.startsWith('custom-herd-gemello-'))!
    expect(customGemello.synonyms).toEqual({
      'breaking bad': 'breakingbad',
      'prison break': 'prisonbreak',
    })

    // 3. Verifica serving HTTP reale del media custom via BOTTO_CUSTOM_CONTENT_DIR senza ricompilare
    process.env.BOTTO_CUSTOM_CONTENT_DIR = customDir
    const ws = mkdtempSync(join(tmpdir(), 'botto-custom-srv-'))
    tempDirs.push(ws)
    const server = await createBottoServer({
      port: 0,
      dbPath: join(ws, 'botto.sqlite'),
      backupDir: join(ws, 'backups'),
      settingsPath: join(ws, 'settings.json'),
      selfieDir: join(ws, 'selfies'),
      useRealContent: true,
    })
    servers.push(server)

    const mediaRes = await fetch(`${server.localUrl}/media/price/${customPriceItem.assetId}`)
    expect(mediaRes.status).toBe(200)
    expect(mediaRes.headers.get('content-type')).toMatch(/image\/png/)

    // 4. Aggiungi righe rotte (prezzo invalido, foto mancante, path traversal .., duplicato, pareggio)
    //    -> scarta SOLO le righe rotte e conserva intatto il pacchetto valido!
    writeFileSync(
      join(customDir, 'price.csv'),
      [
        'titolo,prezzo_euro,fonte,foto',
        '"Moka Bialetti 3 tazze edizione test",24.50,"Annuncio personale verificato",moka-test.png',
        '"Annuncio con foto mancante",19.00,"Fonte test",inesistente.png',
        '"Annuncio con prezzo rotto",abc,"Fonte test",moka-test.png',
        '"Annuncio con path traversal",15.00,"Fonte test",../secrets.png',
        '"Moka Bialetti 3 tazze edizione test",24.50,"Duplicato",moka-test.png',
      ].join('\n'),
      'utf8',
    )
    writeFileSync(
      join(customDir, 'takes.txt'),
      [
        'La moka da 3 tazze e\' sempre meglio della macchinetta a cialde.',
        'corta',
        'La moka da 3 tazze e\' sempre meglio della macchinetta a cialde.',
      ].join('\n'),
      'utf8',
    )
    writeFileSync(
      join(customDir, 'higher.csv'),
      [
        'voce_a,valore_a,voce_b,valore_b,metrica,periodo,fonte,foto_a,foto_b',
        'Torre Eiffel,330,Colosseo,48,Altezza in metri,Dato storico,Enciclopedia,,',
        'Pareggio A,100,Pareggio B,100,Metrica test,2026,Fonte test,,',
      ].join('\n'),
      'utf8',
    )

    const brokenReport = loadCustomContentReport({ customContentDir: customDir })
    expect(brokenReport.price.length).toBe(1)
    expect(brokenReport.takes.length).toBe(1)
    expect(brokenReport.higher.length).toBe(1)
    expect(brokenReport.counts.errors).toBe(7)
    // Verifica assenza totale di spoiler (nessun prezzo nei messaggi di errore!)
    const allMessages = brokenReport.issues.map((i) => `${i.file}:${i.line}:${i.message}`).join('\n')
    expect(allMessages).toContain('price.csv:3:')
    expect(allMessages).toContain('price.csv:4:')
    expect(allMessages).toContain('price.csv:5:')
    expect(allMessages).toContain('price.csv:6:')
    expect(allMessages).toContain('takes.txt:2:')
    expect(allMessages).toContain('higher.csv:3:')
    expect(allMessages).not.toContain('19.00')
    expect(allMessages).not.toContain('24.50')
    expect(allMessages).not.toContain('15.00')

    // Il pacchetto totale conserva base + 1 valido!
    expect(loadRealPricePack({ customContentDir: customDir }).length).toBe(basePrice.length + 1)
    expect(loadRealTakesPack({ customContentDir: customDir }).length).toBe(baseTakes.length + 1)

    // 5. ID deterministici stabili al riordino delle righe
    writeFileSync(
      join(customDir, 'takes.txt'),
      [
        'Prima affermazione personale stabile per test ordine.',
        'Seconda affermazione personale stabile per test ordine.',
      ].join('\n'),
      'utf8',
    )
    const idsOrderA = loadCustomContentReport({ customContentDir: customDir }).takes.map((t) => t.id)
    writeFileSync(
      join(customDir, 'takes.txt'),
      [
        'Seconda affermazione personale stabile per test ordine.',
        'Prima affermazione personale stabile per test ordine.',
      ].join('\n'),
      'utf8',
    )
    const idsOrderB = loadCustomContentReport({ customContentDir: customDir }).takes.map((t) => t.id)
    expect(idsOrderB).toEqual([idsOrderA[1], idsOrderA[0]])

    // 6. Rimuovi i file personali -> ritorno esatto al catalogo base senza ricompilare!
    unlinkSync(join(customDir, 'takes.txt'))
    unlinkSync(join(customDir, 'herd-gregge.txt'))
    unlinkSync(join(customDir, 'herd-gemello.txt'))
    unlinkSync(join(customDir, 'price.csv'))
    unlinkSync(join(customDir, 'higher.csv'))

    expect(loadRealTakesPack({ customContentDir: customDir }).length).toBe(baseTakes.length)
    expect(loadRealPricePack({ customContentDir: customDir }).length).toBe(basePrice.length)
    expect(loadRealHigherPack({ customContentDir: customDir }).length).toBe(baseHigher.length)
    expect(loadRealHerdPack({ customContentDir: customDir }).length).toBe(baseHerd.length)
  })

  it('validates future-ready formats (year.csv, roll.txt, sketch/*.txt) and runs the check:custom CLI accurately without spoilers', () => {
    const customDir = makeTempCustomDir()
    mkdirSync(join(customDir, 'sketch'), { recursive: true })
    writeFileSync(
      join(customDir, 'year.csv'),
      'evento,anno,categoria,fonte,foto\n"Lancio del primo iPhone",2007,"Tech","Apple",\n',
      'utf8',
    )
    writeFileSync(join(customDir, 'roll.txt'), 'La cena che non rifaresti mai\n', 'utf8')
    writeFileSync(join(customDir, 'sketch', 'spiaggia.txt'), 'ombrellone\nsecchiello\n', 'utf8')

    const report = loadCustomContentReport({ customContentDir: customDir })
    expect(report.counts.errors).toBe(0)
    expect(report.counts.year).toBe(1)
    expect(report.counts.roll).toBe(1)
    expect(report.counts.sketch).toBe(2)

    // Esecuzione CLI reale: caso pulito -> exit 0
    const scriptPath = resolve(process.cwd(), 'tools/check-custom-content.mjs')
    const okOut = execFileSync(process.execPath, [scriptPath, '--dir', customDir], { encoding: 'utf8' })
    expect(okOut).toContain('CONTROLLO CONTENUTI PERSONALI SUPERATO (0 errori)')
    expect(okOut).toContain('1 year')
    expect(okOut).toContain('1 roll')
    expect(okOut).toContain('2 sketch')
    expect(okOut).not.toContain('2007')

    // Caso con riga difettosa -> exit 1 con file + riga + errore preciso, ZERO spoiler
    writeFileSync(
      join(customDir, 'price.csv'),
      'titolo,prezzo_euro,fonte,foto\n"Oggetto rotto",99.99,"Fonte test",manca.jpg\n',
      'utf8',
    )
    let cliFailed = false
    let stderr = ''
    try {
      execFileSync(process.execPath, [scriptPath, '--dir', customDir], { encoding: 'utf8', stdio: 'pipe' })
    } catch (err: unknown) {
      cliFailed = true
      stderr = String((err as { stderr?: string }).stderr ?? '')
    }
    expect(cliFailed).toBe(true)
    expect(stderr).toContain('price.csv:2:')
    expect(stderr).not.toContain('99.99')
  })

  it('applies custom content updates to the next game while preserving existing saved SQLite sessions', async () => {
    const customDir = makeTempCustomDir()
    process.env.BOTTO_CUSTOM_CONTENT_DIR = customDir

    const ws = mkdtempSync(join(tmpdir(), 'botto-custom-sqlite-'))
    tempDirs.push(ws)
    const server = await createBottoServer({
      port: 0,
      dbPath: join(ws, 'botto.sqlite'),
      backupDir: join(ws, 'backups'),
      settingsPath: join(ws, 'settings.json'),
      selfieDir: join(ws, 'selfies'),
      useRealContent: true,
    })
    servers.push(server)

    const s1 = server.engine.handleSessionRequest({
      commandId: 'start-s1',
      action: 'start',
      mode: { kind: 'single', game: 'takes' },
      questionCount: 2,
    })
    expect(s1.ok).toBe(true)
    const diagBefore = server.engine.getContentDiagnostics()

    // Aggiungi 1 affermazione a caldo mentre la sessione 1 è salvata in SQLite
    writeFileSync(
      join(customDir, 'takes.txt'),
      'Aggiunta a caldo che vale dalla prossima partita senza toccare la sessione in corso.\n',
      'utf8',
    )

    // La sessione salvata resta intatta
    expect(server.engine.getActiveSessionId()).toBe(s1.ok ? s1.sessionId : null)
    // La prossima chiamata al catalogo/nuova partita vede subito +1!
    const diagAfter = server.engine.getContentDiagnostics()
    expect(diagAfter.takesQuestions).toBe(diagBefore.takesQuestions + 1)
  })
})
