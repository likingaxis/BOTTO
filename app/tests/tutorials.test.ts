import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_PARTY_GAMES, GAME_TUTORIAL_SLOTS, LESSON_NAMES, type LessonId } from '../clients/tv/copy.js'
import { guide, lessonBody } from '../clients/tv/lessons.js'
import { GLOVE_SVG, priceExample, updateExample } from '../clients/tv/lesson.js'

const ALL_LESSONS: LessonId[] = [...ALL_PARTY_GAMES, 'chests', 'bandSlot']
const CONTENT_DIR = resolve(process.cwd(), 'content')
const LESSON_CSS = readFileSync(resolve(process.cwd(), 'clients/tv/lesson.css'), 'utf8')

describe('T06.7 · Tutorial funzionali e intermezzi', () => {
  it('espone tutte le 7 schede gioco e i 2 intermezzi con metadati completi', () => {
    expect(Object.keys(GAME_TUTORIAL_SLOTS).sort()).toEqual([...ALL_LESSONS].sort())
    for (const id of ALL_LESSONS) {
      const slot = GAME_TUTORIAL_SLOTS[id]
      expect(LESSON_NAMES[id]).toBeTruthy()
      expect(slot.headline.length).toBeGreaterThan(5)
      expect(slot.steps).toHaveLength(2)
      expect(slot.steps.every((s) => s.length > 0)).toBe(true)
      expect(slot.recall.length).toBeGreaterThan(5)
      expect(slot.recall.length).toBeLessThan(95)
      expect(slot.durationMs).toBeGreaterThanOrEqual(6_000)
      expect(slot.durationMs).toBeLessThanOrEqual(16_000)
      expect(slot.gestureHint?.length).toBeGreaterThan(5)
      if (id === 'higher') {
        expect(slot.audioClip).toBe('lesson-higher.mp3')
        expect(slot.durationMs).toBe(13000)
      } else expect(slot.audioClip).toMatch(/^tutorial\/[a-z-]+\.wav$/)
    }
  })

  it('conserva intatto il campione approvato di Il prezzo giusto', () => {
    expect(typeof priceExample).toBe('function')
    expect(typeof updateExample).toBe('function')
    expect(GLOVE_SVG).toContain('<svg')
    expect(GAME_TUTORIAL_SLOTS.price.headline).toBe('Quanto chiede il venditore?')
    expect(GAME_TUTORIAL_SLOTS.price.durationMs).toBe(10_000)
    expect(GAME_TUTORIAL_SLOTS.price.audioClip).toBe('tutorial/price-b.wav')
  })

  it('rende dimostrazioni visive con telefono, manina e zero richieste esterne per tutti i giochi', () => {
    for (const id of ALL_LESSONS) {
      const html = lessonBody(id, false)
      expect(html).toContain(id === 'higher' ? 'ice-pair' : 'tuto-stage')
      expect(html).toContain('tuto-glove')
      if (id === 'higher') expect(html).not.toContain('tuto-host')
      else expect(html).toContain('tuto-host')
      // Nessuna richiesta esterna a runtime nei tutorial
      expect(html).not.toMatch(/https?:\/\//i)
      expect(html).not.toContain('src="//')
      expect(html).not.toContain('<audio')
    }
  })

  it('copre i gesti distintivi di ciascuno dei 6 giochi e dei 2 intermezzi', () => {
    const higher = lessonBody('higher', false)
    expect(higher).toContain('Come si gioca?')
    expect(higher).toContain('Ora iniziamo il gioco')
    expect(higher).toContain('Inizio gioco')
    expect(higher).toContain('Chiosco Sole')
    expect(higher).toContain('Chiosco Luna')
    expect(higher).toContain('▲ Di più')
    expect(higher).toContain('▼ Di meno')
    expect(higher).toContain('42')

    const cups = lessonBody('cups', false)
    expect(cups).toContain('Bicchiere 1')
    expect(cups).toContain('Bicchiere 2')
    expect(cups).toContain('Bicchiere 3')
    expect(cups).toContain('tuto-trophy-svg')
    expect(cups).toContain('Era sotto il 2!')

    const takes = lessonBody('takes', false)
    expect(takes).toContain('Passo 1')
    expect(takes).toContain('Passo 2')
    expect(takes).toContain('60%')
    expect(takes).toContain('6 su 10 = 60%')
    expect(takes).toContain('tuto-slider-knob')

    const herd = lessonBody('herd', false)
    expect(herd).toContain('GREGGE')
    expect(herd).toContain('GEMELLO')
    expect(herd).toContain('Pizza')
    expect(herd).toContain('Olive')
    expect(herd).toContain('Mucca Rosa')

    const hues = lessonBody('hues', false)
    expect(hues).toContain('Suggeritore')
    expect(hues).toContain('Chi indovina')
    expect(hues).toContain('Limone!')
    expect(hues).toContain('Indizio dato!')
    expect(hues).toContain('C2')
    expect(hues).toContain('C3')
    expect(hues).toContain('60%')

    const song = lessonBody('song', false)
    expect(song).toContain('Il calzino spaziale')
    expect(song).toContain('Canto!')
    expect(song).toContain('Passo (tengo i punti)')
    expect(song).toContain('Ha cantato bene?')
    expect(song).toContain('senza audio')

    const chests = lessonBody('chests', false)
    expect(chests).toContain('Cassa 1')
    expect(chests).toContain('Cassa 2')
    expect(chests).toContain('Cassa 3')
    expect(chests).toContain('Consigliate a voce')

    const bandSlot = lessonBody('bandSlot', false)
    expect(bandSlot).toContain('Scopri')
    expect(bandSlot).toContain('leva')
    expect(bandSlot).toContain('+5 a testa')
    expect(bandSlot).toContain('+10 a testa')

    const year = lessonBody('year', false)
    expect(year).toContain('Primo pizza-drone nello spazio')
    expect(year).toContain('2017')
    expect(year).toContain('2021')
    expect(year).toContain('Conferma anno')

    const roll = lessonBody('roll', false)
    expect(roll).toContain('Il calzino spaiato più epico')
    expect(roll).toContain('Conferma foto')
    expect(roll).toContain('Passa')
    expect(roll).toContain('vietato votarsi')

    const sketch = lessonBody('sketch', false)
    expect(sketch).toContain('Moka spaziale')
    expect(sketch).toContain('Disegnatore')
    expect(sketch).toContain('Infiltrato')
    expect(sketch).toContain('Conferma tratto')
    expect(sketch).toContain('Accusa')

    const age = lessonBody('age', false)
    expect(age).toContain('Età nella foto')
    expect(age).toContain('Zia Pina')
    expect(age).toContain('Blocca fascia')
    expect(age).toContain('100%')
    expect(age).toContain('80%')

    const frames = lessonBody('frames', false)
    expect(frames).toContain('Avventura sul tetto di gelatina')
    expect(frames).toContain('1 · 100%')
    expect(frames).toContain('2 · 67%')
    expect(frames).toContain('3 · 33%')
    expect(frames).toContain('Invia titolo')
  })

  it('mantiene il richiamo breve e silenzioso senza demo estesa né manina', () => {
    for (const id of ALL_LESSONS) {
      const recallHtml = lessonBody(id, true)
      expect(recallHtml).toContain(GAME_TUTORIAL_SLOTS[id].recall)
      expect(recallHtml).not.toContain('tuto-stage')
      expect(recallHtml).not.toContain('tuto-glove')
      expect(recallHtml).not.toContain('take-example')
    }
  })

  it('non contiene spoiler reali provenienti dai mazzi giocabili', () => {
    const demoTermsByGame: Record<string, string[]> = {
      higher: ['chiosco sole', 'chiosco luna', 'gelati venduti ieri'],
      takes: ['patatine degli altri'],
      herd: ['sparisce per primo dal buffet'],
      song: ['calzino spaziale'],
      year: ['pizza-drone', 'primo pizza'],
      roll: ['il calzino spaiato più epico'],
      sketch: ['moka spaziale'],
      age: ['zia pina'],
      frames: ['avventura sul tetto di gelatina'],
    }
    for (const [game, terms] of Object.entries(demoTermsByGame)) {
      const packText = readFileSync(resolve(CONTENT_DIR, game, 'pack.json'), 'utf8').toLowerCase()
      for (const term of terms) {
        expect(packText.includes(term)).toBe(false)
      }
    }
  })

  it('supporta pausa pulita e movimento ridotto nel CSS', () => {
    expect(LESSON_CSS).toContain("[data-freeze='yes']")
    expect(LESSON_CSS).toContain('.lesson-paused')
    expect(LESSON_CSS).toContain('animation-play-state: paused !important')
    expect(LESSON_CSS).toContain("[data-motion='still']")
    expect(LESSON_CSS).toContain('prefers-reduced-motion: reduce')
  })

  it('integra tutte le 9 schede nella pagina Guida', () => {
    for (const id of ALL_LESSONS) {
      const g = guide(id)
      expect(g).toContain('Come si gioca?')
      expect(g).toContain(`data-id="${id}" aria-pressed="true"`)
      expect(g).toContain(id === 'higher' ? 'ice-pair' : 'tuto-stage')
    }
  })
})
