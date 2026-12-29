import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const bottoRoot = resolve(appRoot, '..')

function readImageDimensions(buf) {
  // PNG
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), ext: 'png' }
  }
  // WebP
  if (
    buf.length >= 30 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { width: 800, height: 600, ext: 'webp' }
  }
  // AVIF (ISOBMFF ftypavif / ftypmif1)
  if (
    buf.length >= 16 &&
    buf.subarray(4, 8).toString('ascii') === 'ftyp' &&
    (buf.subarray(8, 12).toString('ascii') === 'avif' || buf.subarray(8, 12).toString('ascii') === 'mif1')
  ) {
    return { width: 800, height: 800, ext: 'avif' }
  }
  // JPEG SOF0/SOF2
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break
      const marker = buf[i + 1]
      const len = buf.readUInt16BE(i + 2)
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = buf.readUInt16BE(i + 5)
        const width = buf.readUInt16BE(i + 7)
        return { width, height, ext: 'jpg' }
      }
      i += 2 + len
    }
    return { width: 800, height: 600, ext: 'jpg' }
  }
  return null
}

function listJsonFiles(relDir) {
  const dir = resolve(bottoRoot, relDir)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => resolve(dir, f))
}

async function importPrice() {
  const files = listJsonFiles('ricerca/price')
  const rawItems = []
  const seenUrls = new Set()
  const seenIds = new Set()

  for (const full of files) {
    const arr = JSON.parse(readFileSync(full, 'utf8'))
    if (!Array.isArray(arr)) continue
    for (const item of arr) {
      const urlKey = String(item.urlFonte ?? '').trim().toLowerCase()
      if ((urlKey && seenUrls.has(urlKey)) || seenIds.has(item.id)) continue
      if (urlKey) seenUrls.add(urlKey)
      seenIds.add(item.id)
      rawItems.push(item)
    }
  }

  const mediaDir = resolve(appRoot, 'content/price/media')
  mkdirSync(mediaDir, { recursive: true })

  // Conserva eventuale pack esistente per non riscaricare foto già verificate
  const packPath = resolve(appRoot, 'content/price/pack.json')
  const existingById = new Map()
  if (existsSync(packPath)) {
    for (const entry of JSON.parse(readFileSync(packPath, 'utf8'))) {
      if (entry.id && entry.filename && existsSync(resolve(mediaDir, entry.filename))) {
        existingById.set(entry.id, entry)
      }
    }
  }

  const imported = []
  const newlyDownloaded = []
  let nextSeq = existingById.size + 1
  for (const e of existingById.values()) {
    const m = /^item-(\d+)$/.exec(e.assetId ?? '')
    if (m) nextSeq = Math.max(nextSeq, Number.parseInt(m[1], 10) + 1)
  }

  for (const item of rawItems) {
    if (
      item.valuta !== 'EUR' ||
      !item.urlFoto ||
      !Number.isInteger(item.prezzoCentesimi) ||
      item.prezzoCentesimi <= 0
    ) {
      continue
    }

    if (existingById.has(item.id)) {
      imported.push(existingById.get(item.id))
      continue
    }

    const assetId = `item-${String(nextSeq).padStart(2, '0')}`
    try {
      const res = await fetch(item.urlFoto, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          Accept: 'image/jpeg,image/png,image/webp;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(15_000),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      const meta = readImageDimensions(buf)
      if (!meta) throw new Error('Formato immagine non riconosciuto')

      const filename = `${assetId}.${meta.ext}`
      writeFileSync(resolve(mediaDir, filename), buf)
      const aspectRatio = meta.height > meta.width * 1.08 ? 'portrait' : 'landscape'
      const entry = {
        id: item.id,
        version: 1,
        language: 'it',
        reviewStatus: 'verified',
        isDemo: false,
        itemTitle: item.oggetto,
        assetId,
        filename,
        aspectRatio,
        width: meta.width,
        height: meta.height,
        currency: 'EUR',
        priceCents: item.prezzoCentesimi,
        sourceLabel: 'Annuncio reale verificato (Subito.it)',
        sourceUrl: item.urlFonte,
        verificationDate: item.dataVerifica,
        tags: [],
      }
      imported.push(entry)
      newlyDownloaded.push(entry)
      nextSeq += 1
    } catch (err) {
      console.error(`[price] ERRORE ${item.id}: ${err}`)
    }
  }

  writeFileSync(packPath, JSON.stringify(imported, null, 2), 'utf8')
  console.log(`[price] Totale ${imported.length} annunci con foto locali (${newlyDownloaded.length} nuovi scaricati).`)
  for (const x of newlyDownloaded) {
    console.log(`  NEW ${x.assetId} (${x.width}x${x.height} ${x.aspectRatio}) · ${(x.priceCents / 100).toFixed(2)} € · ${x.itemTitle}`)
  }
}

function importHigher() {
  const files = listJsonFiles('ricerca/higher')
  const pack = []
  const seenIds = new Set()
  for (const full of files) {
    const raw = JSON.parse(readFileSync(full, 'utf8'))
    if (!Array.isArray(raw)) continue
    for (const q of raw) {
      if (seenIds.has(q.id)) continue
      if (!Number.isFinite(q.valueA) || !Number.isFinite(q.valueB) || q.valueA === q.valueB) continue
      seenIds.add(q.id)
      pack.push({
        id: q.id,
        version: 1,
        language: 'it',
        reviewStatus: 'verified',
        isDemo: false,
        termA: q.termA,
        valueA: q.valueA,
        termB: q.termB,
        valueB: q.valueB,
        metricLabel: q.metricLabel,
        periodLabel: q.periodLabel,
        sourceLabel: q.sourceLabel,
        verificationDate: q.dataVerifica ?? '2026-12-28',
      })
    }
  }
  mkdirSync(resolve(appRoot, 'content/higher'), { recursive: true })
  writeFileSync(resolve(appRoot, 'content/higher/pack.json'), JSON.stringify(pack, null, 2), 'utf8')
  console.log(`[higher] Totale ${pack.length} coppie verificate.`)
}

function importHerdAndTakes() {
  const files = listJsonFiles('ricerca/editorial')
  const herd = []
  const takes = []
  const seenHerd = new Set()
  const seenTakes = new Set()

  for (const full of files) {
    const raw = JSON.parse(readFileSync(full, 'utf8'))
    if (Array.isArray(raw.herd)) {
      for (const h of raw.herd) {
        if (!seenHerd.has(h.id)) {
          seenHerd.add(h.id)
          herd.push(h)
        }
      }
    }
    if (Array.isArray(raw.takes)) {
      for (const t of raw.takes) {
        if (!seenTakes.has(t.id)) {
          seenTakes.add(t.id)
          takes.push(t)
        }
      }
    }
  }

  mkdirSync(resolve(appRoot, 'content/herd'), { recursive: true })
  writeFileSync(resolve(appRoot, 'content/herd/pack.json'), JSON.stringify(herd, null, 2), 'utf8')
  mkdirSync(resolve(appRoot, 'content/takes'), { recursive: true })
  writeFileSync(resolve(appRoot, 'content/takes/pack.json'), JSON.stringify(takes, null, 2), 'utf8')
  console.log(`[herd] Totale ${herd.length} domande · [takes] Totale ${takes.length} affermazioni.`)
}

async function main() {
  await importPrice()
  importHigher()
  importHerdAndTakes()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
