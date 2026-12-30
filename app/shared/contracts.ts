// BOTTO! · Copia operativa dei contratti v0.2 + estensioni T01 e Blocco A (multi-gioco e intermezzi).
// Le interfacce base derivano fedelmente da BOTTO/docs/contratti.ts e restano retrocompatibili con T01/T02.

export type GameId =
  | 'higher'
  | 'price'
  | 'takes'
  | 'herd'
  | 'cards'
  | 'hues'
  | 'song'
  | 'cups'
  | 'year'
  | 'roll'
  | 'sketch'
  | 'age'
  | 'frames'
// cards identifica il canale intermezzo (varianti: Casse o La slot delle bande), mai selezionabile come gioco autonomo.
export type PlayableId = Exclude<GameId, 'cards'>
export type IntermezzoVariant = 'off' | 'chests' | 'bandSlot'
export type PartyLength = 'short' | 'hour'
export type BandSymbol = 'lemon' | 'cherry' | 'watermelon'

export type Mode = { kind: 'party' } | { kind: 'single', game: PlayableId }
export interface BottoSettingsDto {
  audio: { voice: number, music: number, fx: number, quiz: number }
  screen: { quality: 'auto' | 'high' | 'medium' | 'essential', reducedMotion: boolean }
  party: {
    jokes: boolean
    intermezzo: IntermezzoVariant
    comebackBonus: boolean
    questionsPerRound?: number
    enabledGames?: PlayableId[]
    partyLength?: PartyLength
  }
}

export interface AwardItem {
  id: string
  title: string
  subtitle: string
  playerIds: PlayerId[]
}

export type SessionRequest = { commandId: Id } & (
  | {
      action: 'start'
      mode: Mode
      questionCount?: number
      partyGames?: PlayableId[]
      partyLength?: PartyLength
      intermezzo?: IntermezzoVariant
      comebackBonus?: boolean
      enableFinale?: boolean
    }
  | { action: 'resumeSession', sessionId: Id }
  | { action: 'rematch', sessionId: Id }
  | { action: 'returnToLobby', sessionId: Id, purgeMedia?: boolean }
  | { action: 'renameSession', sessionId: Id, label: string }
  | { action: 'deleteSession', sessionId: Id }
  | { action: 'clearSavedSessions' }
)
export type Phase = 'lobby' | 'draw' | 'intro' | 'open' | 'locked' | 'reveal'
  | 'standings' | 'break' | 'finale' | 'awards' | 'end'
export type PlayerId = string
export type Id = string
export type Expr = 'smile' | 'wink' | 'flat' | 'joy' | 'think' | 'wow'
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

export interface InputMap {
  higher: { pick: 'higher' | 'lower' }
  price: { cents: number }
  song: { title: string } | { sing: boolean } | { finished: true } | { good: boolean }
  takes: { vote: boolean } | { percent: number }
  herd: { word: string }
  // cards.slot = Casse (0|1|2); bandAction = La slot delle bande ('reveal' | 'spin')
  cards: { slot: 0 | 1 | 2 } | { bandAction: 'reveal' } | { bandAction: 'spin' }
  hues: { clueReady: true } | { row: number, col: number }
  cups: { slot: number }
  year: { year: number }
  roll: { photoUrl: string } | { pass: true } | { votePhotoNumber: number }
  sketch: { points: { x: number, y: number }[] } | { accusePlayerId: PlayerId }
  age: { bandIndex: number, step?: 'first' | 'clue' }
  frames: { title: string, step?: 'frame1' | 'frame2' | 'frame3' }
}

export type Answer = {
  [K in GameId]: {
    kind: 'answer', game: K, sessionId: Id, roundId: Id, stepId: Id,
    commandId: Id, payload: InputMap[K]
  }
}[GameId]

export type Receipt = { commandId: Id, revision: number } & (
  | { ok: true, acceptedAtMs: number, triesLeft?: number }
  | { ok: false, code: 'closed' | 'stale' | 'forbidden' | 'invalid' | 'paused' | 'already_answered' }
)

export type ControlAction =
  | 'pause'
  | 'resume'
  | 'example'
  | 'skip'
  | 'extendReveal10'
  | 'extend15'
  | 'finishAtBreak'
  | 'discardTake'
  | 'startRound'
  | 'muteJokes'
  | 'toggleQr'
  | 'merge'

export type Control = { kind: 'admin', sessionId: Id, commandId: Id, expectedRevision: number } & (
  | { action: 'pause' | 'resume' | 'example' | 'skip' | 'extendReveal10' | 'extend15' | 'finishAtBreak' | 'discardTake' | 'startRound' }
  | { action: 'muteJokes', value: boolean }
  | { action: 'toggleQr', value: boolean }
  | { action: 'merge', roundId: Id, groupIds: Id[] }
)

export type Prompt =
  | { kind: 'wait', message: string }
  | { kind: 'buttons', title?: string, choices: { id: string, label: string }[] }
  | { kind: 'money', currency: 'EUR', maxCents: number }
  | { kind: 'percent', title?: string }
  | { kind: 'text', maxLength: number, title?: string, placeholder?: string, triesLeft?: number }
  | { kind: 'cards' }
  | { kind: 'bandScratch', symbol: BandSymbol, label: string, revealed: boolean }
  | { kind: 'bandSpin', symbol: BandSymbol, label: string, canSpin: boolean }
  | { kind: 'clue', swatch: string }
  | { kind: 'grid', swatches: string[][] }
  | { kind: 'year', minYear: number, maxYear: number, title?: string }
  | { kind: 'rollUpload', prompt: string, allowPass: true }
  | { kind: 'rollVote', choices: { photoNumber: number, photoId: string, url: string }[] }
  | {
      kind: 'sketchDraw'
      category: string
      secretWord: string | null
      color: string
      maxPoints: number
      strokes: { playerId: PlayerId, color: string, turnIndex: number, points: { x: number, y: number }[] }[]
    }
  | { kind: 'sketchVote', category: string, isRunoff: boolean, candidates: PlayerId[] }
  | {
      kind: 'ageDial'
      clueLimit: number
      stepName: 'first' | 'clue'
      title: string
      clueText: string | null
      bands: { index: number, min: number, max: number | null, label: string }[]
      maxScorePercent: number
    }
  | { kind: 'framesGuess', stepName: 'frame1' | 'frame2' | 'frame3', frameIndex: 1 | 2 | 3, maxLength: number }

export interface Clock {
  sessionId: Id
  mode: Mode
  revision: number
  game: GameId | null
  roundId: Id | null
  stepId: Id | null
  stepName: string | null
  phase: Phase
  serverNowMs: number
  closesAtMs: number | null
  paused: boolean
  remainingMs: number | null
}

export interface PlayerPublicInfo {
  playerId: PlayerId
  name: string
  avatarId: string
  color?: number
  selfieUrl: string | null
  connected: boolean
  spectator: boolean
  points: number
  lastDelta: number
  rank: number
}

export interface OutcomePeerInfo {
  playerId: PlayerId
  name: string
  avatarId: string
  selfieUrl: string | null
}

export interface HigherOutcomeDetail {
  termA: string
  valueA: number
  termB: string
  valueB: number
  metricLabel: string
  periodLabel: string
  correctPick: 'higher' | 'lower'
  playerPick: 'higher' | 'lower' | null
}

export type PersonalOutcomeStatus = 'correct' | 'partial' | 'wrong' | 'missed' | 'spectator'

export interface PlayerPersonalOutcome {
  groupResult?: { correct: number; total: number }
  game: GameId
  roundId: Id
  stepId: Id
  answered: boolean
  status?: PersonalOutcomeStatus
  summary: string
  choiceLabel?: string | null
  solutionLabel?: string | null
  comparison?: HigherOutcomeDetail | null
  /** Altri giocatori con la stessa scelta pubblica (sempre vuoto per voti anonimi come Hot Take). */
  peers?: OutcomePeerInfo[]
  peersTotalCount?: number
  playerCount?: number
  estimateCents: number | null
  targetPriceCents: number | null
  fraction: number | null
  pointsDelta: number
  totalPoints: number
  rank: number
  tied: boolean
}

export type Snapshot = Clock & (
  | {
      role: 'tv'
      board: Json
      cues: Cue[]
      players: PlayerPublicInfo[]
      minimumPlayers: number
      questionIndex: number
      questionTotal: number
      lanUrl: string
      qrSvg: string
      showQr: boolean
      introVariant?: 'first' | 'recall'
      blockInfo?: {
        currentBlock: number
        totalBlocks: number
      }
    }
  | {
      role: 'player'
      playerId: PlayerId
      playerName: string
      avatarId: string
      color?: number
      allowsOpinion?: boolean
      selfieUrl?: string | null
      spectator: boolean
      prompt: Prompt
      answered: boolean
      points: number
      rank: number
      tied: boolean
      playerCount?: number
      questionIndex?: number
      questionTotal?: number
      lastOutcome: PlayerPersonalOutcome | null
      isAdminPaired: boolean
      blockInfo?: {
        currentBlock: number
        totalBlocks: number
      }
    }
  | {
      role: 'admin'
      actions: Control['action'][]
      review: Json
      players: PlayerPublicInfo[]
      minimumPlayers: number
      canStart: boolean
      showQr: boolean
      questionIndex: number
      questionTotal: number
      guestTakes?: { id: string, statement: string }[]
      blockInfo?: {
        currentBlock: number
        totalBlocks: number
        canExtend15: boolean
        lowReserveGames: PlayableId[]
      }
    }
)

export interface Cue {
  id: Id
  atMs: number
  expiresAtMs: number
  type: 'focus' | 'enter' | 'lock' | 'reveal' | 'rank' | 'joke' | 'leave'
  face?: Expr
  assetId?: Id
  caption?: string
}

export interface Context {
  sessionId: Id
  roundId: Id
  active: readonly PlayerId[]
  mode: Mode
  priorScores: Readonly<Record<PlayerId, number>>
  draws: readonly number[]
}

export interface Outcome {
  fractions: Record<PlayerId, number>
  cardBonus?: { playerId: PlayerId, points: 0 | 25 | 50 }
  // Elenco accrediti per intermezzi multi-beneficiario (La slot delle bande: +5 o +10 per componente)
  groupBonuses?: { playerId: PlayerId, points: number, reason: string }[]
  facts: { id: string, data: Json }[]
  reveal: Json
}

export type Tick =
  | { kind: 'deadline' }
  | { kind: 'audio', status: 'started' | 'failed' }
  | { kind: 'left', playerId: PlayerId }
  | { kind: 'merge', groupIds: Id[] }

export type Step<S> = { state: S, action: 'stay' | 'nextStep' | 'lock' | 'resolve' }

export interface GameModule<K extends GameId, S extends Json, Q extends Json> {
  id: K
  minimumPlayers: number
  create(context: Context, content: Q): S
  board(state: S, phase: Phase): Json
  prompt(state: S, id: PlayerId): Prompt
  validate(state: S, id: PlayerId, data: unknown): data is InputMap[K]
  answer(state: S, id: PlayerId, data: InputMap[K]): Step<S>
  tick(state: S, event: Tick): Step<S>
  score(state: S): Outcome
}

export interface TvScene {
  prepare(signal: AbortSignal): Promise<void>
  sync(view: Extract<Snapshot, { role: 'tv' }>): void
  render(elapsedMs: number, deltaMs: number): void
  dispose(): void
}

// --- Estensioni T01 di trasporto, check-in, abbinamento regia e riepilogo sessioni ---

export interface JoinRequest {
  name: string
  avatarId: string
  color?: number
  selfieUrl?: string | null
  resumeToken?: string
  sessionId?: Id
}

export interface JoinResponse {
  ok: true
  sessionId: Id
  playerId: PlayerId
  resumeToken: string
  name: string
  avatarId: string
  selfieUrl: string | null
}

export interface JoinErrorResponse {
  ok: false
  code: 'no_session' | 'invalid' | 'session_ended'
  message: string
}

export interface PairRequest {
  code: string
  adminToken?: string
}

export interface PairResponse {
  ok: true
  adminToken: string
}

export interface PairErrorResponse {
  ok: false
  code: 'invalid_code' | 'forbidden'
  message: string
}

export interface ResyncRequest {
  role: 'tv' | 'player' | 'admin'
  sessionId?: Id
}

export interface SavedSessionSummary {
  sessionId: Id
  label?: string | null
  mode: Mode
  phase: Phase
  game: GameId | null
  paused: boolean
  playerCount: number
  createdAtMs?: number
  updatedAtMs: number
  resumable: boolean
}

export interface HostInfoResponse {
  lanUrl: string
  localUrl: string
  qrSvg: string
  pairingCode: string
  activeSession: SavedSessionSummary | null
  resumableParty: SavedSessionSummary | null
  savedSessions: SavedSessionSummary[]
  settings: BottoSettingsDto
  availableGames: {
    id: PlayableId
    title: string
    subtitle: string
    minimumPlayers: number
    iconPath: string
  }[]
  diagnostics: {
    priceQuestions: number
    higherQuestions: number
    takesQuestions: number
    herdQuestions: number
    songClips: number
    yearQuestions?: number
    rollPrompts?: number
    sketchWords?: number
    agePortraits?: number
    framesWorks?: number
    backupsCount: number
  }
}

export interface RebindRequest {
  code: string
}

export interface RebindCodeResponse {
  ok: true
  playerId: PlayerId
  playerName: string
  code: string
  expiresAtMs: number
}

// --- B6 · Schermata ingresso «Chi gioca?» (stile Netflix) ---

export interface RoomProfileInfo {
  playerId: PlayerId
  name: string
  avatarId: string
  selfieUrl: string | null
  connected: boolean
  spectator: boolean
  points: number
}

export interface RoomProfilesResponse {
  active: boolean
  sessionId: Id | null
  phase: Phase | null
  players: RoomProfileInfo[]
}

export interface ClaimRequest {
  playerId: PlayerId
  confirmTakeover?: boolean
}

export interface ClaimErrorResponse {
  ok: false
  code: 'no_session' | 'invalid' | 'session_ended' | 'not_found' | 'already_online'
  message: string
}
