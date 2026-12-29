import type { SongQuestionPrivate } from './server.js'

/**
 * In assenza di file audio locali autorizzati e verificati, il catalogo predefinito
 * restituisce un array vuoto in modo che il canale `song` si disattivi automaticamente
 * nella Piazza e nella Serata (come richiesto da PIANO.md e Minigiochi.md).
 */
export function loadLocalSongQuestions(): SongQuestionPrivate[] {
  return []
}
