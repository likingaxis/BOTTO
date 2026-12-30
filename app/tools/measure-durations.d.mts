import type { PlayableId } from '../shared/contracts.js'

export declare const DEFAULT_7_GAMES: PlayableId[]
export declare const ALL_12_GAMES: PlayableId[]

export interface DuplicateRecord {
  game: string
  contentId: string
  firstRoundId: string
  duplicateRoundId: string
}

export declare class ContentDuplicateTracker {
  readonly duplicates: DuplicateRecord[]
  readonly uniqueCount: number
  record(game: string, roundId: string, contentId: string): boolean
}

export interface DurationAuditOptions {
  partyGames: PlayableId[]
  partyLength?: 'short' | 'hour'
  questionCount?: number
  maxExtensions?: number
  playerCount?: number
  answerRatio?: number
  simulateDisconnects?: boolean
  simulatePause?: boolean
  simulateRestart?: boolean
}

export interface DurationAuditResult {
  label: string
  plannedMin: number
  timerMin: number
  pauseMin: number
  totalMin: number
  earlyFinishCount: number
  adminSkipCount: number
  uniqueContentIds: number
  duplicates: DuplicateRecord[]
  extensionsApplied: number
  sawFinale: boolean
  sawTutorialItem23: boolean
  gamesPlayed: PlayableId[]
  extrasPlayed: string[]
}

export declare function runDurationAudit(label: string, options: DurationAuditOptions): DurationAuditResult
