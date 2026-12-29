import type {
  Context,
  GameModule,
  InputMap,
  Json,
  Outcome,
  Phase,
  PlayerId,
  Prompt,
  Step,
  Tick,
} from '../../shared/contracts.js'
import {
  HERD_GAME_ID,
  HERD_MAX_WORD_LENGTH,
  HERD_MIN_PLAYERS,
  normalizeHerdWord,
  type HerdAnonymousGroup,
  type HerdBoardView,
  type HerdRevealData,
  type HerdRevealGroup,
  type HerdVariant,
} from './public.js'

export interface HerdQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  variant: HerdVariant
  promptText: string
  /** Mappa chiave normalizzata -> chiave canonica normalizzata */
  synonyms: Record<string, string>
  [key: string]: Json
}

export interface HerdGroupInternal {
  groupId: string
  canonicalKey: string
  displayLabel: string
  playerIds: PlayerId[]
  [key: string]: Json
}

export interface HerdState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: HerdQuestionPrivate
  rawAnswers: Record<PlayerId, string>
  groups: HerdGroupInternal[]
  locked: boolean
  resolved: boolean
  [key: string]: Json
}

function resolveCanonicalKey(raw: string, synonyms: Record<string, string>): string {
  const norm = normalizeHerdWord(raw)
  return synonyms[norm] ?? norm
}

function rebuildGroups(state: HerdState): HerdGroupInternal[] {
  const map = new Map<string, HerdGroupInternal>()
  let idx = 1
  for (const pid of state.eligible) {
    const raw = state.rawAnswers[pid]
    if (!raw) continue
    const key = resolveCanonicalKey(raw, state.question.synonyms)
    const existing = map.get(key)
    if (existing) {
      existing.playerIds.push(pid)
    } else {
      map.set(key, {
        groupId: `grp-${idx++}`,
        canonicalKey: key,
        displayLabel: raw.trim(),
        playerIds: [pid],
      })
    }
  }
  return [...map.values()].sort((a, b) => b.playerIds.length - a.playerIds.length || a.groupId.localeCompare(b.groupId))
}

function computeGroupFractions(variant: HerdVariant, groups: HerdGroupInternal[]): Map<string, number> {
  const result = new Map<string, number>()
  if (variant === 'gregge') {
    const maxSize = groups.reduce((m, g) => Math.max(m, g.playerIds.length), 0)
    for (const g of groups) {
      result.set(g.groupId, maxSize >= 2 && g.playerIds.length === maxSize ? 1 : 0)
    }
  } else {
    // Gemello: 2 uguali = 1, 3+ = 1/3, singolo = 0
    for (const g of groups) {
      const n = g.playerIds.length
      if (n === 2) result.set(g.groupId, 1)
      else if (n >= 3) result.set(g.groupId, 1 / 3)
      else result.set(g.groupId, 0)
    }
  }
  return result
}

export function getHerdAnonymousGroups(state: HerdState): HerdAnonymousGroup[] {
  return state.groups.map((g) => ({
    groupId: g.groupId,
    label: g.displayLabel,
    count: g.playerIds.length,
  }))
}

function buildReveal(state: HerdState): HerdRevealData {
  const groupFractions = computeGroupFractions(state.question.variant, state.groups)
  const hasMultiGroup = state.groups.some((g) => g.playerIds.length >= 2)
  const pinkCowPlayerIds: PlayerId[] = []

  const groups: HerdRevealGroup[] = state.groups.map((g) => {
    const isPinkCow = hasMultiGroup && g.playerIds.length === 1
    if (isPinkCow) pinkCowPlayerIds.push(...g.playerIds)
    return {
      groupId: g.groupId,
      label: g.displayLabel,
      playerIds: [...g.playerIds],
      fraction: groupFractions.get(g.groupId) ?? 0,
      isPinkCow,
    }
  })

  return {
    variant: state.question.variant,
    groups,
    pinkCowPlayerIds,
    isDemo: state.question.isDemo,
  }
}

export const herdGameModule: GameModule<'herd', HerdState, HerdQuestionPrivate> = {
  id: HERD_GAME_ID,
  minimumPlayers: HERD_MIN_PLAYERS,

  create(context: Context, content: HerdQuestionPrivate): HerdState {
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      rawAnswers: {},
      groups: [],
      locked: false,
      resolved: false,
    }
  },

  board(state: HerdState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const ruleHint =
      state.question.variant === 'gregge'
        ? 'GREGGE · Scrivi la risposta che daranno in più persone!'
        : 'GEMELLO · Cerca di fare una coppia esatta di 2 persone!'

    const view: HerdBoardView = {
      kind: 'herd',
      isDemo: state.question.isDemo,
      variant: state.question.variant,
      promptText: state.question.promptText,
      ...(typeof state.question.highlight === 'string' && state.question.highlight
        ? { highlight: state.question.highlight }
        : {}),
      ruleHint,
      answeredCount: Object.keys(state.rawAnswers).length,
      eligibleCount: state.eligible.length,
      lockedGroups: phase === 'locked' ? getHerdAnonymousGroups(state) : null,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: HerdState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: giochi dal prossimo quesito.' }
    }
    if (id in state.rawAnswers) {
      return { kind: 'wait', message: 'Risposta ricevuta. Guarda la TV!' }
    }
    return {
      kind: 'text',
      maxLength: HERD_MAX_WORD_LENGTH,
      title:
        state.question.variant === 'gregge'
          ? `Gregge · ${state.question.promptText}`
          : `Gemello (coppia esatta) · ${state.question.promptText}`,
      placeholder: 'Scrivi 1–32 caratteri…',
    }
  },

  validate(state: HerdState, id: PlayerId, data: unknown): data is InputMap['herd'] {
    if (state.locked || state.resolved) return false
    if (!state.eligible.includes(id)) return false
    if (id in state.rawAnswers) return false
    if (typeof data !== 'object' || data === null) return false
    const word = (data as { word?: unknown }).word
    if (typeof word !== 'string') return false
    const trimmed = word.trim()
    if (trimmed.length < 1 || trimmed.length > HERD_MAX_WORD_LENGTH) return false
    return normalizeHerdWord(trimmed).length > 0
  },

  answer(state: HerdState, id: PlayerId, data: InputMap['herd']): Step<HerdState> {
    if (state.locked || !state.eligible.includes(id) || id in state.rawAnswers) {
      return { state, action: 'stay' }
    }
    const nextRaw: Record<PlayerId, string> = { ...state.rawAnswers, [id]: data.word.trim() }
    const nextState: HerdState = { ...state, rawAnswers: nextRaw }
    nextState.groups = rebuildGroups(nextState)

    const allAnswered =
      nextState.eligible.length > 0 && nextState.eligible.every((pid) => pid in nextRaw)
    if (allAnswered) {
      const needsLock = nextState.groups.length >= 2
      return {
        state: { ...nextState, locked: true, resolved: !needsLock },
        action: needsLock ? 'lock' : 'resolve',
      }
    }
    return { state: nextState, action: 'stay' }
  },

  tick(state: HerdState, event: Tick): Step<HerdState> {
    if (event.kind === 'deadline') {
      if (!state.locked) {
        const groups = rebuildGroups(state)
        const needsLock = groups.length >= 2
        return {
          state: { ...state, groups, locked: true, resolved: !needsLock },
          action: needsLock ? 'lock' : 'resolve',
        }
      }
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }

    if (event.kind === 'merge') {
      // Fusione ammessa SOLO durante la finestra locked (prima della risoluzione)
      if (!state.locked || state.resolved || event.groupIds.length < 2) {
        return { state, action: 'stay' }
      }
      const uniqueIds = [...new Set(event.groupIds)]
      const targets = state.groups.filter((g) => uniqueIds.includes(g.groupId))
      if (targets.length < 2) return { state, action: 'stay' }

      const primary = targets[0]!
      const mergedPlayers = new Set<PlayerId>(primary.playerIds)
      for (let i = 1; i < targets.length; i += 1) {
        for (const pid of targets[i]!.playerIds) mergedPlayers.add(pid)
      }
      const mergedGroup: HerdGroupInternal = {
        ...primary,
        playerIds: [...mergedPlayers],
      }

      const remaining = state.groups.filter((g) => !uniqueIds.includes(g.groupId))
      const nextGroups = [mergedGroup, ...remaining].sort(
        (a, b) => b.playerIds.length - a.playerIds.length || a.groupId.localeCompare(b.groupId),
      )
      return {
        state: { ...state, groups: nextGroups },
        action: 'stay',
      }
    }

    return { state, action: 'stay' }
  },

  score(state: HerdState): Outcome {
    const groups = state.groups.length > 0 ? state.groups : rebuildGroups(state)
    const groupFractions = computeGroupFractions(state.question.variant, groups)
    const fractions: Record<PlayerId, number> = {}
    for (const pid of state.eligible) fractions[pid] = 0

    for (const g of groups) {
      const f = groupFractions.get(g.groupId) ?? 0
      for (const pid of g.playerIds) {
        fractions[pid] = f
      }
    }

    const reveal = buildReveal({ ...state, groups })
    const facts: { id: string, data: Json }[] = []
    if (reveal.pinkCowPlayerIds.length > 0) {
      facts.push({
        id: 'herd.pinkCow',
        data: { playerIds: reveal.pinkCowPlayerIds },
      })
    }

    return {
      fractions,
      facts,
      reveal: reveal as unknown as Json,
    }
  },
}
