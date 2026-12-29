import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const mediaDir = resolve(__dirname, '../content/song/media')
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.ogg'])

function probeFile(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration:format_tags:stream=codec_type,codec_name', '-of', 'json', filePath],
    { encoding: 'utf8' },
  )
  return JSON.parse(out)
}

function stripMetadata(filePath, ext) {
  const tmpPath = `${filePath}.clean${ext}`
  const args = ['-y', '-v', 'error', '-i', filePath, '-map', '0:a:0', '-c:a', 'copy', '-map_metadata', '-1']
  if (ext === '.mp3') {
    args.push('-id3v2_version', '0', '-write_id3v1', '0')
  }
  args.push(tmpPath)
  execFileSync('ffmpeg', args, { stdio: 'pipe' })
  if (!existsSync(tmpPath) || statSync(tmpPath).size === 0) {
    throw new Error('Output pulito vuoto')
  }
  unlinkSync(filePath)
  renameSync(tmpPath, filePath)
}

if (!existsSync(mediaDir)) {
  console.error('[BOTTO] Cartella media non trovata:', mediaDir)
  process.exit(1)
}

const files = readdirSync(mediaDir)
  .filter((name) => AUDIO_EXTS.has(extname(name).toLowerCase()))
  .sort()

let okCount = 0
let cleanedCount = 0
let failed = []
let minDur = Infinity
let maxDur = 0

for (const name of files) {
  const full = resolve(mediaDir, name)
  const ext = extname(name).toLowerCase()
  try {
    const before = probeFile(full)
    const hasAudio = Array.isArray(before.streams) && before.streams.some((s) => s.codec_type === 'audio')
    if (!hasAudio) {
      failed.push(`${name} (nessuna traccia audio)`)
      continue
    }
    const hadVideoOrArt = before.streams.some((s) => s.codec_type !== 'audio')
    const hadTags = before.format?.tags && Object.keys(before.format.tags).length > 0

    if (hadTags || hadVideoOrArt) {
      stripMetadata(full, ext)
      cleanedCount += 1
    }

    const after = probeFile(full)
    const dur = Number(after.format?.duration ?? 0)
    if (!Number.isFinite(dur) || dur < 5) {
      failed.push(`${name} (durata anomala: ${dur.toFixed(1)}s)`)
      continue
    }
    minDur = Math.min(minDur, dur)
    maxDur = Math.max(maxDur, dur)
    okCount += 1
  } catch (err) {
    failed.push(`${name} (${err instanceof Error ? err.message : 'errore'})`)
  }
}

// Output 100% anti-spoiler: nessun titolo, nessun tag stampato!
console.log(`[BOTTO · Sanitize Songs] File audio verificati: ${okCount}/${files.length}`)
if (okCount > 0) {
  console.log(`Durata clip: min ${minDur.toFixed(1)} s · max ${maxDur.toFixed(1)} s`)
  console.log(`File ripuliti da tag ID3 / copertine rivelatrici: ${cleanedCount}`)
}
if (failed.length > 0) {
  console.error(`File con problemi (${failed.length}): ${failed.join(', ')}`)
  process.exit(1)
}
