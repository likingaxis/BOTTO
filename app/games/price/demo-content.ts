import { existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PriceQuestionPrivate } from './server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
// Risolve correttamente sia da sorgente (app/games/price) sia da dist (app/dist/server/games/price)
function resolveAssetDir(): string {
  const candidates = [
    resolve(__dirname, '../../assets/demo/price'),
    resolve(__dirname, '../../../../assets/demo/price'),
  ]
  for (const dir of candidates) {
    if (existsSync(dir)) return dir
  }
  return candidates[0]!
}

/**
 * Contenuti dimostrativi locali (T01).
 * Esposti SOLO lato server e chiaramente marcati come demo locale.
 * Il formato supporta direttamente foto reali (JPG/PNG/WebP/SVG) con ID neutri.
 */
export function loadDemoPriceQuestions(): PriceQuestionPrivate[] {
  const dir = resolveAssetDir()
  return [
    {
      id: 'price-demo-lamp',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      itemTitle: 'Lampada da tavolo a forma di papera (Demo locale)',
      assetId: 'demo-01',
      assetPath: resolve(dir, 'lamp-demo.svg'),
      aspectRatio: 'landscape',
      currency: 'EUR',
      priceCents: 5000,
      sourceLabel: 'Disegno dimostrativo locale · prezzo fittizio',
      sourceUrl: null,
      verificationDate: '2026-12-28',
      tags: ['lamp', 'demo'],
    },
    {
      id: 'price-demo-vase-tall',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      itemTitle: 'Vaso alto in ceramica azzurra (Demo locale · verticale)',
      assetId: 'demo-02',
      assetPath: resolve(dir, 'vase-tall-demo.svg'),
      aspectRatio: 'portrait',
      currency: 'EUR',
      priceCents: 3990,
      sourceLabel: 'Disegno dimostrativo locale · prezzo fittizio',
      sourceUrl: null,
      verificationDate: '2026-12-28',
      tags: ['vase', 'demo', 'portrait'],
    },
    {
      id: 'price-demo-chair-wide',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      itemTitle: 'Poltrona vintage corallo (Demo locale · orizzontale)',
      assetId: 'demo-03',
      assetPath: resolve(dir, 'chair-wide-demo.svg'),
      aspectRatio: 'landscape',
      currency: 'EUR',
      priceCents: 12000,
      sourceLabel: 'Disegno dimostrativo locale · prezzo fittizio',
      sourceUrl: null,
      verificationDate: '2026-12-28',
      tags: ['chair', 'demo', 'landscape'],
    },
  ]
}

/**
 * Filtra solo le domande il cui file immagine esiste fisicamente su disco.
 * Se manca la foto di un annuncio, viene escluso prima di avviare il timer.
 */
export function filterAvailablePriceQuestions(
  questions: readonly PriceQuestionPrivate[],
): PriceQuestionPrivate[] {
  // Reserved for the TV example. Filter here so both the normal queue and finale skip it.
  return questions.filter((q) => q.assetId !== 'item-23' && q.priceCents > 0 && existsSync(q.assetPath))
}
