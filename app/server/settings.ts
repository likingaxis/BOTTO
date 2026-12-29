import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { z } from 'zod'
import { IntermezzoVariantSchema, PartyLengthSchema, PlayableIdSchema } from '../shared/schemas.js'

const ALL_PARTY_GAMES = ['higher', 'price', 'takes', 'herd', 'hues', 'song', 'cups'] as const

export const SettingsSchema = z.object({
  audio: z.object({
    voice: z.number().int().min(0).max(100),
    music: z.number().int().min(0).max(100),
    fx: z.number().int().min(0).max(100),
    quiz: z.number().int().min(0).max(100),
  }),
  screen: z.object({
    quality: z.enum(['auto', 'high', 'medium', 'essential']),
    reducedMotion: z.boolean(),
  }),
  party: z.object({
    jokes: z.boolean(),
    intermezzo: IntermezzoVariantSchema,
    comebackBonus: z.boolean(),
    questionsPerRound: z.number().int().min(1).max(6).default(4),
    enabledGames: z.array(PlayableIdSchema).min(1).default([...ALL_PARTY_GAMES]),
    partyLength: PartyLengthSchema.default('short'),
  }),
})

export type BottoSettings = z.infer<typeof SettingsSchema>

export const DEFAULT_SETTINGS: BottoSettings = {
  audio: {
    voice: 90,
    music: 35,
    fx: 60,
    quiz: 80,
  },
  screen: {
    quality: 'auto',
    reducedMotion: false,
  },
  party: {
    jokes: true,
    intermezzo: 'bandSlot',
    comebackBonus: true,
    questionsPerRound: 4,
    enabledGames: [...ALL_PARTY_GAMES],
    partyLength: 'short',
  },
}

/**
 * Gestisce le impostazioni locali del PC su file JSON separato dal database partita SQLite.
 */
export class SettingsStore {
  private readonly filePath: string
  private current: BottoSettings

  constructor(filePath: string) {
    this.filePath = filePath
    this.current = this.loadFromDisk()
  }

  private loadFromDisk(): BottoSettings {
    if (!existsSync(this.filePath)) {
      return structuredClone(DEFAULT_SETTINGS)
    }
    try {
      const raw = readFileSync(this.filePath, 'utf8')
      const parsed = SettingsSchema.safeParse(JSON.parse(raw))
      if (parsed.success) return parsed.data
    } catch {
      // Non sovrascrivere un file corrotto automaticamente: ripiega sui default in memoria
    }
    return structuredClone(DEFAULT_SETTINGS)
  }

  get(): BottoSettings {
    return structuredClone(this.current)
  }

  save(next: BottoSettings): BottoSettings {
    const validated = SettingsSchema.parse(next)
    mkdirSync(dirname(this.filePath), { recursive: true })
    writeFileSync(this.filePath, JSON.stringify(validated, null, 2), 'utf8')
    this.current = structuredClone(validated)
    return this.get()
  }

  resetDefaults(): BottoSettings {
    return structuredClone(DEFAULT_SETTINGS)
  }
}
