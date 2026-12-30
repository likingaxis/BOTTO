import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { Context } from '../shared/contracts.js'
import { loadAgePack, loadDemoAgeQuestions } from '../games/age/content.js'
import {
  AGE_CLUE_DURATION_MS,
  AGE_FIRST_DURATION_MS,
  buildAgeBands,
  calculateAgeAtDate,
  computeAgeFraction,
  getAgeBandIndex,
} from '../games/age/public.js'
import { ageGameModule, type AgeQuestionPrivate } from '../games/age/server.js'

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

const DEMO_Q: AgeQuestionPrivate = {
  id: 'age-test-01',
  version: 1,
  language: 'it',
  reviewStatus: 'demo',
  isDemo: true,
  personName: 'Marco Esempio',
  birthDate: '1990-05-15',
  photoDate: '2020-08-20',
  ageAtPhoto: 30,
  assetId: 'age-test-01',
  assetPath: '/tmp/demo.svg',
  clue: 'Personaggio fittizio di prova per la ghiera.',
  sourceUrl: 'local://demo',
  license: 'BOTTO SVG',
}

function makeCtx(active: string[]): Context {
  return {
    sessionId: 'sess-age',
    roundId: 'r-1',
    active,
    mode: { kind: 'party' },
    priorScores: {},
    draws: [0.5],
  }
}

describe('T08-D · Indovina l’età (modulo puro age)', () => {
  it('verifies exact birthday math (day before, day of, day after, Feb 29 leap & non-leap) and rejects uncertain dates', () => {
    expect(calculateAgeAtDate('1990-05-15', '2020-05-14')).toBe(29) // giorno prima
    expect(calculateAgeAtDate('1990-05-15', '2020-05-15')).toBe(30) // giorno del compleanno
    expect(calculateAgeAtDate('1990-05-15', '2020-05-16')).toBe(30) // giorno dopo

    // 29 febbraio (nato il 1996-02-29)
    expect(calculateAgeAtDate('1996-02-29', '2023-02-28')).toBe(26) // anno non bisestile, prima del 1 marzo
    expect(calculateAgeAtDate('1996-02-29', '2023-03-01')).toBe(27) // anno non bisestile, 1 marzo
    expect(calculateAgeAtDate('1996-02-29', '2024-02-28')).toBe(27) // anno bisestile, giorno prima
    expect(calculateAgeAtDate('1996-02-29', '2024-02-29')).toBe(28) // anno bisestile, 29 febbraio

    // Date incerte o invalide respinte
    expect(calculateAgeAtDate('1990-02-29', '2020-05-01')).toBeNull() // 1990 non bisestile
    expect(calculateAgeAtDate('1990-05', '2020-05-01')).toBeNull()
    expect(calculateAgeAtDate('2025-01-01', '2020-01-01')).toBeNull()
  })

  it('loads 20 verified portraits + 1 demo from app/content/age/ and discards entries with missing media or bad dates', () => {
    const pack = loadAgePack()
    const demos = loadDemoAgeQuestions()
    expect(pack.length).toBe(20)
    expect(pack.every((q) => !q.isDemo && q.ageAtPhoto > 0)).toBe(true)
    expect(demos.length).toBe(1)
    expect(AGE_FIRST_DURATION_MS).toBe(8_000)
    expect(AGE_CLUE_DURATION_MS).toBe(6_000)

    // File mancante o data incerta scartati automaticamente
    const tmpRoot = mkdtempSync(join(tmpdir(), 'botto-age-pack-'))
    tempDirs.push(tmpRoot)
    mkdirSync(join(tmpRoot, 'age', 'media'), { recursive: true })
    writeFileSync(join(tmpRoot, 'age', 'media', 'ok.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    writeFileSync(
      join(tmpRoot, 'age', 'pack.json'),
      JSON.stringify({
        items: [
          {
            id: 'ok-1',
            personName: 'Persona Valida',
            birthDate: '1990-01-01',
            photoDate: '2020-06-01',
            ageAtPhoto: 30,
            imageFile: 'age-media/ok.jpg',
            clue: 'Indizio valido',
          },
          {
            id: 'missing-file',
            personName: 'File Mancante',
            birthDate: '1990-01-01',
            photoDate: '2020-06-01',
            ageAtPhoto: 30,
            imageFile: 'age-media/non-esiste.jpg',
            clue: 'Indizio',
          },
          {
            id: 'bad-date',
            personName: 'Data Incerta',
            birthDate: '1990-??-??',
            photoDate: '2020-06-01',
            ageAtPhoto: 30,
            imageFile: 'age-media/ok.jpg',
            clue: 'Indizio',
          },
        ],
      }),
      'utf8',
    )
    const loaded = loadAgePack(tmpRoot)
    expect(loaded.map((x) => x.id)).toEqual(['ok-1'])
  })

  it('scores step 1 (1/0.6/0.2/0) vs step 2 (x0.8), blocks phase-boundary mismatch, and hides private data before reveal', () => {
    const bands = buildAgeBands()
    const targetIdx = getAgeBandIndex(30, bands) // fascia "30–34" -> index 3 (15-19=0, 20-24=1, 25-29=2, 30-34=3)
    expect(bands[targetIdx]?.label).toBe('30–34')

    expect(computeAgeFraction(targetIdx, targetIdx, 'first')).toBe(1)
    expect(computeAgeFraction(targetIdx - 1, targetIdx, 'first')).toBe(0.6)
    expect(computeAgeFraction(targetIdx + 2, targetIdx, 'first')).toBe(0.2)
    expect(computeAgeFraction(targetIdx + 3, targetIdx, 'first')).toBe(0)
    expect(computeAgeFraction(targetIdx, targetIdx, 'clue')).toBe(0.8)
    expect(computeAgeFraction(targetIdx + 1, targetIdx, 'clue')).toBe(0.48)
    expect(computeAgeFraction(targetIdx + 2, targetIdx, 'clue')).toBe(0.16)

    let state = ageGameModule.create(makeCtx(['p1', 'p2', 'p3', 'p4']), DEMO_Q)

    // ZERO leak prima del reveal e indizio nascosto al passo 1!
    const board1 = ageGameModule.board(state, 'open')
    expect(board1.promptLabel).toBe('Età nella foto')
    expect(board1.clueText).toBeNull()
    expect(board1.reveal).toBeNull()
    expect(JSON.stringify(board1)).not.toContain('Marco Esempio')
    expect(JSON.stringify(board1)).not.toContain('1990-05-15')

    // Passo 1: p1 blocca esatta (1.0), p2 blocca a 1 fascia (0.6)
    state = ageGameModule.answer(state, 'p1', { bandIndex: targetIdx, step: 'first' }).state
    state = ageGameModule.answer(state, 'p2', { bandIndex: targetIdx - 1, step: 'first' }).state

    // Scade passo 1 -> entra passo 2 ('clue')
    const step2 = ageGameModule.tick(state, { kind: 'deadline' })
    expect(step2.action).toBe('nextStep')
    state = step2.state
    expect(state.stepName).toBe('clue')
    expect(ageGameModule.board(state, 'open').clueText).toBe(DEMO_Q.clue)

    // Invio ritardato marcato con step:'first' viene respinto a cavallo di fase!
    expect(ageGameModule.validate(state, 'p3', { bandIndex: targetIdx, step: 'first' })).toBe(false)
    // p1 è già bloccato dal passo 1 -> non può cambiare al passo 2!
    expect(ageGameModule.validate(state, 'p1', { bandIndex: targetIdx + 1, step: 'clue' })).toBe(false)

    // Passo 2: p3 conferma esatta (0.8), p4 conferma a 2 fasce (0.16) -> tutti bloccati -> resolve!
    state = ageGameModule.answer(state, 'p3', { bandIndex: targetIdx, step: 'clue' }).state
    const res = ageGameModule.answer(state, 'p4', { bandIndex: targetIdx + 2, step: 'clue' })
    expect(res.action).toBe('resolve')

    const outcome = ageGameModule.score(res.state)
    expect(outcome.fractions).toEqual({
      p1: 1,
      p2: 0.6,
      p3: 0.8,
      p4: 0.16,
    })
  })
})
