import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { YEAR_MAX_VALUE, YEAR_MIN_VALUE } from './public.js'
import type { YearQuestionPrivate } from './server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function resolveYearPackFile(contentRootOverride?: string): string {
  if (contentRootOverride) {
    return resolve(contentRootOverride, 'year/pack.json')
  }
  const candidates = [
    resolve(__dirname, '../../content/year/pack.json'),
    resolve(__dirname, '../../../../content/year/pack.json'),
  ]
  for (const p of candidates) {
    if (existsSync(p)) return p
  }
  return candidates[0]!
}

interface RawYearPackFile {
  demo?: RawYearEntry[]
  items?: RawYearEntry[]
}

interface RawYearEntry {
  id: string
  event: string
  year: number
  category?: string
  sourceLabel?: string
  verificationNote?: string
  assetId?: string | null
  assetPath?: string | null
  isDemo?: boolean
}

function mapEntry(raw: RawYearEntry, forceDemo: boolean): YearQuestionPrivate | null {
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.event !== 'string' || raw.event.trim().length < 4) return null
  if (!Number.isInteger(raw.year) || raw.year < YEAR_MIN_VALUE || raw.year > YEAR_MAX_VALUE) return null
  return {
    id: raw.id.trim(),
    version: 1,
    language: 'it',
    reviewStatus: forceDemo || raw.isDemo ? 'demo' : 'verified',
    isDemo: forceDemo || Boolean(raw.isDemo),
    event: raw.event.trim(),
    year: raw.year,
    category: (raw.category ?? 'Generale').trim(),
    sourceLabel: (raw.sourceLabel ?? 'Fonte verificata').trim(),
    assetId: typeof raw.assetId === 'string' && raw.assetId ? raw.assetId : null,
    assetPath: typeof raw.assetPath === 'string' && raw.assetPath ? raw.assetPath : null,
  }
}

export function loadDemoYearQuestions(contentRootOverride?: string): YearQuestionPrivate[] {
  const file = resolveYearPackFile(contentRootOverride)
  if (existsSync(file)) {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as RawYearPackFile
      const demos = (parsed.demo ?? [])
        .map((e) => mapEntry(e, true))
        .filter((e): e is YearQuestionPrivate => e !== null)
      if (demos.length > 0) return demos
    } catch {
      // fallback below
    }
  }
  return [
    {
      id: 'year-demo-fallback',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      event: 'Prima trasmissione fittizia dello sbarco lunare di Fantaville in TV',
      year: 2005,
      category: 'Demo',
      sourceLabel: 'Evento dimostrativo BOTTO!',
      assetId: null,
      assetPath: null,
    },
  ]
}

export function loadYearPack(contentRootOverride?: string): YearQuestionPrivate[] {
  const file = resolveYearPackFile(contentRootOverride)
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as RawYearPackFile
    const seen = new Set<string>()
    const result: YearQuestionPrivate[] = []
    for (const raw of parsed.items ?? []) {
      if (raw.isDemo) continue
      const mapped = mapEntry(raw, false)
      if (!mapped || seen.has(mapped.id)) continue
      seen.add(mapped.id)
      result.push(mapped)
    }
    return result
  } catch {
    return []
  }
}
