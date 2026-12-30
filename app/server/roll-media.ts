import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const MAX_ROLL_IMAGE_BYTES = 1_048_576 // 1 MB

const ALLOWED_MIME: Record<string, { ext: string; magic: (buf: Buffer) => boolean }> = {
  'image/jpeg': {
    ext: 'jpg',
    magic: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  'image/png': {
    ext: 'png',
    magic: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  'image/webp': {
    ext: 'webp',
    magic: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
}

/**
 * Rimuove i segmenti EXIF/APP1-APP15 e COM da un buffer JPEG per eliminare metadati personali (GPS/camera)
 * senza dipendenze native esterne.
 */
export function stripJpegMetadata(buf: Buffer): Buffer {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return buf
  const chunks: Buffer[] = [buf.subarray(0, 2)]
  let offset = 2
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      chunks.push(buf.subarray(offset))
      break
    }
    const marker = buf[offset + 1]!
    // SOS (Start of Scan 0xDA) o EOI (0xD9): copia il resto intatto
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buf.subarray(offset))
      break
    }
    const segLen = buf.readUInt16BE(offset + 2)
    if (segLen < 2 || offset + 2 + segLen > buf.length) {
      chunks.push(buf.subarray(offset))
      break
    }
    // Elimina APP1..APP15 (0xE1..0xEF, inclusi EXIF/XMP/ICC) e COM (0xFE)
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe
    if (!isMetadata) {
      chunks.push(buf.subarray(offset, offset + 2 + segLen))
    }
    offset += 2 + segLen
  }
  return Buffer.concat(chunks)
}

/**
 * Store temporaneo per le foto di Sfida Rullino (T08-B), separato dai selfie profilo.
 * - Validazione MIME + magic bytes + limite 1 MB
 * - Rimozione metadati EXIF per JPEG
 * - URL casuali validi solo per la sessione corrente
 * - Eliminazione automatica alla chiusura della sessione (mai inclusi in recap o portatile)
 */
export class RollMediaStore {
  private readonly baseDir: string

  constructor(baseDir: string) {
    this.baseDir = resolve(baseDir)
  }

  saveDataUrl(
    sessionId: string,
    dataUrl: string,
  ): { ok: true; photoId: string; url: string; bytes: number } | { ok: false; message: string } {
    const safeSession = sessionId.replace(/[^a-zA-Z0-9_-]/g, '')
    if (!safeSession) {
      return { ok: false, message: 'Sessione non valida.' }
    }

    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
    if (!match) {
      return { ok: false, message: 'Formato foto non supportato (usa JPG, PNG o WebP).' }
    }

    const mime = match[1]!
    const spec = ALLOWED_MIME[mime]
    if (!spec) {
      return { ok: false, message: 'Formato immagine non consentito.' }
    }

    let buffer: Buffer = Buffer.from(match[2]!, 'base64')
    if (buffer.length === 0 || buffer.length > MAX_ROLL_IMAGE_BYTES) {
      return { ok: false, message: 'Immagine troppo grande (limite massimo 1 MB).' }
    }
    if (!spec.magic(buffer)) {
      return { ok: false, message: 'Contenuto immagine non valido o corrotto.' }
    }

    if (mime === 'image/jpeg') {
      buffer = stripJpegMetadata(buffer)
    }

    const photoId = `rl_${randomBytes(12).toString('hex')}.${spec.ext}`
    const dir = join(this.baseDir, safeSession)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, photoId), buffer)

    return {
      ok: true,
      photoId,
      url: `/media/roll/${encodeURIComponent(safeSession)}/${encodeURIComponent(photoId)}`,
      bytes: buffer.length,
    }
  }

  resolvePath(sessionId: string, photoId: string): string | null {
    const safeSession = sessionId.replace(/[^a-zA-Z0-9_-]/g, '')
    const safeFile = photoId.replace(/[^a-zA-Z0-9._-]/g, '')
    if (!safeSession || !safeFile || safeFile.includes('..')) return null
    const full = join(this.baseDir, safeSession, safeFile)
    return existsSync(full) ? full : null
  }

  hasUrl(url: string | null | undefined): boolean {
    if (!url) return false
    const match = /^\/media\/roll\/([^/?#]+)\/([^/?#]+)$/.exec(url)
    if (!match) return false
    try {
      return this.resolvePath(decodeURIComponent(match[1]!), decodeURIComponent(match[2]!)) !== null
    } catch {
      return false
    }
  }

  cleanupSession(sessionId: string): void {
    const safeSession = sessionId.replace(/[^a-zA-Z0-9_-]/g, '')
    if (!safeSession) return
    const dir = join(this.baseDir, safeSession)
    if (existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  cleanupAll(): void {
    if (existsSync(this.baseDir)) {
      rmSync(this.baseDir, { recursive: true, force: true })
    }
  }
}
