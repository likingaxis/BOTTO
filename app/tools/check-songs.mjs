import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const songDir = resolve(__dirname, '../content/song')
const packPath = resolve(songDir, 'pack.json')
const mediaDir = resolve(songDir, 'media')
const SUPPORTED_EXTS = ['.mp3', '.wav', '.m4a', '.ogg']

function findClipFile(entry) {
  const candidates = []
  if (typeof entry.filename === 'string' && entry.filename.length > 0) {
    candidates.push(resolve(mediaDir, entry.filename))
  }
  for (const ext of SUPPORTED_EXTS) {
    candidates.push(resolve(mediaDir, `${entry.clipId}${ext}`))
  }
  for (const filePath of candidates) {
    if (existsSync(filePath)) {
      try {
        if (statSync(filePath).size > 0) return filePath
      } catch {
        // ignore unreadable
      }
    }
  }
  return null
}

if (!existsSync(packPath)) {
  console.error('[BOTTO] File catalogo non trovato:', packPath)
  process.exit(1)
}

const raw = JSON.parse(readFileSync(packPath, 'utf8'))
if (!Array.isArray(raw)) {
  console.error('[BOTTO] pack.json non valido.')
  process.exit(1)
}

let ready = 0
const missingCodes = []
for (const entry of raw) {
  const found = findClipFile(entry)
  if (found) {
    ready += 1
  } else {
    missingCodes.push(entry.clipId)
  }
}

// Output 100% anti-spoiler: stampa solo codici clip e conteggi, mai titoli o artisti!
console.log(`[BOTTO · Indovina la canzone] Clip pronte: ${ready}/${raw.length}`)
if (ready === 0) {
  console.log('Stato canale in Piazza: DISATTIVATO (nessun file audio ancora presente in content/song/media/)')
} else if (ready < 10) {
  console.log('Stato canale in Piazza: ATTIVO (consigliate almeno 12–15 clip per una serata varia)')
} else {
  console.log('Stato canale in Piazza: ATTIVO E PRONTO PER LA SERATA!')
}

if (missingCodes.length > 0 && missingCodes.length < raw.length) {
  console.log(`Codici mancanti (${missingCodes.length}): ${missingCodes.join(', ')}`)
}
