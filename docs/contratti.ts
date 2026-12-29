// BOTTO! · Proposta di contratto v0.2. Solo tipi, nessuna dipendenza.
// Le implementazioni e gli schemi per la validazione runtime sono lavoro di integrazione.
export type GameId = 'higher' | 'price' | 'takes' | 'herd' | 'cards' | 'hues' | 'song'
// cards è l’intermezzo Casse e non è selezionabile come gioco autonomo.
export type PlayableId = Exclude<GameId, 'cards'>
export type Mode = { kind: 'party' } | { kind: 'single', game: PlayableId }
export type SessionRequest = { commandId: Id } & (
  | { action: 'start', mode: Mode }
  | { action: 'resumeSession', sessionId: Id }
  | { action: 'rematch', sessionId: Id }
  | { action: 'returnToLobby', sessionId: Id }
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
  cards: { slot: 0 | 1 | 2 }
  hues: { clueReady: true } | { row: number, col: number }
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
export type Control = { kind: 'admin', sessionId: Id, commandId: Id, expectedRevision: number } & (
  | { action: 'pause' | 'resume' | 'example' | 'skip' | 'extend15' | 'finishAtBreak' | 'discardTake' }
  | { action: 'muteJokes', value: boolean }
  | { action: 'merge', roundId: Id, groupIds: Id[] }
)
export type Prompt =
  | { kind: 'wait', message: string }
  | { kind: 'buttons', choices: { id: string, label: string }[] }
  | { kind: 'money', currency: 'EUR', maxCents: number }
  | { kind: 'percent' }
  | { kind: 'text', maxLength: number }
  | { kind: 'cards' } // Tre casse mostrate da sinistra a destra
  | { kind: 'clue', swatch: string }
  | { kind: 'grid', swatches: string[][] }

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
export type Snapshot = Clock & (
  | { role: 'tv', board: Json, cues: Cue[] }
  | { role: 'player', playerId: PlayerId, prompt: Prompt, answered: boolean, points: number }
  | { role: 'admin', actions: Control['action'][], review: Json }
)
// NOTE: gli oggetti Json richiedono schemi espliciti del modulo e test di riservatezza.
// role admin abilita una seconda vista, separata da quella del giocatore.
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
  // Il server genera una volta sola i dati casuali e li conserva con la domanda.
  draws: readonly number[]
}
export interface Outcome {
  // Valori intermedi in [0,1] per i giochi normali. Solo cards usa bonus fissi.
  fractions: Record<PlayerId, number>
  cardBonus?: { playerId: PlayerId, points: 0 | 25 | 50 }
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
  // Stato serializzabile, funzioni pure. Il motore valida turno e identità.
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

