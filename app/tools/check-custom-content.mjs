// BOTTO! · Comando unico «Controlla contenuti» (T06.6-D)
// Verifica i contenuti personali esterni (BOTTO/contenuti-personali/ o BOTTO_CUSTOM_CONTENT_DIR)
// Riporta file, riga, errore preciso e conteggio effettivo delle voci valide, ZERO spoiler su prezzi/soluzioni!
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const contentDir = resolve(appRoot, 'content')

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const PRICE_MAX_CENTS_LIMIT = 100_000_000

function normalizeKey(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function normalizeHerdWord(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function detectImageMeta(buf) {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const width = buf.readUInt32BE(16)
    const height = buf.readUInt32BE(20)
    return width > 0 && height > 0 ? { width, height } : null
  }
  if (
    buf.length >= 30 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { width: 800, height: 600 }
  }
  if (
    buf.length >= 16 &&
    buf.subarray(4, 8).toString('ascii') === 'ftyp' &&
    (buf.subarray(8, 12).toString('ascii') === 'avif' || buf.subarray(8, 12).toString('ascii') === 'mif1')
  ) {
    return { width: 800, height: 800 }
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    return { width: 800, height: 600 }
  }
  return null
}

function resolveSafeCustomMedia(mediaDir, rawName) {
  const cleaned = String(rawName ?? '').trim()
  if (!cleaned) return { ok: false, message: 'nome file foto mancante' }
  if (
    cleaned.includes('\0') ||
    isAbsolute(cleaned) ||
    /^[a-zA-Z]:/.test(cleaned) ||
    cleaned.startsWith('/') ||
    cleaned.startsWith('\\') ||
    cleaned.split(/[\\/]/).includes('..')
  ) {
    return {
      ok: false,
      message: 'percorso foto non consentito (usa solo file dentro contenuti-personali/media/)',
    }
  }
  const ext = extname(cleaned).toLowerCase()
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    return {
      ok: false,
      message: 'estensione foto non supportata (usa .jpg, .jpeg, .png, .webp o .avif)',
    }
  }
  const fullPath = resolve(mediaDir, cleaned)
  const rel = relative(mediaDir, fullPath)
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
    return { ok: false, message: 'percorso foto fuori dalla cartella media/' }
  }
  if (!existsSync(fullPath)) {
    return { ok: false, message: `file foto non trovato in media/ (${cleaned})` }
  }
  const st = statSync(fullPath)
  if (!st.isFile() || st.size <= 0) {
    return { ok: false, message: `file foto vuoto o non leggibile (${cleaned})` }
  }
  const meta = detectImageMeta(readFileSync(fullPath))
  if (!meta) {
    return { ok: false, message: `file foto non valido o corrotto (${cleaned})` }
  }
  return { ok: true, fullPath }
}

function detectDelimiter(headerLine) {
  const counts = { ',': 0, ';': 0, '\t': 0 }
  let inQuotes = false
  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i]
    if (ch === '"') inQuotes = !inQuotes
    else if (!inQuotes && (ch === ',' || ch === ';' || ch === '\t')) counts[ch] += 1
  }
  if (counts['\t'] > 0 && counts['\t'] >= counts[';'] && counts['\t'] >= counts[',']) return '\t'
  if (counts[';'] > counts[',']) return ';'
  return ','
}

function parseDelimitedRow(line, delimiter) {
  const fields = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        current += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      fields.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  fields.push(current.trim())
  return fields
}

function parseUtf8Table(content) {
  const lines = stripBom(content).split(/\r?\n/)
  let headerIdx = -1
  let delimiter = ','
  let headers = []
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    delimiter = detectDelimiter(trimmed)
    headers = parseDelimitedRow(trimmed, delimiter).map((h) => normalizeKey(h))
    headerIdx = i
    break
  }
  if (headerIdx < 0) return { headers: [], rows: [] }
  const rows = []
  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const trimmed = lines[i].trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const cols = parseDelimitedRow(lines[i], delimiter)
    const values = {}
    for (let c = 0; c < headers.length; c += 1) {
      if (headers[c]) values[headers[c]] = (cols[c] ?? '').trim()
    }
    rows.push({ line: i + 1, values })
  }
  return { headers, rows }
}

function parseEuroToCents(raw) {
  const cleaned = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(cleaned)) return null
  const num = Number(cleaned.replace(',', '.'))
  if (!Number.isFinite(num) || num <= 0) return null
  const cents = Math.round(num * 100)
  if (!Number.isInteger(cents) || cents <= 0 || cents > PRICE_MAX_CENTS_LIMIT) return null
  return cents
}

function parseNonNegativeNumber(raw) {
  const cleaned = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!/^\d+(?:[.,]\d+)?$/.test(cleaned)) return null
  const num = Number(cleaned.replace(',', '.'))
  return Number.isFinite(num) && num >= 0 ? num : null
}

function readJsonArray(relPath) {
  const full = resolve(contentDir, relPath)
  if (!existsSync(full)) return []
  try {
    const data = JSON.parse(readFileSync(full, 'utf8'))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function findFirstExisting(dir, names) {
  for (const name of names) {
    const full = resolve(dir, name)
    if (existsSync(full) && statSync(full).isFile()) return full
  }
  return null
}

function resolveTargetDir() {
  const args = process.argv.slice(2)
  const dirFlagIdx = args.indexOf('--dir')
  if (dirFlagIdx >= 0 && args[dirFlagIdx + 1]) {
    return resolve(args[dirFlagIdx + 1])
  }
  if (process.env.BOTTO_CUSTOM_CONTENT_DIR && process.env.BOTTO_CUSTOM_CONTENT_DIR.trim()) {
    return resolve(process.env.BOTTO_CUSTOM_CONTENT_DIR.trim())
  }
  return resolve(appRoot, '../contenuti-personali')
}

const customDir = resolveTargetDir()
const mediaDir = resolve(customDir, 'media')

// Unica definizione di «valido»: se il server compilato esiste, delega direttamente a loadCustomContentReport()
const compiledLoaderPath = resolve(appRoot, 'dist/server/server/content-loader.js')
if (existsSync(compiledLoaderPath)) {
  const loaderMod = await import(pathToFileURL(compiledLoaderPath).href)
  const report = loaderMod.loadCustomContentReport({ customContentDir: customDir, contentRoot: contentDir })
  const basePrice = loaderMod.loadRealPricePack({ customContentDir: null, contentRoot: contentDir }).length
  const baseHigher = loaderMod.loadRealHigherPack({ customContentDir: null, contentRoot: contentDir }).length
  const baseHerd = loaderMod.loadRealHerdPack({ customContentDir: null, contentRoot: contentDir }).length
  const baseTakes = loaderMod.loadRealTakesPack({ customContentDir: null, contentRoot: contentDir }).length

  console.log('=== BOTTO! · Controlla contenuti personali (anti-spoiler) ===')
  console.log(`  Cartella controllata: ${customDir}`)
  if (!report.dirExists) {
    console.log('  Cartella contenuti-personali non presente: attivo solo il catalogo base.')
    console.log('=== CONTROLLO COMPLETATO (0 errori) ===')
    process.exit(0)
  }
  const c = report.counts
  console.log(`  price:  ${basePrice} base + ${c.price} personali = ${basePrice + c.price} giocabili`)
  console.log(`  higher: ${baseHigher} base + ${c.higher} personali = ${baseHigher + c.higher} coppie`)
  console.log(
    `  herd:   ${baseHerd} base + ${c.herdGregge + c.herdGemello} personali (${c.herdGregge} gregge, ${c.herdGemello} gemello) = ${baseHerd + c.herdGregge + c.herdGemello} domande`,
  )
  console.log(`  takes:  ${baseTakes} base + ${c.takes} personali = ${baseTakes + c.takes} affermazioni`)
  console.log(
    `  T08:    ${c.year} year · ${c.roll} roll · ${c.sketch} sketch · ${c.age} age · ${c.frames} frames (esempi/ sempre ignorata)`,
  )
  const errIssues = report.issues.filter((i) => i.severity === 'error')
  if (errIssues.length > 0) {
    console.error(`  ERRORI TROVATI (${errIssues.length}) — le righe difettose vengono scartate preservando il resto:`)
    for (const issue of errIssues) {
      console.error(`   - ${issue.file}:${issue.line}: ${issue.message}`)
    }
    process.exit(1)
  }
  console.log('=== CONTROLLO CONTENUTI PERSONALI SUPERATO (0 errori) ===')
  process.exit(0)
}

const basePrice = readJsonArray('price/pack.json')
const basePricePlayable = basePrice.filter((q) => (q.destination ?? (q.assetId === 'item-23' ? 'tutorial' : 'ordinary')) !== 'tutorial')
const baseHigher = readJsonArray('higher/pack.json')
const baseHerd = readJsonArray('herd/pack.json')
const baseTakes = readJsonArray('takes/pack.json')

const basePriceKeys = new Set(basePricePlayable.map((q) => normalizeKey(q.itemTitle)))
const baseHigherKeys = new Set(baseHigher.map((q) => `${normalizeKey(q.termA)}|${normalizeKey(q.termB)}|${normalizeKey(q.metricLabel)}`))
const baseHerdKeys = new Set(baseHerd.map((q) => `${q.variant}|${normalizeKey(q.promptText)}`))
const baseTakesKeys = new Set(baseTakes.map((q) => normalizeKey(q.statement)))

const issues = []
const counts = {
  price: 0,
  higher: 0,
  herdGregge: 0,
  herdGemello: 0,
  takes: 0,
  year: 0,
  roll: 0,
  sketch: 0,
  age: 0,
  frames: 0,
}

console.log('=== BOTTO! · Controlla contenuti personali (anti-spoiler) ===')
console.log(`  Cartella controllata: ${customDir}`)

if (!existsSync(customDir)) {
  console.log('  Cartella contenuti-personali non presente: attivo solo il catalogo base.')
  console.log('=== CONTROLLO COMPLETATO (0 errori) ===')
  process.exit(0)
}

// 1. takes.txt
const takesFile = findFirstExisting(customDir, ['takes.txt'])
if (takesFile) {
  const lines = stripBom(readFileSync(takesFile, 'utf8')).split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1
    const statement = lines[i].trim()
    if (!statement || statement.startsWith('#')) continue
    if (statement.length < 6) {
      issues.push({ file: 'takes.txt', line: lineNo, message: 'affermazione troppo corta (minimo 6 caratteri)' })
      continue
    }
    if (statement.length > 150) {
      issues.push({ file: 'takes.txt', line: lineNo, message: 'affermazione troppo lunga (massimo 150 caratteri)' })
      continue
    }
    const key = normalizeKey(statement)
    if (baseTakesKeys.has(key)) {
      issues.push({ file: 'takes.txt', line: lineNo, message: 'affermazione duplicata (già presente nel catalogo base o nel file personale)' })
      continue
    }
    baseTakesKeys.add(key)
    counts.takes += 1
  }
}

// 2. herd-gregge.txt / herd-gemello.txt
function checkHerdFile(relName, variant) {
  const full = findFirstExisting(customDir, [relName])
  if (!full) return
  const lines = stripBom(readFileSync(full, 'utf8')).split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1
    const trimmed = lines[i].trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const pipeIdx = trimmed.indexOf('|')
    const promptText = (pipeIdx >= 0 ? trimmed.slice(0, pipeIdx) : trimmed).trim()
    const synonymsRaw = pipeIdx >= 0 ? trimmed.slice(pipeIdx + 1).trim() : ''
    if (promptText.length < 6 || promptText.length > 160) {
      issues.push({ file: relName, line: lineNo, message: 'domanda non valida (tra 6 e 160 caratteri)' })
      continue
    }
    let synBad = false
    if (synonymsRaw) {
      for (const pair of synonymsRaw.split(/[;,]/).map((s) => s.trim()).filter(Boolean)) {
        const eqIdx = pair.indexOf('=')
        if (eqIdx <= 0 || eqIdx === pair.length - 1) {
          issues.push({ file: relName, line: lineNo, message: 'sinonimo non valido (usa variante=canonico separati da ";")' })
          synBad = true
          break
        }
        if (!normalizeHerdWord(pair.slice(0, eqIdx)) || !normalizeHerdWord(pair.slice(eqIdx + 1))) {
          issues.push({ file: relName, line: lineNo, message: 'sinonimo vuoto dopo normalizzazione' })
          synBad = true
          break
        }
      }
    }
    if (synBad) continue
    const key = `${variant}|${normalizeKey(promptText)}`
    if (baseHerdKeys.has(key)) {
      issues.push({ file: relName, line: lineNo, message: 'voce duplicata (già presente nel catalogo base o nel file personale)' })
      continue
    }
    baseHerdKeys.add(key)
    if (variant === 'gregge') counts.herdGregge += 1
    else counts.herdGemello += 1
  }
}
checkHerdFile('herd-gregge.txt', 'gregge')
checkHerdFile('herd-gemello.txt', 'gemello')

// 3. price.csv / price.tsv
const priceFile = findFirstExisting(customDir, ['price.csv', 'price.tsv'])
if (priceFile) {
  const relName = basename(priceFile)
  const table = parseUtf8Table(readFileSync(priceFile, 'utf8'))
  const missing = ['titolo', 'prezzo_euro', 'fonte', 'foto'].filter((h) => !table.headers.includes(h))
  if (table.headers.length > 0 && missing.length > 0) {
    issues.push({ file: relName, line: 1, message: `intestazioni obbligatorie mancanti: ${missing.join(', ')}` })
  } else {
    for (const row of table.rows) {
      const titolo = row.values.titolo ?? ''
      const prezzoRaw = row.values.prezzo_euro ?? ''
      const fonte = row.values.fonte ?? ''
      const foto = row.values.foto ?? ''
      const destRaw = (row.values.destinazione ?? 'ordinary').toLowerCase()
      if (titolo.length < 3 || titolo.length > 160) {
        issues.push({ file: relName, line: row.line, message: 'campo "titolo" obbligatorio (tra 3 e 160 caratteri)' })
        continue
      }
      if (parseEuroToCents(prezzoRaw) === null) {
        issues.push({ file: relName, line: row.line, message: 'campo "prezzo_euro" non valido (inserisci un importo positivo in euro, es. 29,90)' })
        continue
      }
      if (fonte.length < 2 || fonte.length > 120) {
        issues.push({ file: relName, line: row.line, message: 'campo "fonte" obbligatorio (tra 2 e 120 caratteri)' })
        continue
      }
      if (destRaw !== 'ordinary' && destRaw !== 'finale' && destRaw !== 'tutorial') {
        issues.push({ file: relName, line: row.line, message: 'campo "destinazione" non valido (valori ammessi: ordinary, finale, tutorial)' })
        continue
      }
      const mediaRes = resolveSafeCustomMedia(mediaDir, foto)
      if (!mediaRes.ok) {
        issues.push({ file: relName, line: row.line, message: mediaRes.message })
        continue
      }
      const key = normalizeKey(titolo)
      if (basePriceKeys.has(key)) {
        issues.push({ file: relName, line: row.line, message: 'annuncio duplicato (titolo già presente nel catalogo base o nel file personale)' })
        continue
      }
      basePriceKeys.add(key)
      if (destRaw !== 'tutorial') counts.price += 1
    }
  }
}

// 4. higher.csv / higher.tsv
const higherFile = findFirstExisting(customDir, ['higher.csv', 'higher.tsv'])
if (higherFile) {
  const relName = basename(higherFile)
  const table = parseUtf8Table(readFileSync(higherFile, 'utf8'))
  const missing = ['voce_a', 'valore_a', 'voce_b', 'valore_b', 'metrica', 'periodo', 'fonte'].filter(
    (h) => !table.headers.includes(h),
  )
  if (table.headers.length > 0 && missing.length > 0) {
    issues.push({ file: relName, line: 1, message: `intestazioni obbligatorie mancanti: ${missing.join(', ')}` })
  } else {
    for (const row of table.rows) {
      const termA = row.values.voce_a ?? ''
      const termB = row.values.voce_b ?? ''
      const metric = row.values.metrica ?? ''
      const period = row.values.periodo ?? ''
      const source = row.values.fonte ?? ''
      const valA = parseNonNegativeNumber(row.values.valore_a ?? '')
      const valB = parseNonNegativeNumber(row.values.valore_b ?? '')
      const fotoA = row.values.foto_a ?? ''
      const fotoB = row.values.foto_b ?? ''

      if (!termA || !termB || !metric || !period || !source) {
        issues.push({ file: relName, line: row.line, message: 'campi obbligatori mancanti (voce_a, voce_b, metrica, periodo, fonte)' })
        continue
      }
      if (valA === null || valB === null) {
        issues.push({ file: relName, line: row.line, message: 'valore_a e valore_b devono essere numeri maggiori o uguali a 0' })
        continue
      }
      if (valA === valB) {
        issues.push({ file: relName, line: row.line, message: 'pareggio vietato: valore_a e valore_b devono essere diversi' })
        continue
      }
      if (fotoA) {
        const r = resolveSafeCustomMedia(mediaDir, fotoA)
        if (!r.ok) {
          issues.push({ file: relName, line: row.line, message: `foto_a: ${r.message}` })
          continue
        }
      }
      if (fotoB) {
        const r = resolveSafeCustomMedia(mediaDir, fotoB)
        if (!r.ok) {
          issues.push({ file: relName, line: row.line, message: `foto_b: ${r.message}` })
          continue
        }
      }
      const key = `${normalizeKey(termA)}|${normalizeKey(termB)}|${normalizeKey(metric)}`
      if (baseHigherKeys.has(key)) {
        issues.push({ file: relName, line: row.line, message: 'confronto duplicato (già presente nel catalogo base o nel file personale)' })
        continue
      }
      baseHigherKeys.add(key)
      counts.higher += 1
    }
  }
}

// 5. year.csv / year.tsv (pronto per T08-A)
const yearFile = findFirstExisting(customDir, ['year.csv', 'year.tsv'])
if (yearFile) {
  const relName = basename(yearFile)
  const table = parseUtf8Table(readFileSync(yearFile, 'utf8'))
  const missing = ['evento', 'anno', 'fonte'].filter((h) => !table.headers.includes(h))
  if (table.headers.length > 0 && missing.length > 0) {
    issues.push({ file: relName, line: 1, message: `intestazioni obbligatorie mancanti: ${missing.join(', ')}` })
  } else {
    const seenYear = new Set()
    for (const row of table.rows) {
      const event = row.values.evento ?? ''
      const annoRaw = row.values.anno ?? ''
      const source = row.values.fonte ?? ''
      const foto = row.values.foto ?? ''
      if (event.length < 4 || event.length > 180) {
        issues.push({ file: relName, line: row.line, message: 'campo "evento" obbligatorio (tra 4 e 180 caratteri)' })
        continue
      }
      const y = Number.parseInt(annoRaw, 10)
      if (!/^\d{4}$/.test(annoRaw.trim()) || !Number.isInteger(y) || y < 1800 || y > 2026) {
        issues.push({ file: relName, line: row.line, message: 'campo "anno" non valido (anno a 4 cifre tra 1800 e 2026)' })
        continue
      }
      if (source.length < 2) {
        issues.push({ file: relName, line: row.line, message: 'campo "fonte" obbligatorio' })
        continue
      }
      if (foto) {
        const r = resolveSafeCustomMedia(mediaDir, foto)
        if (!r.ok) {
          issues.push({ file: relName, line: row.line, message: r.message })
          continue
        }
      }
      const key = normalizeKey(event)
      if (seenYear.has(key)) {
        issues.push({ file: relName, line: row.line, message: 'evento duplicato nel file personale' })
        continue
      }
      seenYear.add(key)
      counts.year += 1
    }
  }
}

// 6. roll.txt (pronto per T08-B)
const rollFile = findFirstExisting(customDir, ['roll.txt'])
if (rollFile) {
  const seenRoll = new Set()
  const lines = stripBom(readFileSync(rollFile, 'utf8')).split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1
    const prompt = lines[i].trim()
    if (!prompt || prompt.startsWith('#')) continue
    if (prompt.length < 6 || prompt.length > 180) {
      issues.push({ file: 'roll.txt', line: lineNo, message: 'tema Rullino non valido (tra 6 e 180 caratteri)' })
      continue
    }
    const key = normalizeKey(prompt)
    if (seenRoll.has(key)) {
      issues.push({ file: 'roll.txt', line: lineNo, message: 'tema Rullino duplicato' })
      continue
    }
    seenRoll.add(key)
    counts.roll += 1
  }
}

// 7. sketch/*.txt (T08-C)
const sketchDir = resolve(customDir, 'sketch')
if (existsSync(sketchDir) && statSync(sketchDir).isDirectory()) {
  const files = readdirSync(sketchDir)
    .filter((f) => f.toLowerCase().endsWith('.txt') && !f.toUpperCase().startsWith('LEGGIMI'))
    .sort()
  for (const fname of files) {
    const relName = `sketch/${fname}`
    const seenWords = new Set()
    const lines = stripBom(readFileSync(resolve(sketchDir, fname), 'utf8')).split(/\r?\n/)
    for (let i = 0; i < lines.length; i += 1) {
      const lineNo = i + 1
      const word = lines[i].trim()
      if (!word || word.startsWith('#')) continue
      if (word.length < 2 || word.length > 60) {
        issues.push({ file: relName, line: lineNo, message: 'parola disegno non valida (tra 2 e 60 caratteri)' })
        continue
      }
      const key = normalizeKey(word)
      if (seenWords.has(key)) {
        issues.push({ file: relName, line: lineNo, message: 'parola duplicata nella categoria' })
        continue
      }
      seenWords.add(key)
      counts.sketch += 1
    }
  }
}

// 8. age.csv / age.tsv (T08-D — zero spoiler su date o età!)
function parseIsoDateStrict(raw) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw ?? '').trim())
  if (!m) return null
  const y = Number.parseInt(m[1], 10)
  const mo = Number.parseInt(m[2], 10)
  const d = Number.parseInt(m[3], 10)
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null
  return { y, mo, d }
}

const ageFile = findFirstExisting(customDir, ['age.csv', 'age.tsv'])
if (ageFile) {
  const relName = basename(ageFile)
  const table = parseUtf8Table(readFileSync(ageFile, 'utf8'))
  const missing = ['nome', 'data_nascita', 'data_foto', 'indizio', 'fonte', 'foto'].filter(
    (h) => !table.headers.includes(h),
  )
  if (table.headers.length > 0 && missing.length > 0) {
    issues.push({ file: relName, line: 1, message: `intestazioni obbligatorie mancanti: ${missing.join(', ')}` })
  } else {
    const seenAge = new Set()
    for (const row of table.rows) {
      const nome = row.values.nome ?? ''
      const birth = parseIsoDateStrict(row.values.data_nascita ?? '')
      const photo = parseIsoDateStrict(row.values.data_foto ?? '')
      const indizio = row.values.indizio ?? ''
      const fonte = row.values.fonte ?? ''
      const foto = row.values.foto ?? ''
      if (nome.length < 2) {
        issues.push({ file: relName, line: row.line, message: 'campo "nome" obbligatorio' })
        continue
      }
      if (!birth || !photo) {
        issues.push({ file: relName, line: row.line, message: 'data_nascita e data_foto devono essere date reali YYYY-MM-DD' })
        continue
      }
      let computed = photo.y - birth.y
      if (photo.mo < birth.mo || (photo.mo === birth.mo && photo.d < birth.d)) computed -= 1
      if (computed < 0 || computed > 130) {
        issues.push({ file: relName, line: row.line, message: 'date incoerenti tra nascita e scatto' })
        continue
      }
      if (indizio.length < 4 || fonte.length < 2) {
        issues.push({ file: relName, line: row.line, message: 'campi "indizio" e "fonte" obbligatori' })
        continue
      }
      const mediaRes = resolveSafeCustomMedia(mediaDir, foto)
      if (!mediaRes.ok) {
        issues.push({ file: relName, line: row.line, message: mediaRes.message })
        continue
      }
      const key = `${normalizeKey(nome)}|${normalizeKey(foto)}`
      if (seenAge.has(key)) {
        issues.push({ file: relName, line: row.line, message: 'ritratto duplicato nel file personale' })
        continue
      }
      seenAge.add(key)
      counts.age += 1
    }
  }
}

// 9. frames.csv / frames.tsv (T08-E — 3 foto obbligatorie in media/, zero spoiler sul titolo!)
const framesFile = findFirstExisting(customDir, ['frames.csv', 'frames.tsv'])
if (framesFile) {
  const relName = basename(framesFile)
  const table = parseUtf8Table(readFileSync(framesFile, 'utf8'))
  const missing = ['titolo', 'categoria', 'foto_1', 'foto_2', 'foto_3', 'fonte'].filter(
    (h) => !table.headers.includes(h),
  )
  if (table.headers.length > 0 && missing.length > 0) {
    issues.push({ file: relName, line: 1, message: `intestazioni obbligatorie mancanti: ${missing.join(', ')}` })
  } else {
    const seenFrames = new Set()
    for (const row of table.rows) {
      const titolo = row.values.titolo ?? ''
      const categoria = row.values.categoria ?? ''
      const fonte = row.values.fonte ?? ''
      if (titolo.length < 2 || categoria.length < 2 || fonte.length < 2) {
        issues.push({ file: relName, line: row.line, message: 'campi "titolo", "categoria" e "fonte" obbligatori' })
        continue
      }
      let mediaBad = false
      for (const col of ['foto_1', 'foto_2', 'foto_3']) {
        const res = resolveSafeCustomMedia(mediaDir, row.values[col] ?? '')
        if (!res.ok) {
          issues.push({ file: relName, line: row.line, message: `${col}: ${res.message}` })
          mediaBad = true
          break
        }
      }
      if (mediaBad) continue
      const key = normalizeKey(titolo)
      if (seenFrames.has(key)) {
        issues.push({ file: relName, line: row.line, message: 'opera duplicata nel file personale' })
        continue
      }
      seenFrames.add(key)
      counts.frames += 1
    }
  }
}

console.log(`  price:  ${basePricePlayable.length} base + ${counts.price} personali = ${basePricePlayable.length + counts.price} giocabili`)
console.log(`  higher: ${baseHigher.length} base + ${counts.higher} personali = ${baseHigher.length + counts.higher} coppie`)
console.log(
  `  herd:   ${baseHerd.length} base + ${counts.herdGregge + counts.herdGemello} personali (${counts.herdGregge} gregge, ${counts.herdGemello} gemello) = ${baseHerd.length + counts.herdGregge + counts.herdGemello} domande`,
)
console.log(`  takes:  ${baseTakes.length} base + ${counts.takes} personali = ${baseTakes.length + counts.takes} affermazioni`)
console.log(
  `  T08:    ${counts.year} year · ${counts.roll} roll · ${counts.sketch} sketch · ${counts.age} age · ${counts.frames} frames (esempi/ sempre ignorata)`,
)

if (issues.length > 0) {
  console.error(`  ERRORI TROVATI (${issues.length}) — le righe difettose vengono scartate preservando il resto:`)
  for (const issue of issues) {
    console.error(`   - ${issue.file}:${issue.line}: ${issue.message}`)
  }
  process.exit(1)
}

console.log('=== CONTROLLO CONTENUTI PERSONALI SUPERATO (0 errori) ===')
