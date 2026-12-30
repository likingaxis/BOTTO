import type {
  AwardItem,
  Cue,
  GameId,
  IntermezzoVariant,
  Mode,
  PartyLength,
  Phase,
  PlayableId,
  PlayerId,
  PlayerPersonalOutcome,
} from '../shared/contracts.js'
import {
  PRICE_EXAMPLE_MS,
  PRICE_DRAW_DURATION_MS,
  PRICE_INTRO_DURATION_MS,
  PRICE_OPEN_DURATION_MS,
  PRICE_REVEAL_DRAMATIC_DURATION_MS,
  PRICE_REVEAL_DURATION_MS,
  PRICE_STANDINGS_DURATION_MS,
} from '../games/price/public.js'
import type { PriceQuestionPrivate, PriceState } from '../games/price/server.js'
import { HIGHER_OPEN_DURATION_MS, HIGHER_INTRO_DURATION_MS } from '../games/higher/public.js'
import type { HigherQuestionPrivate, HigherState } from '../games/higher/server.js'
import { TAKES_ESTIMATE_DURATION_MS, TAKES_VOTE_DURATION_MS } from '../games/takes/public.js'
import type { TakesQuestionPrivate, TakesState } from '../games/takes/server.js'
import { HERD_LOCK_MERGE_DURATION_MS, HERD_OPEN_DURATION_MS } from '../games/herd/public.js'
import type { HerdQuestionPrivate, HerdState } from '../games/herd/server.js'
import {
  SONG_ATTEMPT_COOLDOWN_MS,
  SONG_INVITE_DURATION_MS,
  SONG_LISTEN_DURATION_MS,
  SONG_PERFORM_DURATION_MS,
  SONG_VOTE_DURATION_MS,
} from '../games/song/public.js'
import type { SongQuestionPrivate, SongState } from '../games/song/server.js'
import { HUES_CLUE_DURATION_MS, HUES_GUESS_DURATION_MS } from '../games/hues/public.js'
import type { HuesQuestionPrivate, HuesState } from '../games/hues/server.js'
import { CUPS_PEEK_DURATION_MS, CUPS_PICK_DURATION_MS } from '../games/cups/public.js'
import type { CupsRoundPrivate, CupsState } from '../games/cups/server.js'
import { YEAR_OPEN_DURATION_MS } from '../games/year/public.js'
import type { YearQuestionPrivate, YearState } from '../games/year/server.js'
import { ROLL_UPLOAD_DURATION_MS, ROLL_VOTE_DURATION_MS } from '../games/roll/public.js'
import type { RollQuestionPrivate, RollState } from '../games/roll/server.js'
import {
  SKETCH_DISCUSS_DURATION_MS,
  SKETCH_TURN_DURATION_MS,
  SKETCH_VOTE_DURATION_MS,
} from '../games/sketch/public.js'
import type { SketchQuestionPrivate, SketchState } from '../games/sketch/server.js'
import { AGE_CLUE_DURATION_MS, AGE_FIRST_DURATION_MS } from '../games/age/public.js'
import type { AgeQuestionPrivate, AgeState } from '../games/age/server.js'
import { FRAMES_STEP_DURATION_MS } from '../games/frames/public.js'
import type { FramesQuestionPrivate, FramesState } from '../games/frames/server.js'
import {
  BAND_PULL_DURATION_MS,
  BAND_SCRATCH_DURATION_MS,
  BAND_SPIN_DURATION_MS,
  CHESTS_CHOOSE_DURATION_MS,
} from '../games/intermezzo/public.js'
import type { ChestsState } from '../games/intermezzo/cards-server.js'
import type { BandSlotState } from '../games/intermezzo/band-slot-server.js'
import type { BottoDatabase } from './db.js'

export interface TimingConfig {
  drawMs: number
  introMs: number
  openMs: number
  higherOpenMs: number
  takesVoteMs: number
  takesEstimateMs: number
  herdOpenMs: number
  priceLockMs: number
  higherLockMs: number
  herdLockMergeMs: number
  songPrepareMs: number
  songListenMs: number
  songInviteMs: number
  songPerformMs: number
  songVoteMs: number
  songCooldownMs: number
  huesClueMs: number
  huesGuessMs: number
  cupsLockMs: number
  cupsPeekMs: number
  cupsPickMs: number
  cupsShuffleMsOverride?: number
  yearLockMs: number
  yearOpenMs: number
  rollUploadMs: number
  rollVoteMs: number
  sketchTurnMs: number
  sketchDiscussMs: number
  sketchVoteMs: number
  ageFirstMs: number
  ageClueMs: number
  framesStepMs: number
  chestsChooseMs: number
  bandScratchMs: number
  bandPullMs: number
  bandSpinMs: number
  revealMs: number
  revealDramaticMs: number
  standingsMs: number
  breakMs: number
  introRecallMs: number
  tvDisconnectGraceMs: number
}

export const GAME_FIRST_INTRO_MS: Record<PlayableId, number> = {
  higher: HIGHER_INTRO_DURATION_MS,
  price: PRICE_EXAMPLE_MS,
  takes: 12_000,
  herd: 8_000,
  hues: 8_000,
  song: 7_000,
  cups: 6_000,
  year: 7_000,
  roll: 9_000,
  sketch: 11_000,
  age: 8_000,
  frames: 8_000,
}

export const DEFAULT_TIMINGS: TimingConfig = {
  drawMs: PRICE_DRAW_DURATION_MS,
  introMs: PRICE_INTRO_DURATION_MS,
  openMs: PRICE_OPEN_DURATION_MS,
  higherOpenMs: HIGHER_OPEN_DURATION_MS,
  takesVoteMs: TAKES_VOTE_DURATION_MS,
  takesEstimateMs: TAKES_ESTIMATE_DURATION_MS,
  herdOpenMs: HERD_OPEN_DURATION_MS,
  priceLockMs: 2_000,
  higherLockMs: 1_700,
  herdLockMergeMs: HERD_LOCK_MERGE_DURATION_MS,
  songPrepareMs: 6_000,
  songListenMs: SONG_LISTEN_DURATION_MS,
  songInviteMs: SONG_INVITE_DURATION_MS,
  songPerformMs: SONG_PERFORM_DURATION_MS,
  songVoteMs: SONG_VOTE_DURATION_MS,
  songCooldownMs: SONG_ATTEMPT_COOLDOWN_MS,
  huesClueMs: HUES_CLUE_DURATION_MS,
  huesGuessMs: HUES_GUESS_DURATION_MS,
  cupsLockMs: 2000,
  cupsPeekMs: CUPS_PEEK_DURATION_MS,
  cupsPickMs: CUPS_PICK_DURATION_MS,
  yearLockMs: 1800,
  yearOpenMs: YEAR_OPEN_DURATION_MS,
  rollUploadMs: ROLL_UPLOAD_DURATION_MS,
  rollVoteMs: ROLL_VOTE_DURATION_MS,
  sketchTurnMs: SKETCH_TURN_DURATION_MS,
  sketchDiscussMs: SKETCH_DISCUSS_DURATION_MS,
  sketchVoteMs: SKETCH_VOTE_DURATION_MS,
  ageFirstMs: AGE_FIRST_DURATION_MS,
  ageClueMs: AGE_CLUE_DURATION_MS,
  framesStepMs: FRAMES_STEP_DURATION_MS,
  chestsChooseMs: CHESTS_CHOOSE_DURATION_MS,
  bandScratchMs: BAND_SCRATCH_DURATION_MS,
  bandPullMs: BAND_PULL_DURATION_MS,
  bandSpinMs: BAND_SPIN_DURATION_MS,
  revealMs: PRICE_REVEAL_DURATION_MS,
  revealDramaticMs: PRICE_REVEAL_DRAMATIC_DURATION_MS,
  standingsMs: PRICE_STANDINGS_DURATION_MS,
  breakMs: 120_000,
  introRecallMs: 3_500,
  tvDisconnectGraceMs: 5_000,
}

export type ActiveModuleState =
  | { kind: 'price', data: PriceState }
  | { kind: 'higher', data: HigherState }
  | { kind: 'takes', data: TakesState }
  | { kind: 'herd', data: HerdState }
  | { kind: 'song', data: SongState }
  | { kind: 'hues', data: HuesState }
  | { kind: 'cups', data: CupsState }
  | { kind: 'year', data: YearState }
  | { kind: 'roll', data: RollState }
  | { kind: 'sketch', data: SketchState }
  | { kind: 'age', data: AgeState }
  | { kind: 'frames', data: FramesState }
  | { kind: 'cards', variant: 'chests', data: ChestsState }
  | { kind: 'cards', variant: 'bandSlot', data: BandSlotState }

export interface PlayerAwardStats {
  responseTotalMs: number
  responseCount: number
  lastToAnswerCount: number
  herdWins: number
  pinkCowCount: number
  oracleHits: number
  luckyWins: number
  songWins: number
  bestPriceDiffCents: number | null
  worstPriceDiffCents: number | null
}

export interface PersistedSessionState {
  label?: string | null
  game: GameId | null
  roundId: string | null
  stepId: string | null
  stepName: string | null
  stepSeq: number
  questionIndex: number
  questionTotal: number
  gameSchedule: PlayableId[]
  scheduleIndex: number
  partyLength?: PartyLength
  basePartyGames?: PlayableId[]
  cupsExtra?: boolean
  profileColors?: Record<string, number>
  blockCount?: number
  blockBoundaryIndices?: number[]
  lastExtendedBlock?: number | null
  gameQueueCursors?: Partial<Record<PlayableId, number>>
  seenGameIntros?: PlayableId[]
  cancelledInManche?: number
  mancheEarnedPoints?: Record<PlayerId, number>
  intermezzoVariant: IntermezzoVariant
  intermezzoDone: boolean
  priorIntermezzoCounts: Record<PlayerId, number>
  mancheAnsweredPlayerIds: PlayerId[]
  comebackBonusEnabled: boolean
  firstGameStarted: boolean
  comebackEligibleIds: PlayerId[]
  comebackAwardedIds: PlayerId[]
  enableFinale: boolean
  inFinale: boolean
  finaleIndex: number
  finaleTotal: number
  finishAtBreakRequested: boolean
  exactPriceHits: PlayerId[]
  usedPriceIds: string[]
  pinkCowHits: PlayerId[]
  bestSingleDelta: { playerId: PlayerId, delta: number } | null
  stepOpenedAtMs?: number | null
  stepAnswerOrder?: PlayerId[]
  playerStats?: Record<PlayerId, PlayerAwardStats>
  awards: AwardItem[]
  priceQueue: PriceQuestionPrivate[]
  higherQueue: HigherQuestionPrivate[]
  takesQueue: TakesQuestionPrivate[]
  herdQueue: HerdQuestionPrivate[]
  songQueue: SongQuestionPrivate[]
  huesQueue: HuesQuestionPrivate[]
  cupsQueue: CupsRoundPrivate[]
  yearQueue: YearQuestionPrivate[]
  rollQueue: RollQuestionPrivate[]
  sketchQueue: SketchQuestionPrivate[]
  ageQueue: AgeQuestionPrivate[]
  framesQueue: FramesQuestionPrivate[]
  activeModule: ActiveModuleState | null
  roundResolved: boolean
  roundFractionSums: Record<PlayerId, number>
  roundCreditedPoints: Record<PlayerId, number>
  songLastAttemptAtMs: Record<PlayerId, number>
  lastPersonalOutcomes: Record<PlayerId, PlayerPersonalOutcome>
  muteJokes: boolean
  showQrOverride: boolean
  cues: Cue[]
}

export interface RuntimePlayer {
  playerId: PlayerId
  resumeToken: string
  name: string
  avatarId: string
  selfieUrl: string | null
  spectator: boolean
  missedQuestions: number
  points: number
  lastDelta: number
  connected: boolean
  createdAtMs: number
}

export interface RuntimeSession {
  id: string
  mode: Mode
  status: 'active' | 'paused' | 'ended'
  phase: Phase
  revision: number
  paused: boolean
  remainingMs: number | null
  closesAtMs: number | null
  createdAtMs: number
  updatedAtMs: number
  state: PersistedSessionState
  players: Map<PlayerId, RuntimePlayer>
}

export interface EngineCallbacks {
  onBroadcast: (sessionId: string) => void
  onSessionSwitched?: (sessionId: string | null) => void
  onPurgeSessionMedia?: (sessionId: string) => void
}

export interface ContentProviders {
  price?: () => PriceQuestionPrivate[]
  higher?: () => HigherQuestionPrivate[]
  takes?: () => TakesQuestionPrivate[]
  herd?: () => HerdQuestionPrivate[]
  song?: () => SongQuestionPrivate[]
  hues?: () => HuesQuestionPrivate[]
  cups?: () => CupsRoundPrivate[]
  year?: () => YearQuestionPrivate[]
  roll?: () => RollQuestionPrivate[]
  sketch?: () => SketchQuestionPrivate[]
  age?: () => AgeQuestionPrivate[]
  frames?: () => FramesQuestionPrivate[]
}

export interface VoteDiagnosticEntry {
  atMs: number
  phase: Phase
  game: GameId | null
  roundId: string | null
  stepId: string | null
  playerId: PlayerId
  connected: boolean
  spectator: boolean
  inEligible: boolean
  commandId: string
  receiptOk: boolean
  receiptCode: string
}

export interface EngineOptions {
  db: BottoDatabase
  lanUrl: string
  qrSvg: string
  backupDir?: string
  recapDir?: string
  timings?: Partial<TimingConfig>
  questionsProvider?: () => PriceQuestionPrivate[]
  contentProviders?: ContentProviders
  pairingCode?: string
  now?: () => number
  drawsProvider?: (count: number) => number[]
  validateSelfieUrl?: (url: string) => boolean
  callbacks?: EngineCallbacks
}
