import type { Json, PlayerId } from '../../shared/contracts.js'

export const ROLL_GAME_ID = 'roll' as const
export const ROLL_MIN_PLAYERS = 3
export const ROLL_UPLOAD_DURATION_MS = 45_000
export const ROLL_VOTE_DURATION_MS = 20_000
export const ROLL_PAGE_SIZE = 5
export const ROLL_MIN_PHOTOS = 2

export type RollStepName = 'upload' | 'vote'

export type RollInput =
  | { photoUrl: string }
  | { pass: true }
  | { votePhotoNumber: number }

export interface RollGalleryPhotoPublic {
  photoNumber: number
  photoId: string
  url: string
  [key: string]: Json
}

export type RollPrompt =
  | { kind: 'wait'; message: string }
  | { kind: 'rollUpload'; prompt: string; allowPass: true }
  | { kind: 'rollVote'; choices: RollGalleryPhotoPublic[] }

export interface RollRevealEntry {
  photoNumber: number
  photoId: string
  url: string
  authorPlayerId: PlayerId
  votes: number
  fraction: number
  [key: string]: Json
}

export interface RollRevealData {
  cancelledInsufficientPhotos: boolean
  entries: RollRevealEntry[]
  winnerPlayerIds: PlayerId[]
  maxVotes: number
  isDemo: boolean
  [key: string]: Json
}

export interface RollBoardView {
  kind: 'roll'
  questionId: string
  prompt: string
  category: string
  isDemo: boolean
  stepName: RollStepName
  submittedCount: number
  passedCount: number
  eligibleCount: number
  gallery: RollGalleryPhotoPublic[]
  pages: RollGalleryPhotoPublic[][]
  totalPages: number
  votedCount: number
  cancelledInsufficientPhotos: boolean
  reveal: RollRevealData | null
  [key: string]: Json
}

export function paginateRollGallery(
  gallery: readonly RollGalleryPhotoPublic[],
  pageSize = ROLL_PAGE_SIZE,
): RollGalleryPhotoPublic[][] {
  if (gallery.length === 0) return []
  const pages: RollGalleryPhotoPublic[][] = []
  for (let i = 0; i < gallery.length; i += pageSize) {
    pages.push(gallery.slice(i, i + pageSize))
  }
  return pages
}
