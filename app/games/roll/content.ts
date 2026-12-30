import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RollQuestionPrivate } from './server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function resolveRollPackFile(contentRootOverride?: string): string {
  if (contentRootOverride) {
    return resolve(contentRootOverride, 'roll/pack.json')
  }
  const candidates = [
    resolve(__dirname, '../../content/roll/pack.json'),
    resolve(__dirname, '../../../../content/roll/pack.json'),
  ]
  for (const p of candidates) {
    if (existsSync(p)) return p
  }
  return candidates[0]!
}

interface RawRollPackFile {
  demo?: RawRollEntry[]
  items?: RawRollEntry[]
}

interface RawRollEntry {
  id: string
  prompt: string
  category?: string
  isDemo?: boolean
}

function mapEntry(raw: RawRollEntry, forceDemo: boolean): RollQuestionPrivate | null {
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.prompt !== 'string' || raw.prompt.trim().length < 6) return null
  return {
    id: raw.id.trim(),
    version: 1,
    language: 'it',
    reviewStatus: forceDemo || raw.isDemo ? 'demo' : 'verified',
    isDemo: forceDemo || Boolean(raw.isDemo),
    prompt: raw.prompt.trim(),
    category: (raw.category ?? 'Generale').trim(),
  }
}

export function loadDemoRollQuestions(contentRootOverride?: string): RollQuestionPrivate[] {
  const file = resolveRollPackFile(contentRootOverride)
  if (existsSync(file)) {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as RawRollPackFile
      const demos = (parsed.demo ?? [])
        .map((e) => mapEntry(e, true))
        .filter((e): e is RollQuestionPrivate => e !== null)
      if (demos.length > 0) return demos
    } catch {
      // fallback below
    }
  }
  return [
    {
      id: 'roll-demo-fallback',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      prompt: 'Una foto dimostrativa di una colazione esagerata',
      category: 'Demo',
    },
  ]
}

export function loadRollPack(contentRootOverride?: string): RollQuestionPrivate[] {
  const file = resolveRollPackFile(contentRootOverride)
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as RawRollPackFile
    const seen = new Set<string>()
    const result: RollQuestionPrivate[] = []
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
