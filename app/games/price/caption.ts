import type { PriceBoardView } from './public.js'

// Editorial overrides for the local pack. An unfamiliar listing falls back to its own heading.
const captions = [
  'Macchina per popcorn',
  'Gatto Sphynx decorativo',
  'Telefono SIP a rotella S62',
  'Olivetti Lettera 32',
  'Lampada lava Mathmos Astro',
  'Mappamondo bar anni ’70',
  'Tamagotchi Meets Magical Pink',
  'Furby nero del 2005',
  'Fontana di cioccolato',
  'Macchina per zucchero filato',
  'Piastra per waffle Ariete',
  'Mangiadischi Wilco Pepito',
  'Polaroid pieghevole',
  'Sveglia a palette Rhythm',
  'Registratore di cassa Anker',
  'Game Boy verde',
  'Slot machine Lucky Splash',
  'Pantera nera in ceramica',
  'Radio Cubo Brionvega TS 505',
  'Jukebox Seeburg Golden Jet',
  'Macchina per hot dog',
  'Poltrona a forma di pallone',
  'Telefono a forma di hamburger',
  'Scultura di un cane a palloncino',
  'Lampada a forma di banana',
  'Telefono a labbra anni ’80',
  'Seletti Mouse Lamp',
  'Manichino da sarto anni ’60',
  'Distributore Omnia anni ’60',
  'Gorilla pop art',
  'Bulldog inglese in metallo',
  'Telefono Garfield di Tyco',
  'Insegna al neon “fiordigelato”',
  'Lampada gigante Seletti × BIC',
  'Insegna Birra Wührer',
  'Casetta Polly Pocket',
  'Pilotwings per Super Nintendo',
  'Nave pirata Playmobil 3750',
  'Caverna di Roscamar',
  'VHS Il Re Leone II',
  'Tenda da campeggio Barbie',
  'Super Street Fighter II',
  'iPod Classic da 30 GB',
  'Jaguar XJS per Barbie',
  'Sony Walkman Sports',
  'Carta Charizard e Braixen GX',
  'Walkman Professional WM-D6',
  'LEGO Imperial Shuttle UCS',
  'Flipper Gottlieb',
  'Cabinato arcade da tavolo',
]
export function label(b: PriceBoardView) {
  const n = Number(/\/item-(\d+)$/.exec(b.assetUrl)?.[1])
  if (!b.isDemo && captions[n - 1]) return captions[n - 1]!
  const title = b.itemTitle.split(/[,;(]/)[0]!.trim() || b.itemTitle
  return title.length <= 46 ? title : title.slice(0, 46).replace(/\s+\S*$/, '') || 'Oggetto in vetrina'
}

// Use the most even split that fits. Long single words remain intact.
export function plaqueLines(title: string, measure: (text: string) => number, width: number) {
  const clean = title.trim().replace(/\s+/g, ' ')
  if (measure(clean) <= width) return [clean]
  const words = clean.split(' ')
  let lines = [clean]
  let best = Infinity
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const widest = Math.max(...pair.map(measure))
    if (widest < best) {
      best = widest
      lines = pair
    }
  }
  return lines
}
