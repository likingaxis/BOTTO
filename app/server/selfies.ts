import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const MAX_SELFIE_BYTES = 1_048_576 // 1 MB (Documento-tecnico.md §4)

const ALLOWED_MIME: Record<string, { ext: string, magic: (buf: Buffer) => boolean }> = {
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
 * Archiviazione temporanea locale delle miniature selfie (<= 1 MB, ID neutri senza nomi utente).
 * Le directory di sessione vengono cancellate alla chiusura definitiva della partita.
 */
export class SelfieStore {
  private readonly baseDir: string

  constructor(baseDir: string) {
    this.baseDir = resolve(baseDir)
  }

  saveDataUrl(
    sessionId: string,
    dataUrl: string,
  ): { ok: true, selfieId: string, url: string } | { ok: false, message: string } {
    const safeSession = sessionId.replace(/[^a-zA-Z0-9_-]/g, '')
    if (!safeSession) {
      return { ok: false, message: 'Sessione non valida.' }
    }

    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
    if (!match) {
      return { ok: false, message: 'Formato selfie non supportato (usa JPG, PNG o WebP).' }
    }

    const mime = match[1]!
    const spec = ALLOWED_MIME[mime]
    if (!spec) {
      return { ok: false, message: 'Formato immagine non consentito.' }
    }

    const buffer = Buffer.from(match[2]!, 'base64')
    if (buffer.length === 0 || buffer.length > MAX_SELFIE_BYTES) {
      return { ok: false, message: 'Immagine troppo grande (limite massimo 1 MB).' }
    }
    if (!spec.magic(buffer)) {
      return { ok: false, message: 'Contenuto immagine non valido.' }
    }

    const selfieId = `sf_${randomBytes(10).toString('hex')}.${spec.ext}`
    const dir = join(this.baseDir, safeSession)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, selfieId), buffer)

    return {
      ok: true,
      selfieId,
      url: `/media/selfie/${encodeURIComponent(safeSession)}/${encodeURIComponent(selfieId)}`,
    }
  }

  resolvePath(sessionId: string, selfieId: string): string | null {
    const safeSession = sessionId.replace(/[^a-zA-Z0-9_-]/g, '')
    const safeFile = selfieId.replace(/[^a-zA-Z0-9._-]/g, '')
    if (!safeSession || !safeFile || safeFile.includes('..')) return null
    const full = join(this.baseDir, safeSession, safeFile)
    return existsSync(full) ? full : null
  }

  hasUrl(url: string | null | undefined): boolean {
    if (!url) return false
    const match = /^\/media\/selfie\/([^/?#]+)\/([^/?#]+)$/.exec(url)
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
}
