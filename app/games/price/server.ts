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
  computePriceFraction,
  PRICE_GAME_ID,
  PRICE_MAX_CENTS,
  PRICE_MIN_PLAYERS,
  type AspectRatioKind,
  type PriceBoardView,
  type PriceRevealData,
  type PriceRevealEntry,
} from './public.js'

/**
 * Scheda privata lato server per una domanda di Il prezzo giusto.
 * I campi sensibili (priceCents, sourceUrl, verificationDate) non vanno mai esposti prima del reveal.
 */
export interface PriceQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  itemTitle: string
  assetId: string
  assetPath: string
  aspectRatio: AspectRatioKind
  currency: 'EUR'
  priceCents: number
  sourceLabel: string
  sourceUrl: string | null
  verificationDate: string
  tags: string[]
  [key: string]: Json
}

export interface PriceState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: PriceQuestionPrivate
  estimates: Record<PlayerId, number>
  resolved: boolean
  [key: string]: Json
}

function buildReveal(state: PriceState): PriceRevealData {
  const target = state.question.priceCents
  const entries: PriceRevealEntry[] = Object.entries(state.estimates).map(([playerId, cents]) => ({
    playerId,
    cents,
    diffCents: cents - target,
    fraction: computePriceFraction(cents, target),
  }))

  entries.sort((a, b) => {
    const absDiff = Math.abs(a.diffCents) - Math.abs(b.diffCents)
    if (absDiff !== 0) return absDiff
    return a.playerId.localeCompare(b.playerId)
  })

  const minAbsDiff = entries.length > 0 ? Math.abs(entries[0]!.diffCents) : null
  const closestPlayerIds =
    minAbsDiff === null
      ? []
      : entries.filter((e) => Math.abs(e.diffCents) === minAbsDiff).map((e) => e.playerId)

  return {
    targetPriceCents: target,
    currency: state.question.currency,
    estimates: entries,
    closestPlayerIds,
    isDemo: state.question.isDemo,
    sourceLabel: state.question.sourceLabel,
  }
}

export const priceGameModule: GameModule<'price', PriceState, PriceQuestionPrivate> = {
  id: PRICE_GAME_ID,
  minimumPlayers: PRICE_MIN_PLAYERS,

  create(context: Context, content: PriceQuestionPrivate): PriceState {
    if (!Number.isInteger(content.priceCents) || content.priceCents <= 0) {
      throw new Error(`Invalid priceCents for question ${content.id}`)
    }
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      estimates: {},
      resolved: false,
    }
  },

  board(state: PriceState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const view: PriceBoardView = {
      kind: 'price',
      isDemo: state.question.isDemo,
      questionPrompt: 'Quanto chiede il venditore?',
      itemTitle: state.question.itemTitle,
      assetUrl: `/media/price/${encodeURIComponent(state.question.assetId)}`,
      aspectRatio: state.question.aspectRatio,
      answeredCount: Object.keys(state.estimates).length,
      eligibleCount: state.eligible.length,
      reveal: showReveal ? buildReveal(state) : null,
    }
    // Pick the widest spread without consulting the answer. Keep seat order on TV.
    if (phase === 'locked' && view.answeredCount >= 2) {
      const bids = state.eligible.filter(id => id in state.estimates)
        .map(playerId => ({ playerId, cents: state.estimates[playerId]! }))
      const sorted = [...bids].sort((a, b) => a.cents - b.cents)
      view.preview = bids.filter(b => b === sorted[0] || b === sorted.at(-1))
    }
    return view as unknown as Json
  },

  prompt(state: PriceState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: entri dal prossimo quesito.' }
    }
    if (id in state.estimates) {
      return { kind: 'wait', message: 'Ricevuta. Guarda la TV.' }
    }
    return {
      kind: 'money',
      currency: state.question.currency,
      maxCents: PRICE_MAX_CENTS,
    }
  },

  validate(state: PriceState, id: PlayerId, data: unknown): data is InputMap['price'] {
    if (!state.eligible.includes(id)) return false
    if (id in state.estimates) return false
    if (typeof data !== 'object' || data === null) return false
    const cents = (data as { cents?: unknown }).cents
    if (typeof cents !== 'number' || !Number.isInteger(cents)) return false
    return cents >= 1 && cents <= PRICE_MAX_CENTS
  },

  answer(state: PriceState, id: PlayerId, data: InputMap['price']): Step<PriceState> {
    if (!state.eligible.includes(id) || id in state.estimates) {
      return { state, action: 'stay' }
    }
    const nextEstimates: Record<PlayerId, number> = {
      ...state.estimates,
      [id]: data.cents,
    }
    const nextState: PriceState = {
      ...state,
      estimates: nextEstimates,
    }
    const allAnswered =
      nextState.eligible.length > 0 &&
      nextState.eligible.every((playerId) => playerId in nextEstimates)
    return {
      state: nextState,
      action: allAnswered ? 'resolve' : 'stay',
    }
  },

  tick(state: PriceState, event: Tick): Step<PriceState> {
    if (event.kind === 'deadline') {
      return {
        state: { ...state, resolved: true },
        action: 'resolve',
      }
    }
    if (event.kind === 'left') {
      // Chi si scollega dopo aver risposto conserva la risposta; se non ha risposto,
      // il timer scade comunque regolarmente senza bloccare la stanza.
      return { state, action: 'stay' }
    }
    return { state, action: 'stay' }
  },

  score(state: PriceState): Outcome {
    const fractions: Record<PlayerId, number> = {}
    const facts: { id: string, data: Json }[] = []
    const target = state.question.priceCents

    for (const playerId of state.eligible) {
      const est = state.estimates[playerId]
      if (typeof est === 'number') {
        const fraction = computePriceFraction(est, target)
        fractions[playerId] = fraction
        if (est === target) {
          facts.push({
            id: 'price.exact',
            data: { playerId, priceCents: target },
          })
        } else if (est >= target * 10 && state.question.tags.includes('lamp')) {
          facts.push({
            id: 'price.overestimate',
            data: { playerId, estimateCents: est, priceCents: target, tag: 'lamp' },
          })
        }
      } else {
        fractions[playerId] = 0
      }
    }

    return {
      fractions,
      facts,
      reveal: buildReveal(state) as unknown as Json,
    }
  },
}
