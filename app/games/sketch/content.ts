import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SketchQuestionPrivate } from './server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function resolveSketchPackFile(contentRootOverride?: string): string {
  if (contentRootOverride) {
    return resolve(contentRootOverride, 'sketch/pack.json')
  }
  const candidates = [
    resolve(__dirname, '../../content/sketch/pack.json'),
    resolve(__dirname, '../../../../content/sketch/pack.json'),
  ]
  for (const p of candidates) {
    if (existsSync(p)) return p
  }
  return candidates[0]!
}

interface RawSketchCategory {
  id: string
  name: string
  words: string[]
}

interface RawSketchPackFile {
  demo?: {
    category: string
    word: string
    isDemo?: boolean
  }
  categories?: RawSketchCategory[]
}

export function loadDemoSketchQuestions(contentRootOverride?: string): SketchQuestionPrivate[] {
  const file = resolveSketchPackFile(contentRootOverride)
  if (existsSync(file)) {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as RawSketchPackFile
      if (parsed.demo && parsed.demo.category && parsed.demo.word) {
        return [
          {
            id: 'sketch-demo-01',
            version: 1,
            language: 'it',
            reviewStatus: 'demo',
            isDemo: true,
            category: parsed.demo.category.trim(),
            word: parsed.demo.word.trim(),
          },
        ]
      }
    } catch {
      // fallback below
    }
  }
  return [
    {
      id: 'sketch-demo-fallback',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      category: 'Demo',
      word: 'Cappello da festa',
    },
  ]
}

export function loadSketchPack(contentRootOverride?: string): SketchQuestionPrivate[] {
  const file = resolveSketchPackFile(contentRootOverride)
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as RawSketchPackFile
    const result: SketchQuestionPrivate[] = []
    const seen = new Set<string>()
    for (const cat of parsed.categories ?? []) {
      if (!cat || typeof cat.name !== 'string' || !Array.isArray(cat.words)) continue
      const catId = (cat.id || cat.name).trim()
      const catName = cat.name.trim()
      let idx = 1
      for (const rawWord of cat.words) {
        if (typeof rawWord !== 'string') continue
        const word = rawWord.trim()
        if (word.length < 2) continue
        const dedupeKey = `${catName.toLowerCase()}|${word.toLowerCase()}`
        if (seen.has(dedupeKey)) continue
        seen.add(dedupeKey)
        result.push({
          id: `sketch-${catId}-${String(idx++).padStart(2, '0')}`,
          version: 1,
          language: 'it',
          reviewStatus: 'verified',
          isDemo: false,
          category: catName,
          word,
        })
      }
    }
    return result
  } catch {
    return []
  }
}
