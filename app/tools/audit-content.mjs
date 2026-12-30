import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const contentDir = resolve(appRoot, 'content')
const assetsDir = resolve(appRoot, 'assets')

const REQUIRED_PARTY_ASSETS = [
  'atelier.webp',
  'bay.webp',
  'beach.webp',
  'carnival.webp',
  'cherry.webp',
  'chest.webp',
  'crown.webp',
  'diner.webp',
  'disco.webp',
  'farm.webp',
  'host.webp',
  'lemon.webp',
  'star.webp',
  'theatre.webp',
  'trophy.webp',
  'watermelon.webp',
]

const errors = []
const warnings = []

function readJson(relPath) {
  const full = resolve(contentDir, relPath)
  if (!existsSync(full)) {
    errors.push(`File mancante: ${relPath}`)
    return []
  }
  try {
    const data = JSON.parse(readFileSync(full, 'utf8'))
    if (!Array.isArray(data)) {
      errors.push(`${relPath}: deve essere un array JSON`)
      return []
    }
    return data
  } catch (err) {
    errors.push(`${relPath}: JSON non valido (${err instanceof Error ? err.message : 'errore'})`)
    return []
  }
}

function assertUniqueIds(items, label) {
  const seen = new Set()
  for (const item of items) {
    if (!item?.id || typeof item.id !== 'string') {
      errors.push(`${label}: voce senza id stringa`)
      continue
    }
    if (seen.has(item.id)) {
      errors.push(`${label}: id duplicato "${item.id}"`)
    }
    seen.add(item.id)
  }
}

// 1. Price (54 schede sorgenti con destinazione esplicita: tutorial / finale / ordinary)
const VALID_PRICE_DESTINATIONS = new Set(['tutorial', 'finale', 'ordinary'])
const price = readJson('price/pack.json')
assertUniqueIds(price, 'price')
let priceMediaOk = 0
let priceTutorial = 0
let priceFinale = 0
let priceOrdinary = 0
let priceOrdinaryMediaOk = 0
let priceFinaleMediaOk = 0
for (const item of price) {
  if (!VALID_PRICE_DESTINATIONS.has(item.destination)) {
    errors.push(`price/${item.id}: destination mancante o non valida (${String(item.destination)})`)
  }
  if (typeof item.priceCents !== 'number' || item.priceCents <= 0) {
    errors.push(`price/${item.id}: priceCents non valido`)
  }
  if (!item.itemTitle || item.itemTitle.trim().length < 3) {
    errors.push(`price/${item.id}: itemTitle mancante`)
  } else if (item.itemTitle.length > 160) {
    warnings.push(`price/${item.id}: titolo molto lungo (${item.itemTitle.length} car.)`)
  }
  if (typeof item.filename === 'string' && /[€$]/.test(item.filename)) {
    errors.push(`price/${item.id}: nome file contiene valuta (${item.filename})`)
  }
  const mediaPath = resolve(contentDir, 'price/media', String(item.filename ?? ''))
  const mediaOk = existsSync(mediaPath) && statSync(mediaPath).size > 0
  if (!mediaOk) {
    errors.push(`price/${item.id}: immagine mancante o vuota (${item.filename})`)
  } else {
    priceMediaOk += 1
  }
  if (item.destination === 'tutorial') {
    priceTutorial += 1
  } else if (item.destination === 'finale') {
    priceFinale += 1
    if (mediaOk) priceFinaleMediaOk += 1
  } else if (item.destination === 'ordinary') {
    priceOrdinary += 1
    if (mediaOk) priceOrdinaryMediaOk += 1
  }
}
if (priceTutorial < 1) {
  errors.push(`price: serve almeno 1 scheda con destination="tutorial" (trovate: ${priceTutorial})`)
}
if (priceFinale < 3) {
  errors.push(`price: servono almeno 3 schede con destination="finale" (trovate: ${priceFinale})`)
}

// 2. Higher (coppie reali senza pareggi + foto locali opzionali)
const higher = readJson('higher/pack.json')
assertUniqueIds(higher, 'higher')
let higherMediaOk = 0
for (const item of higher) {
  if (typeof item.valueA !== 'number' || typeof item.valueB !== 'number' || item.valueA < 0 || item.valueB < 0) {
    errors.push(`higher/${item.id}: valori numerici non validi`)
  }
  if (item.valueA === item.valueB) {
    errors.push(`higher/${item.id}: pareggio vietato (${item.valueA} === ${item.valueB})`)
  }
  if (!item.termA || !item.termB || !item.metricLabel) {
    errors.push(`higher/${item.id}: campi testuali mancanti`)
  }
  for (const side of ['filenameA', 'filenameB']) {
    if (item[side]) {
      const p = resolve(contentDir, 'higher/media', String(item[side]))
      if (!existsSync(p) || statSync(p).size === 0) {
        errors.push(`higher/${item.id}: foto mancante o vuota (${item[side]})`)
      } else {
        higherMediaOk += 1
      }
    }
  }
}

// 3. Herd (Gregge & Gemello)
const herd = readJson('herd/pack.json')
assertUniqueIds(herd, 'herd')
let herdGregge = 0
let herdGemello = 0
for (const item of herd) {
  if (item.variant === 'gregge') herdGregge += 1
  else if (item.variant === 'gemello') herdGemello += 1
  else errors.push(`herd/${item.id}: variant non valida (${item.variant})`)
  if (!item.promptText || item.promptText.trim().length < 6) {
    errors.push(`herd/${item.id}: promptText troppo corto`)
  }
}

// 4. Takes (Hot Take Anonimi)
const takes = readJson('takes/pack.json')
assertUniqueIds(takes, 'takes')
for (const item of takes) {
  if (!item.statement || item.statement.trim().length < 8) {
    errors.push(`takes/${item.id}: statement troppo corto`)
  } else if (item.statement.length > 150) {
    warnings.push(`takes/${item.id}: statement lungo (${item.statement.length} car.)`)
  }
}

// 5. Song (audit 100% anti-spoiler: mai stampare titoli o artisti!)
const song = readJson('song/pack.json')
assertUniqueIds(song, 'song')
const clipSeen = new Set()
let songClipsOk = 0
const SONG_EXTS = ['.mp3', '.wav', '.m4a', '.ogg']
for (const item of song) {
  if (!/^clip-\d{2,}$/.test(String(item.clipId ?? ''))) {
    errors.push(`song/${item.id}: clipId non neutro`)
  }
  if (clipSeen.has(item.clipId)) {
    errors.push(`song/${item.id}: clipId duplicato (${item.clipId})`)
  }
  clipSeen.add(item.clipId)
  if (!item.title || !item.artist || !Array.isArray(item.aliases)) {
    errors.push(`song/${item.id}: metadati privati incompleti`)
  }
  const mediaDir = resolve(contentDir, 'song/media')
  const candidates = [
    ...(item.filename ? [resolve(mediaDir, item.filename)] : []),
    ...SONG_EXTS.map((ext) => resolve(mediaDir, `${item.clipId}${ext}`)),
  ]
  const found = candidates.find((p) => existsSync(p) && statSync(p).size > 0)
  if (found) songClipsOk += 1
}

// 5b. Espansioni T08 (year, roll, sketch, age, frames — 100% anti-spoiler!)
function readPackObject(relPath) {
  const full = resolve(contentDir, relPath)
  if (!existsSync(full)) return null
  try {
    return JSON.parse(readFileSync(full, 'utf8'))
  } catch (err) {
    errors.push(`${relPath}: JSON non valido (${err instanceof Error ? err.message : 'errore'})`)
    return null
  }
}

const yearObj = readPackObject('year/pack.json')
const yearItems = Array.isArray(yearObj?.items) ? yearObj.items : []
assertUniqueIds(yearItems, 'year')
for (const item of yearItems) {
  if (!Number.isInteger(item.year) || item.year < 1800 || item.year > 2026) {
    errors.push(`year/${item.id}: anno non valido`)
  }
  if (!item.event || String(item.event).trim().length < 4) {
    errors.push(`year/${item.id}: evento mancante`)
  }
}

const rollObj = readPackObject('roll/pack.json')
const rollItems = Array.isArray(rollObj?.items) ? rollObj.items : []
assertUniqueIds(rollItems, 'roll')
for (const item of rollItems) {
  if (!item.prompt || String(item.prompt).trim().length < 6) {
    errors.push(`roll/${item.id}: tema troppo corto`)
  }
}

const sketchObj = readPackObject('sketch/pack.json')
const sketchCategories = Array.isArray(sketchObj?.categories) ? sketchObj.categories : []
let sketchWordsCount = 0
for (const cat of sketchCategories) {
  if (!cat?.name || !Array.isArray(cat.words) || cat.words.length === 0) {
    errors.push(`sketch/${cat?.id ?? '?'}: categoria senza parole`)
    continue
  }
  sketchWordsCount += cat.words.length
}

const ageObj = readPackObject('age/pack.json')
const ageItems = Array.isArray(ageObj?.items) ? ageObj.items : []
assertUniqueIds(ageItems, 'age')
let ageMediaOk = 0
for (const item of ageItems) {
  const fname = basename(String(item.imageFile ?? ''))
  const full = resolve(contentDir, 'age/media', fname)
  if (!fname || !existsSync(full) || statSync(full).size === 0) {
    errors.push(`age/${item.id}: ritratto mancante o vuoto (${fname})`)
  } else {
    ageMediaOk += 1
  }
}

const framesObj = readPackObject('frames/pack.json')
const framesItems = Array.isArray(framesObj?.items) ? framesObj.items : []
assertUniqueIds(framesItems, 'frames')
let framesTripletsOk = 0
for (const item of framesItems) {
  if (!Array.isArray(item.frames) || item.frames.length !== 3) {
    errors.push(`frames/${item.id}: servono esattamente 3 fotogrammi`)
    continue
  }
  let allOk = true
  for (const f of item.frames) {
    const fname = basename(String(f ?? ''))
    const full = resolve(contentDir, 'frames/media', fname)
    if (!fname || !existsSync(full) || statSync(full).size === 0) {
      errors.push(`frames/${item.id}: fotogramma mancante o vuoto (${fname})`)
      allOk = false
    }
  }
  if (allOk) framesTripletsOk += 1
}

// 6. Asset visivi T02-B.1 / T04.1 (Logo A + fondali e oggetti 3D in assets/icons/party/)
const logoAPath = resolve(assetsDir, 'icons/prezzo-a.svg')
if (!existsSync(logoAPath) || statSync(logoAPath).size === 0) {
  errors.push('assets/icons/prezzo-a.svg mancante (Logo A approvato da Luca)')
}
let partyAssetsOk = 0
let partyAssetsBytes = 0
for (const fname of REQUIRED_PARTY_ASSETS) {
  const full = resolve(assetsDir, 'icons/party', fname)
  if (!existsSync(full) || statSync(full).size === 0) {
    errors.push(`assets/icons/party/${fname}: mancante o vuoto`)
  } else {
    partyAssetsOk += 1
    partyAssetsBytes += statSync(full).size
  }
}

// 7. Dimensionamento riserve su Serata 1 ora (3 blocchi x 4 quesiti = 12/gioco + 3 Finale + 1 Tutorial per price)
const BLOCK_QUESTIONS = 4
const HOUR_BLOCKS = 3
const HOUR_NEED = BLOCK_QUESTIONS * HOUR_BLOCKS // 12
const pricePlayable = priceOrdinaryMediaOk + priceFinaleMediaOk
const priceUsable = priceOrdinaryMediaOk
const extraBlocks = {
  price: Math.floor(Math.max(0, priceUsable - HOUR_NEED) / BLOCK_QUESTIONS),
  higher: Math.floor(Math.max(0, higher.length - HOUR_NEED) / BLOCK_QUESTIONS),
  herd: Math.floor(Math.max(0, herd.length - HOUR_NEED) / BLOCK_QUESTIONS),
  takes: Math.floor(Math.max(0, takes.length - HOUR_NEED) / BLOCK_QUESTIONS),
  song: Math.floor(Math.max(0, songClipsOk - HOUR_NEED) / BLOCK_QUESTIONS),
}
for (const [k, usable] of [
  ['price (ordinarie, esclusi tutorial e finale)', priceUsable],
  ['higher', higher.length],
  ['herd', herd.length],
  ['takes', takes.length],
  ['song', songClipsOk],
]) {
  if (usable < HOUR_NEED) {
    errors.push(`${k}: riserva insufficiente per Serata 1 ora (${usable} < ${HOUR_NEED})`)
  }
}

console.log('=== BOTTO! · Audit contenuti offline (anti-spoiler) ===')
console.log(
  `  price:  ${price.length} sorgenti (${priceMediaOk} foto; ${priceTutorial} tutorial + ${priceFinale} finale + ${priceOrdinary} ordinarie = ${pricePlayable} giocabili -> +${extraBlocks.price} blocchi +15 min)`,
)
console.log(`  higher: ${higher.length} coppie (0 pareggi, ${higherMediaOk} foto verificate su disco -> +${extraBlocks.higher} blocchi +15 min)`)
console.log(`  herd:   ${herd.length} domande (${herdGregge} gregge, ${herdGemello} gemello -> +${extraBlocks.herd} blocchi +15 min)`)
console.log(`  takes:  ${takes.length} affermazioni (-> +${extraBlocks.takes} blocchi +15 min)`)
console.log(`  song:   ${song.length} brani in catalogo (${songClipsOk} clip audio su disco -> +${extraBlocks.song} blocchi +15 min)`)
console.log(`  hues / cups: generatori procedurali (riserva illimitata)`)
console.log(
  `  T08:    year ${yearItems.length} · roll ${rollItems.length} · sketch ${sketchWordsCount} (${sketchCategories.length} cat.) · age ${ageMediaOk}/${ageItems.length} · frames ${framesTripletsOk}/${framesItems.length} triplette`,
)
console.log(`  assets/icons/party/: ${partyAssetsOk}/${REQUIRED_PARTY_ASSETS.length} WebP (${(partyAssetsBytes / 1024 / 1024).toFixed(2)} MB) + Logo A`)
if (warnings.length > 0) {
  console.log(`  Avvisi (${warnings.length}):`)
  for (const w of warnings) console.log(`   - ${w}`)
}
if (errors.length > 0) {
  console.error(`  ERRORI (${errors.length}):`)
  for (const e of errors) console.error(`   - ${e}`)
  process.exit(1)
}
console.log('=== AUDIT CONTENUTI SUPERATO (0 errori) ===')
