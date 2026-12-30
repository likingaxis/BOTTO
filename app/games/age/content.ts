import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { calculateAgeAtDate } from './public.js'
import type { AgeQuestionPrivate } from './server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function resolveAgeDir(contentRootOverride?: string): string {
  if (contentRootOverride) {
    return resolve(contentRootOverride, 'age')
  }
  const candidates = [
    resolve(__dirname, '../../content/age'),
    resolve(__dirname, '../../../../content/age'),
  ]
  for (const dir of candidates) {
    if (existsSync(dir)) return dir
  }
  return candidates[0]!
}

interface RawAgePackFile {
  demo?: RawAgeEntry[]
  items?: RawAgeEntry[]
}

interface RawAgeEntry {
  id: string
  personName: string
  birthDate: string
  photoDate: string
  ageAtPhoto?: number
  imageFile: string
  clue: string
  sourceUrl?: string
  license?: string
  isDemo?: boolean
}

function mapAndValidateAgeEntry(raw: RawAgeEntry, mediaDir: string, forceDemo: boolean): AgeQuestionPrivate | null {
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.personName !== 'string' || !raw.personName.trim()) return null
  if (typeof raw.clue !== 'string' || !raw.clue.trim()) return null
  if (typeof raw.imageFile !== 'string' || !raw.imageFile.trim()) return null

  const computedAge = calculateAgeAtDate(String(raw.birthDate ?? ''), String(raw.photoDate ?? ''))
  if (computedAge === null) return null
  // Esclude scatti con età incoerente rispetto alle date dichiarate
  if (typeof raw.ageAtPhoto === 'number' && raw.ageAtPhoto !== computedAge) return null

  const fname = basename(raw.imageFile.trim())
  const assetPath = resolve(mediaDir, fname)
  if (!existsSync(assetPath)) return null
  try {
    if (statSync(assetPath).size <= 0) return null
  } catch {
    return null
  }

  return {
    id: raw.id.trim(),
    version: 1,
    language: 'it',
    reviewStatus: forceDemo || raw.isDemo ? 'demo' : 'verified',
    isDemo: forceDemo || Boolean(raw.isDemo),
    personName: raw.personName.trim(),
    birthDate: raw.birthDate.trim(),
    photoDate: raw.photoDate.trim(),
    ageAtPhoto: computedAge,
    assetId: raw.id.trim(),
    assetPath,
    clue: raw.clue.trim(),
    sourceUrl: (raw.sourceUrl ?? '').trim(),
    license: (raw.license ?? 'CC').trim(),
  }
}

export function loadDemoAgeQuestions(contentRootOverride?: string): AgeQuestionPrivate[] {
  const ageDir = resolveAgeDir(contentRootOverride)
  const packFile = resolve(ageDir, 'pack.json')
  const mediaDir = resolve(ageDir, 'media')
  if (!existsSync(packFile)) return []
  try {
    const parsed = JSON.parse(readFileSync(packFile, 'utf8')) as RawAgePackFile
    return (parsed.demo ?? [])
      .map((e) => mapAndValidateAgeEntry(e, mediaDir, true))
      .filter((e): e is AgeQuestionPrivate => e !== null)
  } catch {
    return []
  }
}

export function loadAgePack(contentRootOverride?: string): AgeQuestionPrivate[] {
  const ageDir = resolveAgeDir(contentRootOverride)
  const packFile = resolve(ageDir, 'pack.json')
  const mediaDir = resolve(ageDir, 'media')
  if (!existsSync(packFile)) return []
  try {
    const parsed = JSON.parse(readFileSync(packFile, 'utf8')) as RawAgePackFile
    const seen = new Set<string>()
    const result: AgeQuestionPrivate[] = []
    for (const raw of parsed.items ?? []) {
      if (raw.isDemo) continue
      const mapped = mapAndValidateAgeEntry(raw, mediaDir, false)
      if (!mapped || seen.has(mapped.id)) continue
      seen.add(mapped.id)
      result.push(mapped)
    }
    return result
  } catch {
    return []
  }
}
