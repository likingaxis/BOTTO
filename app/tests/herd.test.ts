import { describe, expect, it } from 'vitest'
import { normalizeHerdWord } from '../games/herd/public.js'
import { getHerdAnonymousGroups, herdGameModule, type HerdQuestionPrivate } from '../games/herd/server.js'

const greggeQ: HerdQuestionPrivate = {
  id: 'herd-g',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  variant: 'gregge',
  promptText: 'Una bevanda da colazione',
  synonyms: { 'il caffe': 'caffe' },
}

const gemelloQ: HerdQuestionPrivate = {
  id: 'herd-m',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  variant: 'gemello',
  promptText: 'Una città italiana',
  synonyms: {},
}

describe('Estensione · Mente alveare (herd)', () => {
  it('normalizes Unicode accents, apostrophes, and whitespace without collapsing distinct words', () => {
    expect(normalizeHerdWord("  L'Acqua!! ")).toBe('l acqua')
    expect(normalizeHerdWord('l’acqua')).toBe('l acqua')
    expect(normalizeHerdWord('Caffè')).toBe('caffe')
    expect(normalizeHerdWord('caffe')).toBe('caffe')
    expect(normalizeHerdWord('cappuccino')).not.toBe('caffe')
  })

  it('scores Gregge 2-2-1 tie, emits pinkCow for single, and supports anonymous locked merge', () => {
    let state = herdGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3', 'p4', 'p5'],
        mode: { kind: 'single', game: 'herd' },
        priorScores: { p1: 0, p2: 0, p3: 0, p4: 0, p5: 0 },
        draws: [0],
      },
      greggeQ,
    )

    state = herdGameModule.answer(state, 'p1', { word: 'Caffè' }).state
    state = herdGameModule.answer(state, 'p2', { word: 'il caffe' }).state
    state = herdGameModule.answer(state, 'p3', { word: 'Tè' }).state
    state = herdGameModule.answer(state, 'p4', { word: 'te' }).state
    const last = herdGameModule.answer(state, 'p5', { word: 'Espresso' })
    expect(last.action).toBe('lock')
    state = last.state

    // Prima della fusione: parità 2-2-1 -> entrambi i gruppi da 2 prendono 1, p5 è Mucca Rosa (0)
    const tieOut = herdGameModule.score(state)
    expect(tieOut.fractions).toEqual({ p1: 1, p2: 1, p3: 1, p4: 1, p5: 0 })
    expect(tieOut.facts.some((f) => f.id === 'herd.pinkCow')).toBe(true)

    // Revisione anonima: nessun playerId nei gruppi esposti alla regia
    const anon = getHerdAnonymousGroups(state)
    expect(JSON.stringify(anon)).not.toContain('p1')
    expect(anon).toHaveLength(3)

    // La regia fonde "Caffè" + "Espresso" durante locked -> ora gruppo da 3 vince da solo!
    const caffeGrp = anon.find((g) => g.label.toLowerCase().includes('caff'))!
    const espGrp = anon.find((g) => g.label.toLowerCase().includes('espress'))!
    state = herdGameModule.tick(state, { kind: 'merge', groupIds: [caffeGrp.groupId, espGrp.groupId] }).state

    const resolved = herdGameModule.tick(state, { kind: 'deadline' })
    expect(resolved.action).toBe('resolve')
    const mergedOut = herdGameModule.score(resolved.state)
    expect(mergedOut.fractions).toEqual({ p1: 1, p2: 1, p3: 0, p4: 0, p5: 1 })

    // Fusione tardiva dopo resolve viene ignorata
    const lateMerge = herdGameModule.tick(resolved.state, {
      kind: 'merge',
      groupIds: resolved.state.groups.map((g) => g.groupId),
    })
    expect(lateMerge.state.groups).toHaveLength(2)
  })

  it('gives 0 to everyone when all answers are single in Gregge, and scores Gemello (2=1, 3+=1/3, 1=0)', () => {
    let allSingle = herdGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3', 'p4'],
        mode: { kind: 'single', game: 'herd' },
        priorScores: { p1: 0, p2: 0, p3: 0, p4: 0 },
        draws: [0],
      },
      greggeQ,
    )
    allSingle = herdGameModule.answer(allSingle, 'p1', { word: 'latte' }).state
    allSingle = herdGameModule.answer(allSingle, 'p2', { word: 'succo' }).state
    allSingle = herdGameModule.answer(allSingle, 'p3', { word: 'orzo' }).state
    allSingle = herdGameModule.answer(allSingle, 'p4', { word: 'acqua' }).state
    expect(herdGameModule.score(allSingle).fractions).toEqual({ p1: 0, p2: 0, p3: 0, p4: 0 })

    let gem = herdGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r2',
        active: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'],
        mode: { kind: 'single', game: 'herd' },
        priorScores: { p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0 },
        draws: [0],
      },
      gemelloQ,
    )
    gem = herdGameModule.answer(gem, 'p1', { word: 'Roma' }).state
    gem = herdGameModule.answer(gem, 'p2', { word: 'Roma' }).state
    gem = herdGameModule.answer(gem, 'p3', { word: 'Roma' }).state
    gem = herdGameModule.answer(gem, 'p4', { word: 'Torino' }).state
    gem = herdGameModule.answer(gem, 'p5', { word: 'Torino' }).state
    gem = herdGameModule.answer(gem, 'p6', { word: 'Bari' }).state

    const gemOut = herdGameModule.score(gem)
    expect(gemOut.fractions.p1).toBeCloseTo(1 / 3, 6)
    expect(gemOut.fractions.p2).toBeCloseTo(1 / 3, 6)
    expect(gemOut.fractions.p3).toBeCloseTo(1 / 3, 6)
    expect(gemOut.fractions.p4).toBe(1)
    expect(gemOut.fractions.p5).toBe(1)
    expect(gemOut.fractions.p6).toBe(0)
  })
})
