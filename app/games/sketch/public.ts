import type { Json, PlayerId } from '../../shared/contracts.js'

export const SKETCH_GAME_ID = 'sketch' as const
export const SKETCH_MIN_PLAYERS = 4
export const SKETCH_TURN_DURATION_MS = 8_000
export const SKETCH_DISCUSS_DURATION_MS = 30_000
export const SKETCH_VOTE_DURATION_MS = 18_000
export const SKETCH_MIN_POINTS = 2
export const SKETCH_MAX_POINTS = 120

export const SKETCH_COLORS = [
  '#E53935',
  '#1E88E5',
  '#43A047',
  '#FB8C00',
  '#8E24AA',
  '#00897B',
  '#D81B60',
  '#3949AB',
  '#6D4C41',
  '#00ACC1',
  '#C0CA33',
  '#F4511E',
  '#5E35B1',
  '#039BE5',
  '#7CB342',
] as const

export type SketchStepName = 'draw' | 'discuss' | 'vote' | 'runoff'

export type SketchOutcomeKind =
  | 'infiltrator_caught'
  | 'infiltrator_escaped'
  | 'tie_no_award'
  | 'no_votes'
  | 'cancelled_infiltrator_left'

export interface SketchPoint {
  x: number
  y: number
  [key: string]: Json
}

export interface SketchStroke {
  playerId: PlayerId
  color: string
  turnIndex: number
  points: SketchPoint[]
  [key: string]: Json
}

export type SketchInput =
  | { points: SketchPoint[] }
  | { accusePlayerId: PlayerId }

export type SketchPrompt =
  | { kind: 'wait'; message: string; category: string; secretWord: string | null }
  | {
      kind: 'sketchDraw'
      category: string
      secretWord: string | null
      color: string
      maxPoints: number
      strokes: SketchStroke[]
    }
  | {
      kind: 'sketchVote'
      category: string
      isRunoff: boolean
      candidates: PlayerId[]
    }

export interface SketchRevealData {
  outcome: SketchOutcomeKind
  category: string
  word: string
  infiltratorPlayerId: PlayerId
  accusedPlayerId: PlayerId | null
  votes: Record<PlayerId, PlayerId>
  runoffVotes: Record<PlayerId, PlayerId> | null
  winnerPlayerIds: PlayerId[]
  isDemo: boolean
  [key: string]: Json
}

export interface SketchBoardView {
  kind: 'sketch'
  questionId: string
  category: string
  isDemo: boolean
  stepName: SketchStepName
  currentDrawerId: PlayerId | null
  currentTurnIndex: number
  totalTurns: number
  strokes: SketchStroke[]
  playerColors: Record<PlayerId, string>
  votedCount: number
  eligibleCount: number
  runoffCandidates: PlayerId[]
  cancelledInfiltratorLeft: boolean
  reveal: SketchRevealData | null
  [key: string]: Json
}

export function isValidSketchPoint(pt: unknown): pt is SketchPoint {
  if (typeof pt !== 'object' || pt === null) return false
  const { x, y } = pt as Record<string, unknown>
  return (
    typeof x === 'number' &&
    typeof y === 'number' &&
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= 0 &&
    x <= 1 &&
    y >= 0 &&
    y <= 1
  )
}
