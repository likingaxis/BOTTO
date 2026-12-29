import type { PlayerId } from '../../shared/contracts.js'

export const SONG_GAME_ID = 'song' as const
export const SONG_MIN_PLAYERS = 2
export const SONG_MAX_TITLE_ATTEMPTS = 3
export const SONG_ATTEMPT_COOLDOWN_MS = 1_000
export const SONG_LISTEN_DURATION_MS = 20_000
export const SONG_INVITE_DURATION_MS = 5_000
export const SONG_PERFORM_DURATION_MS = 12_000
export const SONG_VOTE_DURATION_MS = 7_000

export type SongStepName = 'prepare' | 'listen' | 'invite' | 'perform' | 'vote'

export interface SongRevealData {
  cancelledAudioFailed: boolean
  title: string
  artist: string
  winnerId: PlayerId | null
  performed: boolean
  yesVotes: number
  noVotes: number
  bonusAwarded: boolean
  isDemo: boolean
}

export interface SongBoardView {
  kind: 'song'
  isDemo: boolean
  stepName: SongStepName
  audioUrl: string
  winnerId: PlayerId | null
  questionPrompt: string
  votesReceived: number
  votersEligible: number
  reveal: SongRevealData | null
}

/**
 * Normalizza un titolo canzone rimuovendo maiuscole, accenti, apostrofi, punteggiatura e spazi ripetuti.
 * Nessun fuzzy matching in v1 (gara di velocità equa).
 */
export function normalizeSongTitle(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`´.,!?:;()[\]{}"“”–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
