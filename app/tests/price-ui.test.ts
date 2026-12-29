import { it, expect, vi } from 'vitest'
import type { Snapshot } from '../shared/contracts.js'
import { label, plaqueLines } from '../games/price/caption.js'
import { priceView } from '../clients/tv/price.js'
import { priceHint, priceMessage } from '../clients/phone/price.js'
import { createPriceScene } from '../games/price/scene.js'
import type { PriceBoardView } from '../games/price/public.js'

type TV = Extract<Snapshot, { role: 'tv' }>
type Phone = Extract<Snapshot, { role: 'player' }>

it('lascia il canvas libero negli altri sei giochi e rimuove il negozio', () => {
  vi.stubGlobal('location', { search: '' })
  try {
    const frame = { dataset: { shop: 'on' } }
    const canvas = { closest: () => frame, style: {}, getContext: vi.fn() }
    const scene = createPriceScene(canvas as unknown as HTMLCanvasElement)
    for (const game of ['higher', 'takes', 'herd', 'cups', 'hues', 'song']) {
      const v = { game, phase: 'open' } as TV
      scene.sync(v)
      scene.render(0, 0)
      const root = { dataset: { priceKey: 'old' } } as unknown as HTMLElement
      expect(priceView(root, v, 12, '')).toBe(false)
      expect(root.dataset.priceKey).toBeUndefined()
      expect(frame.dataset.shop).toBeUndefined()
    }
    expect(canvas.getContext).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})

it('aggiorna il contatore senza rimontare la domanda', () => {
  const count = { textContent: '' },
    overlay = {}
  const root = {
    innerHTML: '',
    dataset: {},
    querySelector: (s: string) => (s === '.pr-count span' ? count : s === '.pr-overlay' ? overlay : null),
  }
  const board = {
    kind: 'price',
    itemTitle: 'Telefono',
    assetUrl: '/media/price/item-23',
    eligibleCount: 15,
    answeredCount: 0,
  }
  const v = { game: 'price', phase: 'open', board } as unknown as TV
  const render = () => priceView(root as unknown as HTMLElement, v, 12, '')
  expect(render()).toBe(true)
  expect(root.innerHTML).toContain('Telefono a forma di hamburger')
  expect(root.innerHTML).not.toContain('Prezzo richiesto')
  root.innerHTML = 'montato'
  for (let i = 1; i <= 15; i++) {
    board.answeredCount = i
    render()
    expect(root.innerHTML).toBe('montato')
    expect(count.textContent).toBe(i + ' / 15')
  }
})

it('riassume i pari merito dopo le tre stime senza mostrare altri nomi', () => {
  const estimates = Array.from({ length: 15 }, (_, i) => ({ playerId: String(i), cents: 1000, diffCents: 0 }))
  const v = {
    game: 'price',
    phase: 'reveal',
    players: estimates.map((e) => ({ ...e, name: 'P' + e.playerId })),
    board: {
      kind: 'price',
      assetUrl: '/a',
      itemTitle: 'Test',
      reveal: { targetPriceCents: 1000, estimates, closestPlayerIds: estimates.map((e) => e.playerId) },
    },
  } as unknown as TV
  const root = { innerHTML: '', dataset: {}, querySelector: (s: string) => (s === '.pr-overlay' ? {} : null) }
  priceView(root as unknown as HTMLElement, v, null, '')
  expect(root.innerHTML).toContain('Altri 12 a pari merito al 1° posto')
  expect(root.innerHTML.match(/class="pr-line best"/g)).toHaveLength(3)
  expect(root.innerHTML).not.toContain('P3')
})

it('mantiene parole intere nel titolo di un annuncio lungo', () => {
  const b = {
    itemTitle: 'Macchina da scrivere portatile con custodia originale e manuale',
    assetUrl: '/custom',
  } as PriceBoardView
  expect(label(b)).toBe('Macchina da scrivere portatile con custodia')
})

it('accetta la virgola e mostra la distanza solo dopo lo stop', () => {
  expect(priceHint('19,50')).toBe(priceHint('19.50'))
  const v = {
    game: 'price',
    phase: 'open',
    answered: true,
    lastOutcome: { game: 'price', estimateCents: 1950, targetPriceCents: 2000, summary: '', pointsDelta: 1 },
  } as unknown as Phone
  expect(priceMessage(v)).toContain('Stima ricevuta')
  expect(priceMessage(v)).not.toContain('Prezzo richiesto')
  expect(priceMessage({ ...v, phase: 'reveal' })).toContain('in meno')
})

it('bilancia le due righe della targa senza perdere parole', () => {
  const size = (s: string) => s.length
  expect(plaqueLines('Sony Walkman Sports', size, 22)).toEqual(['Sony Walkman Sports'])
  expect(plaqueLines('Telefono a forma di hamburger', size, 16)).toEqual(['Telefono a forma', 'di hamburger'])
  expect(plaqueLines('Supercalifragilistico', size, 8)).toEqual(['Supercalifragilistico'])
})

it.each(['a', 'b', 'c', 'altro'])(
  'usa solo loghi locali per la scelta %s e conserva il Gran finale',
  (id) => {
    vi.stubGlobal('location', { search: '?logo=' + id })
    try {
      const root = {
        innerHTML: '',
        dataset: {},
        querySelector: (q: string) => (q === '.pr-overlay' ? {} : null),
      }
      const render = (phase: string) =>
        priceView(root as unknown as HTMLElement, { game: 'price', phase } as TV, null, '')
      render('draw')
      expect(root.innerHTML).toContain('/assets/icons/prezzo-' + (id === 'altro' ? 'a' : id) + '.svg')
      render('finale')
      expect(root.innerHTML).toContain('Gran finale')
      expect(root.innerHTML).not.toContain('pr-mark')
    } finally {
      vi.unstubAllGlobals()
    }
  },
)
