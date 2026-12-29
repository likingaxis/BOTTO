import { expect, it } from 'vitest'
import type { Snapshot } from '../shared/contracts.js'
import { sameInteraction } from '../clients/phone/interaction.js'
import { ALL_PARTY_GAMES, GAME_TUTORIAL_SLOTS } from '../clients/tv/copy.js'
import { lessonBody } from '../clients/tv/lessons.js'

type Player = Extract<Snapshot, { role: 'player' }>
it.each(['money', 'percent', 'buttons', 'grid', 'text', 'clue', 'cards', 'bandScratch', 'bandSpin'])(
  'conserva %s durante gli invii altrui',
  (kind) => {
    const a = { sessionId: 's', phase: 'open', stepId: 'one', prompt: { kind } } as Player
    expect(sameInteraction(a, { ...a, revision: 20, rank: 4, points: 10 })).toBe(true)
    expect(sameInteraction(a, { ...a, stepId: 'two' })).toBe(false)
    expect(sameInteraction(a, { ...a, answered: true })).toBe(false)
    expect(sameInteraction(a, { ...a, paused: true })).toBe(false)
  },
)
it('sostituisce il biglietto coperto al momento della scoperta', () => {
  const a = { phase: 'open', prompt: { kind: 'bandScratch', revealed: false } } as Player
  expect(sameInteraction(a, { ...a, prompt: { kind: 'bandScratch', revealed: true } } as Player)).toBe(false)
})
it('spiega sette giochi, due intermezzi e distingue il richiamo di Hot Take', () => {
  expect(Object.keys(GAME_TUTORIAL_SLOTS).sort()).toEqual([...ALL_PARTY_GAMES, 'chests', 'bandSlot'].sort())
  for (const entry of Object.values(GAME_TUTORIAL_SLOTS)) {
    expect(entry.steps.every((s) => s.length > 0)).toBe(true)
    expect(entry.recall.length).toBeLessThan(95)
  }
  expect(lessonBody('takes', false)).toContain('6 su 10 = 60%')
  expect(lessonBody('takes', true)).not.toContain('take-example')
})
