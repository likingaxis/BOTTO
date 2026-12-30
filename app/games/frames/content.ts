import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { FramesQuestionPrivate } from './server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function resolveFramesDir(contentRootOverride?: string): string {
  if (contentRootOverride) {
    return resolve(contentRootOverride, 'frames')
  }
  const candidates = [
    resolve(__dirname, '../../content/frames'),
    resolve(__dirname, '../../../../content/frames'),
  ]
  for (const dir of candidates) {
    if (existsSync(dir)) return dir
  }
  return candidates[0]!
}

interface RawFramesPackFile {
  demo?: RawFramesEntry[]
  items?: RawFramesEntry[]
}

interface RawFramesEntry {
  id: string
  title: string
  year?: number
  category?: string
  aliases?: string[]
  frames: string[]
  sourceUrl?: string
  license?: string
  isDemo?: boolean
}

function mapAndValidateFramesEntry(
  raw: RawFramesEntry,
  mediaDir: string,
  forceDemo: boolean,
): FramesQuestionPrivate | null {
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null
  if (!Array.isArray(raw.frames) || raw.frames.length !== 3) return null

  const assetIds: string[] = []
  const assetPaths: string[] = []
  for (let i = 0; i < 3; i += 1) {
    const f = raw.frames[i]
    if (typeof f !== 'string' || !f.trim()) return null
    const fname = basename(f.trim())
    const full = resolve(mediaDir, fname)
    // Se manca anche un solo file, scarta l'intera tripletta!
    if (!existsSync(full)) return null
    try {
      if (statSync(full).size <= 0) return null
    } catch {
      return null
    }
    assetIds.push(`${raw.id.trim()}-${i + 1}`)
    assetPaths.push(full)
  }

  return {
    id: raw.id.trim(),
    version: 1,
    language: 'it',
    reviewStatus: forceDemo || raw.isDemo ? 'demo' : 'verified',
    isDemo: forceDemo || Boolean(raw.isDemo),
    title: raw.title.trim(),
    year: typeof raw.year === 'number' && Number.isInteger(raw.year) ? raw.year : null,
    category: (raw.category ?? 'Cinema').trim(),
    aliases: Array.isArray(raw.aliases) ? raw.aliases.filter((a): a is string => typeof a === 'string') : [],
    assetIds,
    assetPaths,
    sourceUrl: (raw.sourceUrl ?? '').trim(),
    license: (raw.license ?? 'PD').trim(),
  }
}

export function loadDemoFramesQuestions(contentRootOverride?: string): FramesQuestionPrivate[] {
  const framesDir = resolveFramesDir(contentRootOverride)
  const packFile = resolve(framesDir, 'pack.json')
  const mediaDir = resolve(framesDir, 'media')
  if (!existsSync(packFile)) return []
  try {
    const parsed = JSON.parse(readFileSync(packFile, 'utf8')) as RawFramesPackFile
    return (parsed.demo ?? [])
      .map((e) => mapAndValidateFramesEntry(e, mediaDir, true))
      .filter((e): e is FramesQuestionPrivate => e !== null)
  } catch {
    return []
  }
}

export function loadFramesPack(contentRootOverride?: string): FramesQuestionPrivate[] {
  const framesDir = resolveFramesDir(contentRootOverride)
  const packFile = resolve(framesDir, 'pack.json')
  const mediaDir = resolve(framesDir, 'media')
  if (!existsSync(packFile)) return []
  try {
    const parsed = JSON.parse(readFileSync(packFile, 'utf8')) as RawFramesPackFile
    const seen = new Set<string>()
    const result: FramesQuestionPrivate[] = []
    for (const raw of parsed.items ?? []) {
      if (raw.isDemo) continue
      const mapped = mapAndValidateFramesEntry(raw, mediaDir, false)
      if (!mapped || seen.has(mapped.id)) continue
      seen.add(mapped.id)
      result.push(mapped)
    }
    return result
  } catch {
    return []
  }
}
