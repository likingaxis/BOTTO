import { createHash, randomInt } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PriceQuestionPrivate } from '../games/price/server.js'
import { filterAvailablePriceQuestions, loadDemoPriceQuestions } from '../games/price/demo-content.js'
import type { HigherQuestionPrivate } from '../games/higher/server.js'
import { loadDemoHigherQuestions } from '../games/higher/demo-content.js'
import type { HerdQuestionPrivate } from '../games/herd/server.js'
import { loadDemoHerdQuestions } from '../games/herd/demo-content.js'
import { normalizeHerdWord } from '../games/herd/public.js'
import type { TakesQuestionPrivate } from '../games/takes/server.js'
import { loadDemoTakesQuestions } from '../games/takes/demo-content.js'
import { filterAvailableSongQuestions, type SongQuestionPrivate } from '../games/song/server.js'
import { loadYearPack } from '../games/year/content.js'
import type { YearQuestionPrivate } from '../games/year/server.js'
import { loadRollPack } from '../games/roll/content.js'
import type { RollQuestionPrivate } from '../games/roll/server.js'
import { loadSketchPack } from '../games/sketch/content.js'
import type { SketchQuestionPrivate } from '../games/sketch/server.js'
import { loadAgePack } from '../games/age/content.js'
import { calculateAgeAtDate } from '../games/age/public.js'
import type { AgeQuestionPrivate } from '../games/age/server.js'
import { loadFramesPack } from '../games/frames/content.js'
import type { FramesQuestionPrivate } from '../games/frames/server.js'
import type { ContentProviders } from './engine.js'

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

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

function resolveContentRoot(override?: string): string {
  if (override) return resolve(override)
  const candidates = [
    resolve(__dirname, '../content'),
    resolve(__dirname, '../../../content'),
  ]
  for (const dir of candidates) {
    if (existsSync(dir)) return dir
  }
  return candidates[0]!
}

export function resolveCustomContentDir(override?: string | null): string | null {
  if (override === null) return null
  if (typeof override === 'string' && override.trim().length > 0) {
    return resolve(override.trim())
  }
  const envDir = process.env.BOTTO_CUSTOM_CONTENT_DIR
  if (typeof envDir === 'string' && envDir.trim().length > 0) {
    return resolve(envDir.trim())
  }
  return resolve(resolveAppRoot(), '../contenuti-personali')
}

export type PriceCardDestination = 'tutorial' | 'finale' | 'ordinary'

export interface PriceCatalogAccounting {
  sourceTotal: number
  tutorial: number
  finale: number
  ordinary: number
  playableTotal: number
  validMediaTotal: number
}

export interface ContentLoadOptions {
  customContentDir?: string | null
  contentRoot?: string
}

interface RawPricePackEntry {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  destination?: PriceCardDestination
  itemTitle: string
  assetId: string
  filename: string
  aspectRatio: 'landscape' | 'portrait'
  currency: 'EUR'
  priceCents: number
  sourceLabel: string
  sourceUrl: string | null
  verificationDate: string
  tags: string[]
}

export function resolvePriceCardDestination(entry: {
  destination?: string
  assetId?: string
}): PriceCardDestination {
  if (entry.destination === 'tutorial' || entry.destination === 'finale' || entry.destination === 'ordinary') {
    return entry.destination
  }
  if (entry.assetId === 'item-23') return 'tutorial'
  return 'ordinary'
}

export function getBasePriceAccounting(contentRootOverride?: string): PriceCatalogAccounting {
  const contentRoot = resolveContentRoot(contentRootOverride)
  const packFile = resolve(contentRoot, 'price/pack.json')
  if (!existsSync(packFile)) {
    return {
      sourceTotal: 0,
      tutorial: 0,
      finale: 0,
      ordinary: 0,
      playableTotal: 0,
      validMediaTotal: 0,
    }
  }
  try {
    const raw = JSON.parse(readFileSync(packFile, 'utf8')) as RawPricePackEntry[]
    const mediaDir = resolve(contentRoot, 'price/media')
    let tutorial = 0
    let finale = 0
    let ordinary = 0
    let validMediaTotal = 0
    for (const item of raw) {
      const dest = resolvePriceCardDestination(item)
      const mediaPath = resolve(mediaDir, String(item.filename ?? ''))
      const hasMedia = existsSync(mediaPath) && statSync(mediaPath).size > 0
      if (hasMedia) validMediaTotal += 1
      if (dest === 'tutorial') tutorial += 1
      else if (dest === 'finale') finale += 1
      else ordinary += 1
    }
    return {
      sourceTotal: raw.length,
      tutorial,
      finale,
      ordinary,
      playableTotal: finale + ordinary,
      validMediaTotal,
    }
  } catch {
    return {
      sourceTotal: 0,
      tutorial: 0,
      finale: 0,
      ordinary: 0,
      playableTotal: 0,
      validMediaTotal: 0,
    }
  }
}

export interface CustomContentIssue {
  file: string
  line: number
  severity: 'error' | 'warning'
  code: string
  message: string
}

export interface CustomYearEntry {
  id: string
  event: string
  year: number
  category: string
  sourceLabel: string
  assetId: string | null
  assetPath: string | null
}

export interface CustomRollEntry {
  id: string
  promptText: string
}

export interface CustomSketchEntry {
  id: string
  category: string
  word: string
}

export interface CustomContentReport {
  customDir: string | null
  dirExists: boolean
  price: PriceQuestionPrivate[]
  higher: HigherQuestionPrivate[]
  herd: HerdQuestionPrivate[]
  takes: TakesQuestionPrivate[]
  year: CustomYearEntry[]
  roll: CustomRollEntry[]
  sketch: CustomSketchEntry[]
  age: AgeQuestionPrivate[]
  frames: FramesQuestionPrivate[]
  issues: CustomContentIssue[]
  counts: {
    price: number
    higher: number
    herdGregge: number
    herdGemello: number
    takes: number
    year: number
    roll: number
    sketch: number
    age: number
    frames: number
    errors: number
    warnings: number
  }
}

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const PRICE_MAX_CENTS_LIMIT = 100_000_000 // 1.000.000 €

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function stableIdHash(parts: readonly string[]): string {
  return createHash('sha256')
    .update(parts.map((p) => normalizeKey(p)).join('\u001f'))
    .digest('hex')
    .slice(0, 10)
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function detectImageMeta(buf: Buffer): { width: number; height: number; aspectRatio: 'landscape' | 'portrait' } | null {
  // PNG
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const width = buf.readUInt32BE(16)
    const height = buf.readUInt32BE(20)
    if (width <= 0 || height <= 0) return null
    return { width, height, aspectRatio: height > width * 1.08 ? 'portrait' : 'landscape' }
  }
  // WebP
  if (
    buf.length >= 30 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { width: 800, height: 600, aspectRatio: 'landscape' }
  }
  // AVIF
  if (
    buf.length >= 16 &&
    buf.subarray(4, 8).toString('ascii') === 'ftyp' &&
    (buf.subarray(8, 12).toString('ascii') === 'avif' || buf.subarray(8, 12).toString('ascii') === 'mif1')
  ) {
    return { width: 800, height: 800, aspectRatio: 'landscape' }
  }
  // JPEG
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break
      const marker = buf[i + 1]
      const len = buf.readUInt16BE(i + 2)
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = buf.readUInt16BE(i + 5)
        const width = buf.readUInt16BE(i + 7)
        if (width > 0 && height > 0) {
          return { width, height, aspectRatio: height > width * 1.08 ? 'portrait' : 'landscape' }
        }
      }
      if (len < 2) break
      i += 2 + len
    }
    return { width: 800, height: 600, aspectRatio: 'landscape' }
  }
  return null
}

function resolveSafeCustomMedia(
  mediaDir: string,
  rawName: string,
):
  | { ok: true; fullPath: string; aspectRatio: 'landscape' | 'portrait' }
  | { ok: false; code: string; message: string } {
  const cleaned = rawName.trim()
  if (!cleaned) {
    return { ok: false, code: 'MEDIA_REQUIRED', message: 'nome file foto mancante' }
  }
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
      code: 'MEDIA_PATH_TRAVERSAL',
      message: 'percorso foto non consentito (usa solo file dentro contenuti-personali/media/)',
    }
  }
  const ext = extname(cleaned).toLowerCase()
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    return {
      ok: false,
      code: 'MEDIA_EXT',
      message: 'estensione foto non supportata (usa .jpg, .jpeg, .png, .webp o .avif)',
    }
  }
  const fullPath = resolve(mediaDir, cleaned)
  const rel = relative(mediaDir, fullPath)
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
    return {
      ok: false,
      code: 'MEDIA_OUTSIDE_DIR',
      message: 'percorso foto fuori dalla cartella media/',
    }
  }
  if (!existsSync(fullPath)) {
    return { ok: false, code: 'MEDIA_MISSING', message: `file foto non trovato in media/ (${cleaned})` }
  }
  let size = 0
  try {
    const st = statSync(fullPath)
    if (!st.isFile()) {
      return { ok: false, code: 'MEDIA_NOT_FILE', message: `il percorso foto non è un file (${cleaned})` }
    }
    size = st.size
  } catch {
    return { ok: false, code: 'MEDIA_UNREADABLE', message: `impossibile leggere il file foto (${cleaned})` }
  }
  if (size <= 0) {
    return { ok: false, code: 'MEDIA_EMPTY', message: `file foto vuoto (${cleaned})` }
  }
  try {
    const buf = readFileSync(fullPath)
    const meta = detectImageMeta(buf)
    if (!meta) {
      return {
        ok: false,
        code: 'MEDIA_INVALID_IMAGE',
        message: `file foto non valido o corrotto (${cleaned})`,
      }
    }
    return { ok: true, fullPath, aspectRatio: meta.aspectRatio }
  } catch {
    return { ok: false, code: 'MEDIA_UNREADABLE', message: `impossibile decodificare il file foto (${cleaned})` }
  }
}

function detectDelimiter(headerLine: string): ',' | ';' | '\t' {
  const counts: Record<',' | ';' | '\t', number> = { ',': 0, ';': 0, '\t': 0 }
  let inQuotes = false
  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i]!
    if (ch === '"') {
      inQuotes = !inQuotes
    } else if (!inQuotes && (ch === ',' || ch === ';' || ch === '\t')) {
      counts[ch] += 1
    }
  }
  if (counts['\t'] > 0 && counts['\t'] >= counts[';'] && counts['\t'] >= counts[',']) return '\t'
  if (counts[';'] > counts[',']) return ';'
  return ','
}

function parseDelimitedRow(line: string, delimiter: ',' | ';' | '\t'): string[] {
  const fields: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!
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

interface ParsedTable {
  headers: string[]
  rows: { line: number; values: Record<string, string> }[]
}

function parseUtf8Table(content: string): ParsedTable {
  const lines = stripBom(content).split(/\r?\n/)
  let headerIdx = -1
  let delimiter: ',' | ';' | '\t' = ','
  let headers: string[] = []

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i]!.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    delimiter = detectDelimiter(trimmed)
    headers = parseDelimitedRow(trimmed, delimiter).map((h) => normalizeKey(h))
    headerIdx = i
    break
  }

  if (headerIdx < 0) return { headers: [], rows: [] }

  const rows: { line: number; values: Record<string, string> }[] = []
  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const rawLine = lines[i]!
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const cols = parseDelimitedRow(rawLine, delimiter)
    const values: Record<string, string> = {}
    for (let c = 0; c < headers.length; c += 1) {
      const h = headers[c]
      if (h) values[h] = (cols[c] ?? '').trim()
    }
    rows.push({ line: i + 1, values })
  }

  return { headers, rows }
}

function parseEuroToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '')
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(cleaned)) return null
  const num = Number(cleaned.replace(',', '.'))
  if (!Number.isFinite(num) || num <= 0) return null
  const cents = Math.round(num * 100)
  if (!Number.isInteger(cents) || cents <= 0 || cents > PRICE_MAX_CENTS_LIMIT) return null
  return cents
}

function parseNonNegativeNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '')
  if (!/^\d+(?:[.,]\d+)?$/.test(cleaned)) return null
  const num = Number(cleaned.replace(',', '.'))
  if (!Number.isFinite(num) || num < 0) return null
  return num
}

function loadBasePricePackOnly(contentRootOverride?: string): PriceQuestionPrivate[] {
  const contentRoot = resolveContentRoot(contentRootOverride)
  const packFile = resolve(contentRoot, 'price/pack.json')
  if (!existsSync(packFile)) return loadDemoPriceQuestions()

  try {
    const raw = JSON.parse(readFileSync(packFile, 'utf8')) as RawPricePackEntry[]
    const mediaDir = resolve(contentRoot, 'price/media')
    const mapped: PriceQuestionPrivate[] = raw
      .filter((item) => resolvePriceCardDestination(item) !== 'tutorial')
      .map((item) => ({
        id: item.id,
        version: item.version ?? 1,
        language: 'it',
        reviewStatus: item.reviewStatus ?? 'verified',
        isDemo: Boolean(item.isDemo),
        destination: resolvePriceCardDestination(item),
        itemTitle: item.itemTitle,
        assetId: item.assetId,
        assetPath: resolve(mediaDir, item.filename),
        aspectRatio: item.aspectRatio,
        currency: 'EUR',
        priceCents: item.priceCents,
        sourceLabel: item.sourceLabel,
        sourceUrl: item.sourceUrl ?? null,
        verificationDate: item.verificationDate ?? '2026-12-28',
        tags: item.tags ?? [],
      }))
    const valid = filterAvailablePriceQuestions(mapped)
    return valid.length > 0 ? valid : loadDemoPriceQuestions()
  } catch {
    return loadDemoPriceQuestions()
  }
}

function loadBaseHigherPackOnly(contentRootOverride?: string): HigherQuestionPrivate[] {
  const contentRoot = resolveContentRoot(contentRootOverride)
  const packFile = resolve(contentRoot, 'higher/pack.json')
  if (!existsSync(packFile)) return loadDemoHigherQuestions()
  try {
    const mediaDir = resolve(contentRoot, 'higher/media')
    const raw = JSON.parse(readFileSync(packFile, 'utf8')) as (HigherQuestionPrivate & {
      filenameA?: string
      filenameB?: string
    })[]
    const resolveImg = (id: string, side: 'a' | 'b', filename?: string) => {
      if (!filename) return { assetId: null, assetPath: null }
      const full = resolve(mediaDir, filename)
      if (!existsSync(full)) return { assetId: null, assetPath: null }
      try {
        if (statSync(full).size <= 0) return { assetId: null, assetPath: null }
      } catch {
        return { assetId: null, assetPath: null }
      }
      return { assetId: `${id}-${side}`, assetPath: full }
    }
    const valid: HigherQuestionPrivate[] = raw
      .filter((q) => Number.isFinite(q.valueA) && Number.isFinite(q.valueB) && q.valueA !== q.valueB)
      .map((q) => {
        const a = resolveImg(q.id, 'a', q.filenameA)
        const b = resolveImg(q.id, 'b', q.filenameB)
        return {
          ...q,
          assetIdA: typeof q.assetIdA === 'string' ? q.assetIdA : a.assetId,
          assetPathA: typeof q.assetPathA === 'string' ? q.assetPathA : a.assetPath,
          assetIdB: typeof q.assetIdB === 'string' ? q.assetIdB : b.assetId,
          assetPathB: typeof q.assetPathB === 'string' ? q.assetPathB : b.assetPath,
        }
      })
    return valid.length > 0 ? valid : loadDemoHigherQuestions()
  } catch {
    return loadDemoHigherQuestions()
  }
}

function loadBaseHerdPackOnly(contentRootOverride?: string): HerdQuestionPrivate[] {
  const packFile = resolve(resolveContentRoot(contentRootOverride), 'herd/pack.json')
  if (!existsSync(packFile)) return loadDemoHerdQuestions()
  try {
    const raw = JSON.parse(readFileSync(packFile, 'utf8')) as HerdQuestionPrivate[]
    return raw.length > 0 ? raw : loadDemoHerdQuestions()
  } catch {
    return loadDemoHerdQuestions()
  }
}

function loadBaseTakesPackOnly(contentRootOverride?: string): TakesQuestionPrivate[] {
  const packFile = resolve(resolveContentRoot(contentRootOverride), 'takes/pack.json')
  if (!existsSync(packFile)) return loadDemoTakesQuestions()
  try {
    const raw = JSON.parse(readFileSync(packFile, 'utf8')) as TakesQuestionPrivate[]
    return raw.length > 0 ? raw : loadDemoTakesQuestions()
  } catch {
    return loadDemoTakesQuestions()
  }
}

function findFirstExisting(dir: string, names: readonly string[]): string | null {
  for (const name of names) {
    const full = resolve(dir, name)
    if (existsSync(full) && statSync(full).isFile()) return full
  }
  return null
}

function parseHerdTextFile(
  filePath: string,
  relName: string,
  variant: 'gregge' | 'gemello',
  seenKeys: Set<string>,
  issues: CustomContentIssue[],
): HerdQuestionPrivate[] {
  const results: HerdQuestionPrivate[] = []
  const lines = stripBom(readFileSync(filePath, 'utf8')).split(/\r?\n/)

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1
    const trimmed = lines[i]!.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const pipeIdx = trimmed.indexOf('|')
    const promptText = (pipeIdx >= 0 ? trimmed.slice(0, pipeIdx) : trimmed).trim()
    const synonymsRaw = pipeIdx >= 0 ? trimmed.slice(pipeIdx + 1).trim() : ''

    if (promptText.length < 6) {
      issues.push({
        file: relName,
        line: lineNo,
        severity: 'error',
        code: 'HERD_PROMPT_SHORT',
        message: 'domanda troppo corta (minimo 6 caratteri)',
      })
      continue
    }
    if (promptText.length > 160) {
      issues.push({
        file: relName,
        line: lineNo,
        severity: 'error',
        code: 'HERD_PROMPT_LONG',
        message: 'domanda troppo lunga (massimo 160 caratteri)',
      })
      continue
    }

    const synonyms: Record<string, string> = {}
    let synError = false
    if (synonymsRaw) {
      const pairs = synonymsRaw.split(/[;,]/).map((s) => s.trim()).filter(Boolean)
      for (const pair of pairs) {
        const eqIdx = pair.indexOf('=')
        if (eqIdx <= 0 || eqIdx === pair.length - 1) {
          issues.push({
            file: relName,
            line: lineNo,
            severity: 'error',
            code: 'HERD_SYNONYM_SYNTAX',
            message: 'sinonimo non valido (usa il formato variante=canonico separati da ";")',
          })
          synError = true
          break
        }
        const alias = normalizeHerdWord(pair.slice(0, eqIdx))
        const canonical = normalizeHerdWord(pair.slice(eqIdx + 1))
        if (!alias || !canonical) {
          issues.push({
            file: relName,
            line: lineNo,
            severity: 'error',
            code: 'HERD_SYNONYM_EMPTY',
            message: 'sinonimo vuoto dopo la normalizzazione',
          })
          synError = true
          break
        }
        synonyms[alias] = canonical
      }
    }
    if (synError) continue

    const dedupeKey = `${variant}|${normalizeKey(promptText)}`
    if (seenKeys.has(dedupeKey)) {
      issues.push({
        file: relName,
        line: lineNo,
        severity: 'error',
        code: 'DUPLICATE_ENTRY',
        message: 'voce duplicata (già presente nel catalogo base o nel file personale)',
      })
      continue
    }
    seenKeys.add(dedupeKey)

    results.push({
      id: `custom-herd-${variant}-${stableIdHash([variant, promptText])}`,
      version: 1,
      language: 'it',
      reviewStatus: 'verified',
      isDemo: false,
      variant,
      promptText,
      synonyms,
    })
  }
  return results
}

export function loadCustomContentReport(options: ContentLoadOptions = {}): CustomContentReport {
  const customDir = resolveCustomContentDir(options.customContentDir)
  const emptyReport: CustomContentReport = {
    customDir,
    dirExists: false,
    price: [],
    higher: [],
    herd: [],
    takes: [],
    year: [],
    roll: [],
    sketch: [],
    age: [],
    frames: [],
    issues: [],
    counts: {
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
      errors: 0,
      warnings: 0,
    },
  }

  if (!customDir || !existsSync(customDir)) return emptyReport

  const issues: CustomContentIssue[] = []
  const mediaDir = resolve(customDir, 'media')

  // Chiavi base per blocco duplicati senza alterare il pacchetto base
  const basePriceKeys = new Set(loadBasePricePackOnly(options.contentRoot).map((q) => normalizeKey(q.itemTitle)))
  const baseHigherKeys = new Set(
    loadBaseHigherPackOnly(options.contentRoot).map((q) =>
      `${normalizeKey(q.termA)}|${normalizeKey(q.termB)}|${normalizeKey(q.metricLabel)}`,
    ),
  )
  const baseHerdKeys = new Set(
    loadBaseHerdPackOnly(options.contentRoot).map((q) => `${q.variant}|${normalizeKey(q.promptText)}`),
  )
  const baseTakesKeys = new Set(loadBaseTakesPackOnly(options.contentRoot).map((q) => normalizeKey(q.statement)))

  // 1. Takes (takes.txt)
  const takes: TakesQuestionPrivate[] = []
  const takesFile = findFirstExisting(customDir, ['takes.txt'])
  if (takesFile) {
    const lines = stripBom(readFileSync(takesFile, 'utf8')).split(/\r?\n/)
    for (let i = 0; i < lines.length; i += 1) {
      const lineNo = i + 1
      const statement = lines[i]!.trim()
      if (!statement || statement.startsWith('#')) continue
      if (statement.length < 6) {
        issues.push({
          file: 'takes.txt',
          line: lineNo,
          severity: 'error',
          code: 'TAKES_SHORT',
          message: 'affermazione troppo corta (minimo 6 caratteri)',
        })
        continue
      }
      if (statement.length > 150) {
        issues.push({
          file: 'takes.txt',
          line: lineNo,
          severity: 'error',
          code: 'TAKES_LONG',
          message: 'affermazione troppo lunga (massimo 150 caratteri)',
        })
        continue
      }
      const key = normalizeKey(statement)
      if (baseTakesKeys.has(key)) {
        issues.push({
          file: 'takes.txt',
          line: lineNo,
          severity: 'error',
          code: 'DUPLICATE_ENTRY',
          message: 'affermazione duplicata (già presente nel catalogo base o nel file personale)',
        })
        continue
      }
      baseTakesKeys.add(key)
      takes.push({
        id: `custom-takes-${stableIdHash([statement])}`,
        version: 1,
        language: 'it',
        reviewStatus: 'verified',
        isDemo: false,
        statement,
        isGuestSubmitted: false,
      })
    }
  }

  // 2. Herd (herd-gregge.txt, herd-gemello.txt)
  const herd: HerdQuestionPrivate[] = []
  const herdGreggeFile = findFirstExisting(customDir, ['herd-gregge.txt'])
  if (herdGreggeFile) {
    herd.push(...parseHerdTextFile(herdGreggeFile, 'herd-gregge.txt', 'gregge', baseHerdKeys, issues))
  }
  const herdGemelloFile = findFirstExisting(customDir, ['herd-gemello.txt'])
  if (herdGemelloFile) {
    herd.push(...parseHerdTextFile(herdGemelloFile, 'herd-gemello.txt', 'gemello', baseHerdKeys, issues))
  }

  // 3. Price (price.csv / price.tsv)
  const price: PriceQuestionPrivate[] = []
  const priceFile = findFirstExisting(customDir, ['price.csv', 'price.tsv'])
  if (priceFile) {
    const relName = basename(priceFile)
    const table = parseUtf8Table(readFileSync(priceFile, 'utf8'))
    const required = ['titolo', 'prezzo_euro', 'fonte', 'foto']
    const missingHeaders = required.filter((h) => !table.headers.includes(h))
    if (table.headers.length > 0 && missingHeaders.length > 0) {
      issues.push({
        file: relName,
        line: 1,
        severity: 'error',
        code: 'CSV_HEADERS_MISSING',
        message: `intestazioni obbligatorie mancanti: ${missingHeaders.join(', ')}`,
      })
    } else {
      for (const row of table.rows) {
        const titolo = row.values['titolo'] ?? ''
        const prezzoRaw = row.values['prezzo_euro'] ?? ''
        const fonte = row.values['fonte'] ?? ''
        const foto = row.values['foto'] ?? ''
        const destRaw = (row.values['destinazione'] ?? 'ordinary').toLowerCase()

        if (titolo.length < 3 || titolo.length > 160) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'PRICE_TITLE_INVALID',
            message: 'campo "titolo" obbligatorio (tra 3 e 160 caratteri)',
          })
          continue
        }
        const priceCents = parseEuroToCents(prezzoRaw)
        if (priceCents === null) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'PRICE_AMOUNT_INVALID',
            message: 'campo "prezzo_euro" non valido (inserisci un importo positivo in euro, es. 29,90)',
          })
          continue
        }
        if (fonte.length < 2 || fonte.length > 120) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'PRICE_SOURCE_INVALID',
            message: 'campo "fonte" obbligatorio (tra 2 e 120 caratteri)',
          })
          continue
        }
        if (destRaw !== 'ordinary' && destRaw !== 'finale' && destRaw !== 'tutorial') {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'PRICE_DEST_INVALID',
            message: 'campo "destinazione" non valido (valori ammessi: ordinary, finale, tutorial)',
          })
          continue
        }
        const mediaRes = resolveSafeCustomMedia(mediaDir, foto)
        if (!mediaRes.ok) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: mediaRes.code,
            message: mediaRes.message,
          })
          continue
        }
        const titleKey = normalizeKey(titolo)
        if (basePriceKeys.has(titleKey)) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'DUPLICATE_ENTRY',
            message: 'annuncio duplicato (titolo già presente nel catalogo base o nel file personale)',
          })
          continue
        }
        basePriceKeys.add(titleKey)

        // Le schede marcate "tutorial" non entrano nel mazzo giocabile
        if (destRaw === 'tutorial') continue

        const hash = stableIdHash([titolo, foto])
        const id = `custom-price-${hash}`
        price.push({
          id,
          version: 1,
          language: 'it',
          reviewStatus: 'verified',
          isDemo: false,
          destination: destRaw,
          itemTitle: titolo,
          assetId: id,
          assetPath: mediaRes.fullPath,
          aspectRatio: mediaRes.aspectRatio,
          currency: 'EUR',
          priceCents,
          sourceLabel: fonte,
          sourceUrl: null,
          verificationDate: 'custom',
          tags: ['custom'],
        })
      }
    }
  }

  // 4. Higher (higher.csv / higher.tsv)
  const higher: HigherQuestionPrivate[] = []
  const higherFile = findFirstExisting(customDir, ['higher.csv', 'higher.tsv'])
  if (higherFile) {
    const relName = basename(higherFile)
    const table = parseUtf8Table(readFileSync(higherFile, 'utf8'))
    const required = ['voce_a', 'valore_a', 'voce_b', 'valore_b', 'metrica', 'periodo', 'fonte']
    const missingHeaders = required.filter((h) => !table.headers.includes(h))
    if (table.headers.length > 0 && missingHeaders.length > 0) {
      issues.push({
        file: relName,
        line: 1,
        severity: 'error',
        code: 'CSV_HEADERS_MISSING',
        message: `intestazioni obbligatorie mancanti: ${missingHeaders.join(', ')}`,
      })
    } else {
      for (const row of table.rows) {
        const termA = row.values['voce_a'] ?? ''
        const termB = row.values['voce_b'] ?? ''
        const metricLabel = row.values['metrica'] ?? ''
        const periodLabel = row.values['periodo'] ?? ''
        const sourceLabel = row.values['fonte'] ?? ''
        const valA = parseNonNegativeNumber(row.values['valore_a'] ?? '')
        const valB = parseNonNegativeNumber(row.values['valore_b'] ?? '')
        const fotoA = row.values['foto_a'] ?? ''
        const fotoB = row.values['foto_b'] ?? ''

        if (!termA || !termB || !metricLabel || !periodLabel || !sourceLabel) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'HIGHER_FIELD_MISSING',
            message: 'campi obbligatori mancanti (voce_a, voce_b, metrica, periodo, fonte)',
          })
          continue
        }
        if (valA === null || valB === null) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'HIGHER_VALUE_INVALID',
            message: 'valore_a e valore_b devono essere numeri maggiori o uguali a 0',
          })
          continue
        }
        if (valA === valB) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'HIGHER_TIE',
            message: 'pareggio vietato: valore_a e valore_b devono essere diversi',
          })
          continue
        }

        let assetPathA: string | null = null
        let assetPathB: string | null = null
        if (fotoA) {
          const resA = resolveSafeCustomMedia(mediaDir, fotoA)
          if (!resA.ok) {
            issues.push({ file: relName, line: row.line, severity: 'error', code: resA.code, message: `foto_a: ${resA.message}` })
            continue
          }
          assetPathA = resA.fullPath
        }
        if (fotoB) {
          const resB = resolveSafeCustomMedia(mediaDir, fotoB)
          if (!resB.ok) {
            issues.push({ file: relName, line: row.line, severity: 'error', code: resB.code, message: `foto_b: ${resB.message}` })
            continue
          }
          assetPathB = resB.fullPath
        }

        const dedupeKey = `${normalizeKey(termA)}|${normalizeKey(termB)}|${normalizeKey(metricLabel)}`
        if (baseHigherKeys.has(dedupeKey)) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'DUPLICATE_ENTRY',
            message: 'confronto duplicato (già presente nel catalogo base o nel file personale)',
          })
          continue
        }
        baseHigherKeys.add(dedupeKey)

        const id = `custom-higher-${stableIdHash([termA, termB, metricLabel])}`
        higher.push({
          id,
          version: 1,
          language: 'it',
          reviewStatus: 'verified',
          isDemo: false,
          termA,
          valueA: valA,
          termB,
          valueB: valB,
          metricLabel,
          periodLabel,
          sourceLabel,
          verificationDate: 'custom',
          assetIdA: assetPathA ? `${id}-a` : null,
          assetPathA,
          assetIdB: assetPathB ? `${id}-b` : null,
          assetPathB,
        })
      }
    }
  }

  // 5. Year (year.csv / year.tsv — pronto per T08-A)
  const year: CustomYearEntry[] = []
  const yearFile = findFirstExisting(customDir, ['year.csv', 'year.tsv'])
  if (yearFile) {
    const relName = basename(yearFile)
    const table = parseUtf8Table(readFileSync(yearFile, 'utf8'))
    const required = ['evento', 'anno', 'fonte']
    const missingHeaders = required.filter((h) => !table.headers.includes(h))
    if (table.headers.length > 0 && missingHeaders.length > 0) {
      issues.push({
        file: relName,
        line: 1,
        severity: 'error',
        code: 'CSV_HEADERS_MISSING',
        message: `intestazioni obbligatorie mancanti: ${missingHeaders.join(', ')}`,
      })
    } else {
      const seenYear = new Set<string>()
      for (const row of table.rows) {
        const event = row.values['evento'] ?? ''
        const annoRaw = row.values['anno'] ?? ''
        const sourceLabel = row.values['fonte'] ?? ''
        const category = row.values['categoria'] || 'Generale'
        const foto = row.values['foto'] ?? ''

        if (event.length < 4 || event.length > 180) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'YEAR_EVENT_INVALID',
            message: 'campo "evento" obbligatorio (tra 4 e 180 caratteri)',
          })
          continue
        }
        const parsedYear = Number.parseInt(annoRaw, 10)
        if (!/^\d{4}$/.test(annoRaw.trim()) || !Number.isInteger(parsedYear) || parsedYear < 1800 || parsedYear > 2026) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'YEAR_VALUE_INVALID',
            message: 'campo "anno" non valido (inserisci un anno a 4 cifre tra 1800 e 2026)',
          })
          continue
        }
        if (sourceLabel.length < 2) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'YEAR_SOURCE_INVALID',
            message: 'campo "fonte" obbligatorio',
          })
          continue
        }
        let assetPath: string | null = null
        if (foto) {
          const mediaRes = resolveSafeCustomMedia(mediaDir, foto)
          if (!mediaRes.ok) {
            issues.push({ file: relName, line: row.line, severity: 'error', code: mediaRes.code, message: mediaRes.message })
            continue
          }
          assetPath = mediaRes.fullPath
        }
        const key = normalizeKey(event)
        if (seenYear.has(key)) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'DUPLICATE_ENTRY',
            message: 'evento duplicato nel file personale',
          })
          continue
        }
        seenYear.add(key)
        const id = `custom-year-${stableIdHash([event])}`
        year.push({
          id,
          event,
          year: parsedYear,
          category,
          sourceLabel,
          assetId: assetPath ? id : null,
          assetPath,
        })
      }
    }
  }

  // 6. Roll (roll.txt — pronto per T08-B)
  const roll: CustomRollEntry[] = []
  const rollFile = findFirstExisting(customDir, ['roll.txt'])
  if (rollFile) {
    const seenRoll = new Set<string>()
    const lines = stripBom(readFileSync(rollFile, 'utf8')).split(/\r?\n/)
    for (let i = 0; i < lines.length; i += 1) {
      const lineNo = i + 1
      const promptText = lines[i]!.trim()
      if (!promptText || promptText.startsWith('#')) continue
      if (promptText.length < 6 || promptText.length > 180) {
        issues.push({
          file: 'roll.txt',
          line: lineNo,
          severity: 'error',
          code: 'ROLL_PROMPT_INVALID',
          message: 'tema Rullino non valido (tra 6 e 180 caratteri)',
        })
        continue
      }
      const key = normalizeKey(promptText)
      if (seenRoll.has(key)) {
        issues.push({
          file: 'roll.txt',
          line: lineNo,
          severity: 'error',
          code: 'DUPLICATE_ENTRY',
          message: 'tema Rullino duplicato',
        })
        continue
      }
      seenRoll.add(key)
      roll.push({
        id: `custom-roll-${stableIdHash([promptText])}`,
        promptText,
      })
    }
  }

  // 7. Sketch (sketch/*.txt — pronto per T08-C)
  const sketch: CustomSketchEntry[] = []
  const sketchDir = resolve(customDir, 'sketch')
  if (existsSync(sketchDir) && statSync(sketchDir).isDirectory()) {
    const files = readdirSync(sketchDir)
      .filter((f) => f.toLowerCase().endsWith('.txt') && !f.toUpperCase().startsWith('LEGGIMI'))
      .sort()
    for (const fname of files) {
      const category = basename(fname, extname(fname)).trim()
      const catSlug = normalizeKey(category).replace(/[^a-z0-9]+/g, '-')
      const relName = `sketch/${fname}`
      const seenWords = new Set<string>()
      const lines = stripBom(readFileSync(resolve(sketchDir, fname), 'utf8')).split(/\r?\n/)
      for (let i = 0; i < lines.length; i += 1) {
        const lineNo = i + 1
        const word = lines[i]!.trim()
        if (!word || word.startsWith('#')) continue
        if (word.length < 2 || word.length > 60) {
          issues.push({
            file: relName,
            line: lineNo,
            severity: 'error',
            code: 'SKETCH_WORD_INVALID',
            message: 'parola disegno non valida (tra 2 e 60 caratteri)',
          })
          continue
        }
        const key = normalizeKey(word)
        if (seenWords.has(key)) {
          issues.push({
            file: relName,
            line: lineNo,
            severity: 'error',
            code: 'DUPLICATE_ENTRY',
            message: 'parola duplicata nella categoria',
          })
          continue
        }
        seenWords.add(key)
        sketch.push({
          id: `custom-sketch-${catSlug}-${stableIdHash([category, word])}`,
          category,
          word,
        })
      }
    }
  }

  // 8. Age (age.csv / age.tsv — T08-D, verifica rigorosa YYYY-MM-DD + foto in media/)
  const age: AgeQuestionPrivate[] = []
  const ageFile = findFirstExisting(customDir, ['age.csv', 'age.tsv'])
  if (ageFile) {
    const relName = basename(ageFile)
    const table = parseUtf8Table(readFileSync(ageFile, 'utf8'))
    const required = ['nome', 'data_nascita', 'data_foto', 'indizio', 'fonte', 'foto']
    const missingHeaders = required.filter((h) => !table.headers.includes(h))
    if (table.headers.length > 0 && missingHeaders.length > 0) {
      issues.push({
        file: relName,
        line: 1,
        severity: 'error',
        code: 'CSV_HEADERS_MISSING',
        message: `intestazioni obbligatorie mancanti: ${missingHeaders.join(', ')}`,
      })
    } else {
      const baseAgeKeys = new Set(
        loadAgePack(options.contentRoot).map((q) => `${normalizeKey(q.personName)}|${normalizeKey(q.photoDate)}`),
      )
      const seenAge = new Set<string>()
      for (const row of table.rows) {
        const personName = row.values['nome'] ?? ''
        const birthDate = (row.values['data_nascita'] ?? '').trim()
        const photoDate = (row.values['data_foto'] ?? '').trim()
        const clue = row.values['indizio'] ?? ''
        const sourceLabel = row.values['fonte'] ?? ''
        const foto = row.values['foto'] ?? ''

        if (personName.length < 2 || personName.length > 120) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'AGE_NAME_INVALID',
            message: 'campo "nome" obbligatorio (tra 2 e 120 caratteri)',
          })
          continue
        }
        const computedAge = calculateAgeAtDate(birthDate, photoDate)
        if (computedAge === null) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'AGE_DATES_INVALID',
            message: 'data_nascita e data_foto devono essere date reali YYYY-MM-DD coerenti',
          })
          continue
        }
        if (clue.length < 4 || clue.length > 200 || sourceLabel.length < 2 || sourceLabel.length > 160) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'AGE_FIELDS_INVALID',
            message: 'campi "indizio" e "fonte" obbligatori',
          })
          continue
        }
        const mediaRes = resolveSafeCustomMedia(mediaDir, foto)
        if (!mediaRes.ok) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: mediaRes.code,
            message: mediaRes.message,
          })
          continue
        }
        const baseKey = `${normalizeKey(personName)}|${normalizeKey(photoDate)}`
        const fileKey = `${normalizeKey(personName)}|${normalizeKey(foto)}`
        if (baseAgeKeys.has(baseKey) || seenAge.has(fileKey) || seenAge.has(baseKey)) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'DUPLICATE_ENTRY',
            message: 'ritratto duplicato (già presente nel catalogo base o nel file personale)',
          })
          continue
        }
        seenAge.add(fileKey)
        seenAge.add(baseKey)

        const id = `custom-age-${stableIdHash([personName, birthDate, photoDate, foto])}`
        age.push({
          id,
          version: 1,
          language: 'it',
          reviewStatus: 'verified',
          isDemo: false,
          personName,
          birthDate,
          photoDate,
          ageAtPhoto: computedAge,
          assetId: id,
          assetPath: mediaRes.fullPath,
          clue,
          sourceUrl: sourceLabel,
          license: 'Personale',
        })
      }
    }
  }

  // 9. Frames (frames.csv / frames.tsv — T08-E, 3 foto ordinate obbligatorie in media/)
  const frames: FramesQuestionPrivate[] = []
  const framesFile = findFirstExisting(customDir, ['frames.csv', 'frames.tsv'])
  if (framesFile) {
    const relName = basename(framesFile)
    const table = parseUtf8Table(readFileSync(framesFile, 'utf8'))
    const required = ['titolo', 'categoria', 'foto_1', 'foto_2', 'foto_3', 'fonte']
    const missingHeaders = required.filter((h) => !table.headers.includes(h))
    if (table.headers.length > 0 && missingHeaders.length > 0) {
      issues.push({
        file: relName,
        line: 1,
        severity: 'error',
        code: 'CSV_HEADERS_MISSING',
        message: `intestazioni obbligatorie mancanti: ${missingHeaders.join(', ')}`,
      })
    } else {
      const baseFrameKeys = new Set(loadFramesPack(options.contentRoot).map((q) => normalizeKey(q.title)))
      const seenFrames = new Set<string>()
      for (const row of table.rows) {
        const title = row.values['titolo'] ?? ''
        const category = row.values['categoria'] ?? ''
        const variantsRaw = row.values['varianti'] ?? ''
        const sourceLabel = row.values['fonte'] ?? ''
        const foto1 = row.values['foto_1'] ?? ''
        const foto2 = row.values['foto_2'] ?? ''
        const foto3 = row.values['foto_3'] ?? ''

        if (title.length < 2 || title.length > 120 || category.length < 2 || sourceLabel.length < 2) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'FRAMES_FIELDS_INVALID',
            message: 'campi "titolo", "categoria" e "fonte" obbligatori',
          })
          continue
        }

        const resolvedPaths: string[] = []
        let mediaErr = false
        for (const [col, fname] of [
          ['foto_1', foto1],
          ['foto_2', foto2],
          ['foto_3', foto3],
        ] as const) {
          const mediaRes = resolveSafeCustomMedia(mediaDir, fname)
          if (!mediaRes.ok) {
            issues.push({
              file: relName,
              line: row.line,
              severity: 'error',
              code: mediaRes.code,
              message: `${col}: ${mediaRes.message}`,
            })
            mediaErr = true
            break
          }
          resolvedPaths.push(mediaRes.fullPath)
        }
        if (mediaErr) continue

        const key = normalizeKey(title)
        if (baseFrameKeys.has(key) || seenFrames.has(key)) {
          issues.push({
            file: relName,
            line: row.line,
            severity: 'error',
            code: 'DUPLICATE_ENTRY',
            message: 'opera duplicata (già presente nel catalogo base o nel file personale)',
          })
          continue
        }
        seenFrames.add(key)

        const aliases = variantsRaw
          .split(';')
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
        const id = `custom-frames-${stableIdHash([title, foto1, foto2, foto3])}`
        frames.push({
          id,
          version: 1,
          language: 'it',
          reviewStatus: 'verified',
          isDemo: false,
          title,
          year: null,
          category,
          aliases: [title, ...aliases],
          assetIds: [`${id}-1`, `${id}-2`, `${id}-3`],
          assetPaths: resolvedPaths,
          sourceUrl: sourceLabel,
          license: 'Personale',
        })
      }
    }
  }

  const herdGregge = herd.filter((h) => h.variant === 'gregge').length
  const herdGemello = herd.filter((h) => h.variant === 'gemello').length
  const errors = issues.filter((i) => i.severity === 'error').length
  const warnings = issues.filter((i) => i.severity === 'warning').length

  return {
    customDir,
    dirExists: true,
    price,
    higher,
    herd,
    takes,
    year,
    roll,
    sketch,
    age,
    frames,
    issues,
    counts: {
      price: price.length,
      higher: higher.length,
      herdGregge,
      herdGemello,
      takes: takes.length,
      year: year.length,
      roll: roll.length,
      sketch: sketch.length,
      age: age.length,
      frames: frames.length,
      errors,
      warnings,
    },
  }
}

export function loadRealPricePack(options: ContentLoadOptions = {}): PriceQuestionPrivate[] {
  const base = loadBasePricePackOnly(options.contentRoot)
  const custom = loadCustomContentReport(options).price
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealHigherPack(options: ContentLoadOptions = {}): HigherQuestionPrivate[] {
  const base = loadBaseHigherPackOnly(options.contentRoot)
  const custom = loadCustomContentReport(options).higher
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealHerdPack(options: ContentLoadOptions = {}): HerdQuestionPrivate[] {
  const base = loadBaseHerdPackOnly(options.contentRoot)
  const custom = loadCustomContentReport(options).herd
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealTakesPack(options: ContentLoadOptions = {}): TakesQuestionPrivate[] {
  const base = loadBaseTakesPackOnly(options.contentRoot)
  const custom = loadCustomContentReport(options).takes
  return custom.length > 0 ? [...base, ...custom] : base
}

export interface RawSongPackEntry {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  clipId: string
  filename: string
  title: string
  artist: string
  aliases: string[]
  category?: string
  era?: string
  difficulty?: string
  suggestedCut?: string
}

const SUPPORTED_SONG_EXTS = ['.mp3', '.wav', '.m4a', '.ogg'] as const

function resolveSongAudioFile(mediaDir: string, entry: RawSongPackEntry): string {
  const candidates: string[] = []
  if (entry.filename) {
    candidates.push(resolve(mediaDir, entry.filename))
  }
  for (const ext of SUPPORTED_SONG_EXTS) {
    candidates.push(resolve(mediaDir, `${entry.clipId}${ext}`))
  }
  for (const filePath of candidates) {
    if (existsSync(filePath)) {
      try {
        if (statSync(filePath).size > 0) return filePath
      } catch {
        // ignore unreadable file
      }
    }
  }
  return ''
}

export function loadRawSongCatalog(customContentRoot?: string): RawSongPackEntry[] {
  const contentRoot = resolveContentRoot(customContentRoot)
  const packFile = resolve(contentRoot, 'song/pack.json')
  if (!existsSync(packFile)) return []
  try {
    const raw = JSON.parse(readFileSync(packFile, 'utf8')) as RawSongPackEntry[]
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function loadRealSongPack(customContentRoot?: string): SongQuestionPrivate[] {
  const contentRoot = resolveContentRoot(customContentRoot)
  const raw = loadRawSongCatalog(contentRoot)
  if (raw.length === 0) return []

  const mediaDir = resolve(contentRoot, 'song/media')
  const mapped: SongQuestionPrivate[] = raw.map((entry) => ({
    id: entry.id,
    version: entry.version ?? 1,
    language: 'it',
    reviewStatus: entry.reviewStatus ?? 'verified',
    isDemo: Boolean(entry.isDemo),
    clipId: entry.clipId,
    audioPath: resolveSongAudioFile(mediaDir, entry),
    title: entry.title,
    artist: entry.artist,
    aliases: Array.isArray(entry.aliases) ? entry.aliases : [],
  }))

  return filterAvailableSongQuestions(mapped)
}

export function loadRealYearPack(options: ContentLoadOptions = {}): YearQuestionPrivate[] {
  const base = loadYearPack(options.contentRoot)
  const custom = loadCustomContentReport(options).year.map<YearQuestionPrivate>((y) => ({
    id: y.id,
    version: 1,
    language: 'it',
    reviewStatus: 'verified',
    isDemo: false,
    event: y.event,
    year: y.year,
    category: y.category,
    sourceLabel: y.sourceLabel,
    assetId: y.assetId,
    assetPath: y.assetPath,
  }))
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealRollPack(options: ContentLoadOptions = {}): RollQuestionPrivate[] {
  const base = loadRollPack(options.contentRoot)
  const custom = loadCustomContentReport(options).roll.map<RollQuestionPrivate>((r) => ({
    id: r.id,
    version: 1,
    language: 'it',
    reviewStatus: 'verified',
    isDemo: false,
    prompt: r.promptText,
    category: 'Personale',
  }))
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealSketchPack(options: ContentLoadOptions = {}): SketchQuestionPrivate[] {
  const base = loadSketchPack(options.contentRoot)
  const custom = loadCustomContentReport(options).sketch.map<SketchQuestionPrivate>((s) => ({
    id: s.id,
    version: 1,
    language: 'it',
    reviewStatus: 'verified',
    isDemo: false,
    category: s.category,
    word: s.word,
  }))
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealAgePack(options: ContentLoadOptions = {}): AgeQuestionPrivate[] {
  const base = loadAgePack(options.contentRoot)
  const custom = loadCustomContentReport(options).age
  return custom.length > 0 ? [...base, ...custom] : base
}

export function loadRealFramesPack(options: ContentLoadOptions = {}): FramesQuestionPrivate[] {
  const base = loadFramesPack(options.contentRoot)
  const custom = loadCustomContentReport(options).frames
  return custom.length > 0 ? [...base, ...custom] : base
}

export function createRealContentProviders(options: ContentLoadOptions = {}): ContentProviders {
  return {
    price: () => shuffleArray(loadRealPricePack(options)),
    higher: () => shuffleArray(loadRealHigherPack(options)),
    herd: () => shuffleArray(loadRealHerdPack(options)),
    takes: () => shuffleArray(loadRealTakesPack(options)),
    song: () => shuffleArray(loadRealSongPack(options.contentRoot)),
    year: () => shuffleArray(loadRealYearPack(options)),
    roll: () => shuffleArray(loadRealRollPack(options)),
    sketch: () => shuffleArray(loadRealSketchPack(options)),
    age: () => shuffleArray(loadRealAgePack(options)),
    frames: () => shuffleArray(loadRealFramesPack(options)),
  }
}
