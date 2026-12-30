import { higherLabels } from '../shared/controller.js'
import type {
  HigherOutcomeDetail,
  Json,
  Outcome,
  OutcomePeerInfo,
  PersonalOutcomeStatus,
  Phase,
  PlayerId,
  Prompt,
} from '../shared/contracts.js'
import { HUES_COL_LABELS, HUES_ROW_LABELS } from '../games/hues/public.js'
import { formatCentsEur } from '../games/price/public.js'
import { priceGameModule } from '../games/price/server.js'
import { higherGameModule } from '../games/higher/server.js'
import { takesGameModule } from '../games/takes/server.js'
import { getHerdAnonymousGroups, herdGameModule } from '../games/herd/server.js'
import { songGameModule } from '../games/song/server.js'
import { huesGameModule } from '../games/hues/server.js'
import { computeShuffleTotalMs, cupsGameModule } from '../games/cups/server.js'
import { yearGameModule } from '../games/year/server.js'
import type { YearInput } from '../games/year/public.js'
import { rollGameModule } from '../games/roll/server.js'
import { ROLL_PAGE_SIZE, type RollInput } from '../games/roll/public.js'
import { sketchGameModule } from '../games/sketch/server.js'
import type { SketchInput } from '../games/sketch/public.js'
import { ageGameModule } from '../games/age/server.js'
import type { AgeInput } from '../games/age/public.js'
import { framesGameModule } from '../games/frames/server.js'
import type { FramesInput } from '../games/frames/public.js'
import { BAND_META } from '../games/intermezzo/public.js'
import { chestsIntermezzoModule } from '../games/intermezzo/cards-server.js'
import { bandSlotIntermezzoModule } from '../games/intermezzo/band-slot-server.js'
import type { ActiveModuleState, TimingConfig } from './engine-types.js'

export function validateModuleInput(
  mod: ActiveModuleState,
  playerId: PlayerId,
  payload: unknown,
): { ok: true } | { ok: false, code: 'forbidden' | 'already_answered' | 'invalid' } {
  switch (mod.kind) {
    case 'price': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.estimates) return { ok: false, code: 'already_answered' }
      return priceGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'higher': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.picks) return { ok: false, code: 'already_answered' }
      return higherGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'takes': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (mod.data.stepName === 'vote' && mod.data.votedPlayerIds.includes(playerId)) {
        return { ok: false, code: 'already_answered' }
      }
      if (mod.data.stepName === 'estimate' && playerId in mod.data.estimates) {
        return { ok: false, code: 'already_answered' }
      }
      return takesGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'herd': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.rawAnswers) return { ok: false, code: 'already_answered' }
      return herdGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'song': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (mod.data.stepName === 'vote' && playerId === mod.data.winnerId) {
        return { ok: false, code: 'forbidden' }
      }
      if ((mod.data.stepName === 'invite' || mod.data.stepName === 'perform') && playerId !== mod.data.winnerId) {
        return { ok: false, code: 'forbidden' }
      }
      if (mod.data.stepName === 'vote' && playerId in mod.data.votes) {
        return { ok: false, code: 'already_answered' }
      }
      return songGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'hues': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (mod.data.stepName === 'clue' && playerId !== mod.data.clueGiverId) {
        return { ok: false, code: 'forbidden' }
      }
      if (mod.data.stepName === 'guess' && playerId === mod.data.clueGiverId) {
        return { ok: false, code: 'forbidden' }
      }
      if (mod.data.stepName === 'guess' && playerId in mod.data.guesses) {
        return { ok: false, code: 'already_answered' }
      }
      return huesGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'cups': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (mod.data.stepName !== 'pick') return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.picks) return { ok: false, code: 'already_answered' }
      return cupsGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'year': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.estimates) return { ok: false, code: 'already_answered' }
      return yearGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'roll': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (
        mod.data.stepName === 'upload' &&
        (playerId in mod.data.uploads || mod.data.passedPlayerIds.includes(playerId))
      ) {
        return { ok: false, code: 'already_answered' }
      }
      if (mod.data.stepName === 'vote' && playerId in mod.data.votes) {
        return { ok: false, code: 'already_answered' }
      }
      return rollGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'sketch': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (mod.data.stepName === 'draw' && mod.data.drawOrder[mod.data.currentTurnIndex] !== playerId) {
        return { ok: false, code: 'forbidden' }
      }
      if (mod.data.stepName === 'discuss') return { ok: false, code: 'forbidden' }
      if (mod.data.stepName === 'vote' && playerId in mod.data.votes) {
        return { ok: false, code: 'already_answered' }
      }
      if (mod.data.stepName === 'runoff' && playerId in mod.data.runoffVotes) {
        return { ok: false, code: 'already_answered' }
      }
      return sketchGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'age': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.answers) return { ok: false, code: 'already_answered' }
      return ageGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'frames': {
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (playerId in mod.data.solvedAtStep || mod.data.attemptedByStep[mod.data.stepName].includes(playerId)) {
        return { ok: false, code: 'already_answered' }
      }
      return framesGameModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
    case 'cards': {
      if (mod.variant === 'chests') {
        if (playerId !== mod.data.chosenPlayerId) return { ok: false, code: 'forbidden' }
        if (mod.data.selectedSlot !== null) return { ok: false, code: 'already_answered' }
        return chestsIntermezzoModule.validate(mod.data, playerId, payload)
          ? { ok: true }
          : { ok: false, code: 'invalid' }
      }
      if (!mod.data.eligible.includes(playerId)) return { ok: false, code: 'forbidden' }
      if (mod.data.stepName === 'pull' && playerId !== mod.data.spinnerId) {
        return { ok: false, code: 'forbidden' }
      }
      if (mod.data.stepName === 'scratch' && mod.data.revealedPlayerIds.includes(playerId)) {
        return { ok: false, code: 'already_answered' }
      }
      return bandSlotIntermezzoModule.validate(mod.data, playerId, payload)
        ? { ok: true }
        : { ok: false, code: 'invalid' }
    }
  }
}

export function applyModuleAnswer(
  mod: ActiveModuleState,
  playerId: PlayerId,
  payload: unknown,
): 'stay' | 'nextStep' | 'lock' | 'resolve' {
  switch (mod.kind) {
    case 'price': {
      const res = priceGameModule.answer(mod.data, playerId, payload as { cents: number })
      mod.data = res.state
      return res.action
    }
    case 'higher': {
      const res = higherGameModule.answer(mod.data, playerId, payload as { pick: 'higher' | 'lower' })
      mod.data = res.state
      return res.action
    }
    case 'takes': {
      const res = takesGameModule.answer(mod.data, playerId, payload as { vote: boolean } | { percent: number })
      mod.data = res.state
      return res.action
    }
    case 'herd': {
      const res = herdGameModule.answer(mod.data, playerId, payload as { word: string })
      mod.data = res.state
      return res.action
    }
    case 'song': {
      const res = songGameModule.answer(
        mod.data,
        playerId,
        payload as { title: string } | { sing: boolean } | { finished: true } | { good: boolean },
      )
      mod.data = res.state
      return res.action
    }
    case 'hues': {
      const res = huesGameModule.answer(
        mod.data,
        playerId,
        payload as { clueReady: true } | { row: number, col: number },
      )
      mod.data = res.state
      return res.action
    }
    case 'cups': {
      const res = cupsGameModule.answer(mod.data, playerId, payload as { slot: number })
      mod.data = res.state
      return res.action
    }
    case 'year': {
      const res = yearGameModule.answer(mod.data, playerId, payload as YearInput)
      mod.data = res.state
      return res.action
    }
    case 'roll': {
      const res = rollGameModule.answer(mod.data, playerId, payload as RollInput)
      mod.data = res.state
      return res.action
    }
    case 'sketch': {
      const res = sketchGameModule.answer(mod.data, playerId, payload as SketchInput)
      mod.data = res.state
      return res.action
    }
    case 'age': {
      const res = ageGameModule.answer(mod.data, playerId, payload as AgeInput)
      mod.data = res.state
      return res.action
    }
    case 'frames': {
      const res = framesGameModule.answer(mod.data, playerId, payload as FramesInput)
      mod.data = res.state
      return res.action
    }
    case 'cards': {
      if (mod.variant === 'chests') {
        const res = chestsIntermezzoModule.answer(mod.data, playerId, payload as { slot: 0 | 1 | 2 })
        mod.data = res.state
        return res.action
      }
      const res = bandSlotIntermezzoModule.answer(
        mod.data,
        playerId,
        payload as { bandAction: 'reveal' } | { bandAction: 'spin' },
      )
      mod.data = res.state
      return res.action
    }
  }
}

export function tickModuleDeadline(mod: ActiveModuleState): 'stay' | 'nextStep' | 'lock' | 'resolve' {
  switch (mod.kind) {
    case 'price': {
      const res = priceGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'higher': {
      const res = higherGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'takes': {
      const res = takesGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'herd': {
      const res = herdGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'song': {
      const res = songGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'hues': {
      const res = huesGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'cups': {
      const res = cupsGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'year': {
      const res = yearGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'roll': {
      const res = rollGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'sketch': {
      const res = sketchGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'age': {
      const res = ageGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'frames': {
      const res = framesGameModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
    case 'cards': {
      if (mod.variant === 'chests') {
        const res = chestsIntermezzoModule.tick(mod.data, { kind: 'deadline' })
        mod.data = res.state
        return res.action
      }
      const res = bandSlotIntermezzoModule.tick(mod.data, { kind: 'deadline' })
      mod.data = res.state
      return res.action
    }
  }
}

export function currentSubStepName(mod: ActiveModuleState): string {
  switch (mod.kind) {
    case 'price':
      return 'estimate'
    case 'higher':
      return 'pick'
    case 'takes':
      return mod.data.stepName
    case 'herd':
      return 'word'
    case 'song':
      return mod.data.stepName
    case 'hues':
      return mod.data.stepName
    case 'cups':
      return mod.data.stepName
    case 'year':
      return 'estimate'
    case 'roll':
      return mod.data.stepName
    case 'sketch':
      return mod.data.stepName === 'draw' ? `draw-${mod.data.currentTurnIndex + 1}` : mod.data.stepName
    case 'age':
      return mod.data.stepName
    case 'frames':
      return mod.data.stepName
    case 'cards':
      return mod.variant === 'chests' ? 'choose' : mod.data.stepName
  }
}

export function durationForCurrentOpenStep(mod: ActiveModuleState, timings: TimingConfig): number {
  switch (mod.kind) {
    case 'price':
      return timings.openMs
    case 'higher':
      return timings.higherOpenMs
    case 'takes':
      return mod.data.stepName === 'vote' ? timings.takesVoteMs : timings.takesEstimateMs
    case 'herd':
      return timings.herdOpenMs
    case 'song': {
      switch (mod.data.stepName) {
        case 'prepare':
          return timings.songPrepareMs
        case 'listen':
          return timings.songListenMs
        case 'invite':
          return timings.songInviteMs
        case 'perform':
          return timings.songPerformMs
        case 'vote':
          return timings.songVoteMs
      }
    }
    case 'hues':
      return mod.data.stepName === 'clue' ? timings.huesClueMs : timings.huesGuessMs
    case 'cups': {
      if (mod.data.stepName === 'peek') return timings.cupsPeekMs
      if (mod.data.stepName === 'shuffle') {
        return timings.cupsShuffleMsOverride ?? computeShuffleTotalMs(mod.data.round)
      }
      return timings.cupsPickMs
    }
    case 'year':
      return timings.yearOpenMs
    case 'roll': {
      if (mod.data.stepName === 'upload') return timings.rollUploadMs
      const totalPages = Math.max(1, Math.ceil(mod.data.gallery.length / ROLL_PAGE_SIZE))
      // Scala la finestra di voto su totalPages così la sala vede sempre tutte le pagine prima della chiusura
      if (timings.rollVoteMs >= 10_000) {
        return Math.max(timings.rollVoteMs, totalPages * 10_000 + 8_000)
      }
      return timings.rollVoteMs
    }
    case 'sketch':
      if (mod.data.stepName === 'draw') return timings.sketchTurnMs
      if (mod.data.stepName === 'discuss') return timings.sketchDiscussMs
      return timings.sketchVoteMs
    case 'age':
      return mod.data.stepName === 'first' ? timings.ageFirstMs : timings.ageClueMs
    case 'frames':
      return timings.framesStepMs
    case 'cards': {
      if (mod.variant === 'chests') return timings.chestsChooseMs
      if (mod.data.stepName === 'scratch') return timings.bandScratchMs
      if (mod.data.stepName === 'pull') return timings.bandPullMs
      return timings.bandSpinMs
    }
  }
}

export function computeModuleOutcome(mod: ActiveModuleState): Outcome {
  switch (mod.kind) {
    case 'price':
      return priceGameModule.score(mod.data)
    case 'higher':
      return higherGameModule.score(mod.data)
    case 'takes':
      return takesGameModule.score(mod.data)
    case 'herd':
      return herdGameModule.score(mod.data)
    case 'song':
      return songGameModule.score(mod.data)
    case 'hues':
      return huesGameModule.score(mod.data)
    case 'cups':
      return cupsGameModule.score(mod.data)
    case 'year':
      return yearGameModule.score(mod.data)
    case 'roll':
      return rollGameModule.score(mod.data)
    case 'sketch':
      return sketchGameModule.score(mod.data)
    case 'age':
      return ageGameModule.score(mod.data)
    case 'frames':
      return framesGameModule.score(mod.data)
    case 'cards':
      return mod.variant === 'chests'
        ? chestsIntermezzoModule.score(mod.data)
        : bandSlotIntermezzoModule.score(mod.data)
  }
}

export function isCancelledModule(mod: ActiveModuleState): boolean {
  if (mod.kind === 'song') return mod.data.cancelledAudioFailed
  if (mod.kind === 'takes') return mod.data.cancelledInsufficientVotes
  if (mod.kind === 'hues') return mod.data.cancelledNoClue
  if (mod.kind === 'roll') return mod.data.cancelledInsufficientPhotos
  if (mod.kind === 'sketch') return mod.data.cancelledInfiltratorLeft
  return false
}

/**
 * Stabilisce se una mancata risposta su questo modulo conta come assenza verso la soglia spettatore (2 di fila).
 * A1: un quesito annullato (es. audio KO, <4 voti Hot Take, nessun indizio Sfumature) non penalizza MAI nessuno;
 * in Indovina la canzone una vittoria rapida con rinuncia al canto o un telefono connesso che non sa il titolo
 * non trasformano i presenti in spettatori.
 */
export function shouldCountUnansweredAsAbsence(mod: ActiveModuleState, playerConnected: boolean): boolean {
  if (mod.kind === 'cards') return false
  if (isCancelledModule(mod)) return false
  if (mod.kind === 'song') {
    if (mod.data.winnerId !== null && !mod.data.performed) return false
    return !playerConnected
  }
  return true
}

export function didPlayerAnswerCurrent(mod: ActiveModuleState, playerId: PlayerId): boolean {
  switch (mod.kind) {
    case 'price':
      return playerId in mod.data.estimates
    case 'higher':
      return playerId in mod.data.picks
    case 'takes':
      return mod.data.votedPlayerIds.includes(playerId) || playerId in mod.data.estimates
    case 'herd':
      return playerId in mod.data.rawAnswers
    case 'song':
      return (
        (mod.data.attemptsUsed[playerId] ?? 0) > 0 ||
        playerId in mod.data.votes ||
        playerId === mod.data.winnerId
      )
    case 'hues':
      return playerId === mod.data.clueGiverId || playerId in mod.data.guesses
    case 'cups':
      return playerId in mod.data.picks
    case 'year':
      return playerId in mod.data.estimates
    case 'roll':
      return playerId in mod.data.uploads || mod.data.passedPlayerIds.includes(playerId) || playerId in mod.data.votes
    case 'sketch':
      return (
        mod.data.strokes.some((s) => s.playerId === playerId) ||
        playerId in mod.data.votes ||
        playerId in mod.data.runoffVotes
      )
    case 'age':
      return playerId in mod.data.answers
    case 'frames':
      return (
        playerId in mod.data.solvedAtStep ||
        mod.data.attemptedByStep.frame1.includes(playerId) ||
        mod.data.attemptedByStep.frame2.includes(playerId) ||
        mod.data.attemptedByStep.frame3.includes(playerId)
      )
    case 'cards':
      return true
  }
}

export function hasPlayerAnsweredActiveStep(mod: ActiveModuleState, playerId: PlayerId): boolean {
  if (mod.kind === 'price') return playerId in mod.data.estimates
  if (mod.kind === 'higher') return playerId in mod.data.picks
  if (mod.kind === 'takes') {
    return mod.data.stepName === 'vote'
      ? mod.data.votedPlayerIds.includes(playerId)
      : playerId in mod.data.estimates
  }
  if (mod.kind === 'herd') return playerId in mod.data.rawAnswers
  if (mod.kind === 'song') return mod.data.stepName === 'vote' && playerId in mod.data.votes
  if (mod.kind === 'hues') {
    return mod.data.stepName === 'clue'
      ? mod.data.clueConfirmed && playerId === mod.data.clueGiverId
      : playerId in mod.data.guesses
  }
  if (mod.kind === 'cups') return playerId in mod.data.picks
  if (mod.kind === 'year') return playerId in mod.data.estimates
  if (mod.kind === 'roll') {
    return mod.data.stepName === 'upload'
      ? playerId in mod.data.uploads || mod.data.passedPlayerIds.includes(playerId)
      : playerId in mod.data.votes
  }
  if (mod.kind === 'sketch') {
    if (mod.data.stepName === 'draw') return mod.data.strokes.some((s) => s.playerId === playerId)
    if (mod.data.stepName === 'vote') return playerId in mod.data.votes
    if (mod.data.stepName === 'runoff') return playerId in mod.data.runoffVotes
    return false
  }
  if (mod.kind === 'age') return playerId in mod.data.answers
  if (mod.kind === 'frames') {
    return playerId in mod.data.solvedAtStep || mod.data.attemptedByStep[mod.data.stepName].includes(playerId)
  }
  return mod.variant === 'chests'
    ? mod.data.selectedSlot !== null
    : mod.data.stepName === 'scratch'
      ? mod.data.revealedPlayerIds.includes(playerId)
      : mod.data.spunByPlayer
}

export function renderModuleBoard(mod: ActiveModuleState, phase: Phase): Json {
  switch (mod.kind) {
    case 'price':
      return priceGameModule.board(mod.data, phase)
    case 'higher':
      return higherGameModule.board(mod.data, phase)
    case 'takes':
      return takesGameModule.board(mod.data, phase)
    case 'herd':
      return herdGameModule.board(mod.data, phase)
    case 'song':
      return songGameModule.board(mod.data, phase)
    case 'hues':
      return huesGameModule.board(mod.data, phase)
    case 'cups':
      return cupsGameModule.board(mod.data, phase)
    case 'year':
      return yearGameModule.board(mod.data, phase)
    case 'roll':
      return rollGameModule.board(mod.data, phase)
    case 'sketch':
      return sketchGameModule.board(mod.data, phase)
    case 'age':
      return ageGameModule.board(mod.data, phase)
    case 'frames':
      return framesGameModule.board(mod.data, phase)
    case 'cards':
      return mod.variant === 'chests'
        ? chestsIntermezzoModule.board(mod.data, phase)
        : bandSlotIntermezzoModule.board(mod.data, phase)
  }
}

export function renderModulePrompt(mod: ActiveModuleState, playerId: PlayerId): Prompt {
  switch (mod.kind) {
    case 'price':
      return priceGameModule.prompt(mod.data, playerId)
    case 'higher': {
      const base = higherGameModule.prompt(mod.data, playerId)
      if (base.kind !== 'buttons') return base
      const q = mod.data.question
      const lower = q.metricLabel.toLowerCase()
      const isYear = /^anno\b|anno di\b|brevetto/.test(lower)
      const numStr = isYear
        ? String(Math.round(q.valueA))
        : q.valueA.toLocaleString('it-IT', { maximumFractionDigits: 2 })
      const parens = [...q.metricLabel.matchAll(/\(([^)]+)\)/g)]
        .map((m) => m[1]?.trim() ?? '')
        .filter((s) => s && !/^(demo|esempio|verifica)/i.test(s))
      const rawUnit = parens[parens.length - 1] ?? ''
      let unit = 'pt'
      if (isYear) unit = 'anno'
      else if (/milioni di km²|milioni km²/i.test(rawUnit)) unit = 'mln km²'
      else if (/milioni \$|milioni di \$/i.test(rawUnit)) unit = 'mln $'
      else if (/milioni €|milioni di €/i.test(rawUnit)) unit = 'mln €'
      else if (rawUnit) unit = /^milioni$/i.test(rawUnit) ? 'mln' : /^miliardi$/i.test(rawUnit) ? 'mld' : rawUnit
      else if (/miliard/.test(lower)) unit = 'mld'
      else if (/milion/.test(lower)) unit = 'mln'
      else if (/episod/.test(lower)) unit = 'episodi'
      else if (/denti/.test(lower)) unit = 'denti'
      else if (/\bossa\b/.test(lower)) unit = 'ossa'
      else if (/sonno/.test(lower)) unit = 'ore'
      else if (/muscol/.test(lower)) unit = 'muscoli'
      else if (/isole/.test(lower)) unit = 'isole'
      else if (/piramid/.test(lower)) unit = 'piramidi'
      else if (/unesco/.test(lower)) unit = 'siti'
      const refValue = isYear ? `Anno ${numStr}` : unit === '%' ? `${numStr}%` : `${numStr} ${unit}`
      const cleanMetric = q.metricLabel
        .replace(/\s*\((?:demo|esempio(?:\s+dimostrativo)?)\)\s*/gi, ' ')
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      const [up, down] = higherLabels(q.metricLabel)
      const refLine = `Rispetto a ${q.termA} (${refValue})`
      return {
        kind: 'buttons',
        title: `${cleanMetric || 'Alto o basso'}\n${q.termB}\n${refLine}`,
        choices: [
          { id: 'higher', label: up },
          { id: 'lower', label: down },
        ],
      }
    }
    case 'takes':
      return takesGameModule.prompt(mod.data, playerId)
    case 'herd':
      return herdGameModule.prompt(mod.data, playerId)
    case 'song':
      return songGameModule.prompt(mod.data, playerId)
    case 'hues':
      return huesGameModule.prompt(mod.data, playerId)
    case 'cups':
      return cupsGameModule.prompt(mod.data, playerId)
    case 'year':
      return yearGameModule.prompt(mod.data, playerId)
    case 'roll':
      return rollGameModule.prompt(mod.data, playerId)
    case 'sketch': {
      const p = sketchGameModule.prompt(mod.data, playerId)
      if (p.kind === 'wait') return { kind: 'wait', message: p.message }
      return p
    }
    case 'age': {
      const p = ageGameModule.prompt(mod.data, playerId)
      if (p.kind === 'wait') return { kind: 'wait', message: p.message }
      return {
        kind: 'ageDial',
        clueLimit: p.clueLimit,
        stepName: p.stepName,
        title: p.title,
        clueText: p.clueText,
        bands: p.bands,
        maxScorePercent: p.maxScorePercent,
      }
    }
    case 'frames': {
      const p = framesGameModule.prompt(mod.data, playerId)
      if (p.kind === 'wait') return { kind: 'wait', message: p.message }
      return p
    }
    case 'cards':
      return mod.variant === 'chests'
        ? chestsIntermezzoModule.prompt(mod.data, playerId)
        : bandSlotIntermezzoModule.prompt(mod.data, playerId)
  }
}

export interface RichPersonalOutcomeData {
  status: PersonalOutcomeStatus
  summary: string
  choiceLabel: string | null
  solutionLabel: string | null
  comparison: HigherOutcomeDetail | null
  peers: OutcomePeerInfo[]
  peersTotalCount: number
}

export function buildRichPersonalOutcomeData(params: {
  mod: ActiveModuleState
  outcome: Outcome
  playerId: PlayerId
  wasEligible: boolean
  answered: boolean
  delta: number
  fraction: number | null
  isCancelled: boolean
  playersById: ReadonlyMap<PlayerId, OutcomePeerInfo>
}): RichPersonalOutcomeData {
  const { mod, outcome, playerId, wasEligible, answered, delta, fraction, isCancelled, playersById } = params

  const status: PersonalOutcomeStatus = !wasEligible
    ? 'spectator'
    : isCancelled
      ? 'spectator'
      : !answered
        ? 'missed'
        : delta > 0
          ? fraction !== null && fraction < 0.8
            ? 'partial'
            : 'correct'
          : 'wrong'

  const toPeers = (ids: PlayerId[]): { peers: OutcomePeerInfo[], total: number } => {
    const matched: OutcomePeerInfo[] = []
    for (const id of ids) {
      if (id === playerId) continue
      const info = playersById.get(id)
      if (info) matched.push(info)
    }
    return { peers: matched, total: matched.length }
  }

  let choiceLabel: string | null = null
  let solutionLabel: string | null = null
  let comparison: HigherOutcomeDetail | null = null
  let peers: OutcomePeerInfo[] = []
  let peersTotalCount = 0

  if (mod.kind === 'higher') {
    const q = mod.data.question
    const correctPick: 'higher' | 'lower' = q.valueB > q.valueA ? 'higher' : 'lower'
    const playerPick = mod.data.picks[playerId] ?? null
    comparison = {
      termA: q.termA,
      valueA: q.valueA,
      termB: q.termB,
      valueB: q.valueB,
      metricLabel: q.metricLabel,
      periodLabel: q.periodLabel,
      correctPick,
      playerPick,
    }
    choiceLabel = playerPick === 'higher' ? 'Più alto' : playerPick === 'lower' ? 'Più basso' : null
    solutionLabel = correctPick === 'higher' ? 'Era più alto!' : 'Era più basso!'
    if (playerPick !== null) {
      const sameIds = Object.entries(mod.data.picks)
        .filter(([, p]) => p === playerPick)
        .map(([pid]) => pid)
      const res = toPeers(sameIds)
      peers = res.peers
      peersTotalCount = res.total
    }
  } else if (mod.kind === 'price') {
    const est = mod.data.estimates[playerId]
    choiceLabel = est !== undefined ? formatCentsEur(est) : null
    solutionLabel = formatCentsEur(mod.data.question.priceCents)
    if (est !== undefined) {
      const sameIds = Object.entries(mod.data.estimates)
        .filter(([, c]) => c === est)
        .map(([pid]) => pid)
      const res = toPeers(sameIds)
      peers = res.peers
      peersTotalCount = res.total
    }
  } else if (mod.kind === 'takes') {
    // Privacy rigorosa: MAI associare nomi o compagni al voto anonimo Sì/No.
    const est = mod.data.estimates[playerId]
    choiceLabel = est !== undefined ? `Stima ${est}%` : null
    const rev = outcome.reveal as { exactYesPercent?: number | null } | null
    solutionLabel = mod.data.cancelledInsufficientVotes
      ? 'Quesito annullato'
      : typeof rev?.exactYesPercent === 'number'
        ? `Sì: ${Math.round(rev.exactYesPercent)}%`
        : null
  } else if (mod.kind === 'herd') {
    choiceLabel = mod.data.rawAnswers[playerId] ?? null
    const rev = outcome.reveal as {
      groups?: { label: string, playerIds: PlayerId[], fraction: number }[]
    } | null
    const groups = rev?.groups ?? []
    const winners = groups.filter((g) => g.fraction >= 0.99).map((g) => g.label)
    solutionLabel = winners.length > 0 ? winners.join(' · ') : 'Nessun gruppo vincente'
    const mine = groups.find((g) => g.playerIds.includes(playerId))
    if (mine) {
      const res = toPeers(mine.playerIds)
      peers = res.peers
      peersTotalCount = res.total
    }
  } else if (mod.kind === 'cups') {
    const pick = mod.data.picks[playerId]
    choiceLabel = pick !== undefined ? `Bicchiere ${pick + 1}` : null
    const rev = outcome.reveal as { finalContents?: string[] } | null
    const jackpotIdx = rev?.finalContents?.findIndex((c) => c === 'jackpot') ?? -1
    solutionLabel = jackpotIdx >= 0 ? `Jackpot nel bicchiere ${jackpotIdx + 1}` : null
    if (pick !== undefined) {
      const sameIds = Object.entries(mod.data.picks)
        .filter(([, slot]) => slot === pick)
        .map(([pid]) => pid)
      const res = toPeers(sameIds)
      peers = res.peers
      peersTotalCount = res.total
    }
  } else if (mod.kind === 'hues') {
    const guess = mod.data.guesses[playerId]
    if (playerId === mod.data.clueGiverId) {
      choiceLabel = 'Suggeritore'
    } else if (guess) {
      choiceLabel = `${HUES_COL_LABELS[guess.col] ?? ''}${HUES_ROW_LABELS[guess.row] ?? ''}`
      const sameIds = Object.entries(mod.data.guesses)
        .filter(([, g]) => g.row === guess.row && g.col === guess.col)
        .map(([pid]) => pid)
      const res = toPeers(sameIds)
      peers = res.peers
      peersTotalCount = res.total
    }
    const tr = mod.data.targetRow
    const tc = mod.data.targetCol
    solutionLabel = mod.data.cancelledNoClue
      ? 'Turno annullato'
      : `Bersaglio: ${HUES_COL_LABELS[tc] ?? ''}${HUES_ROW_LABELS[tr] ?? ''}`
  } else if (mod.kind === 'song') {
    solutionLabel = `«${mod.data.question.title}»`
    if (mod.data.winnerId === playerId) {
      choiceLabel = 'Indovinata!'
    } else if (playerId in mod.data.votes) {
      choiceLabel = mod.data.votes[playerId] ? 'Voto: Sì' : 'Voto: No'
    }
  } else if (mod.kind === 'year') {
    const est = mod.data.estimates[playerId]
    choiceLabel = est !== undefined ? String(est) : null
    solutionLabel = `Anno ${mod.data.question.year}`
    if (est !== undefined) {
      const sameIds = Object.entries(mod.data.estimates)
        .filter(([, y]) => y === est)
        .map(([pid]) => pid)
      const res = toPeers(sameIds)
      peers = res.peers
      peersTotalCount = res.total
    }
  } else if (mod.kind === 'roll') {
    const voted = mod.data.votes[playerId]
    choiceLabel = voted !== undefined ? `Foto #${voted}` : mod.data.uploads[playerId] ? 'Foto inviata' : null
    solutionLabel = mod.data.cancelledInsufficientPhotos ? 'Mano annullata (<2 foto)' : 'Galleria svelata'
  } else if (mod.kind === 'sketch') {
    const isInf = playerId === mod.data.infiltratorPlayerId
    choiceLabel = isInf ? 'Infiltrato' : 'Disegnatore'
    solutionLabel = mod.data.cancelledInfiltratorLeft
      ? 'Mano annullata'
      : `Parola: ${mod.data.question.word}`
  } else if (mod.kind === 'age') {
    const ans = mod.data.answers[playerId]
    choiceLabel = ans ? (mod.data.bands[ans.bandIndex]?.label ?? null) : null
    solutionLabel = `${mod.data.question.ageAtPhoto} anni (${mod.data.question.photoDate.slice(0, 4)})`
    if (ans) {
      const sameIds = Object.entries(mod.data.answers)
        .filter(([, a]) => a.bandIndex === ans.bandIndex)
        .map(([pid]) => pid)
      const res = toPeers(sameIds)
      peers = res.peers
      peersTotalCount = res.total
    }
  } else if (mod.kind === 'frames') {
    const step = mod.data.solvedAtStep[playerId]
    choiceLabel = step ? `Indovinata al fotogramma ${step.slice(-1)}` : null
    solutionLabel = `«${mod.data.question.title}»`
  } else if (mod.kind === 'cards') {
    if (mod.variant === 'chests') {
      if (mod.data.chosenPlayerId === playerId && mod.data.selectedSlot !== null) {
        choiceLabel = `Cassa ${mod.data.selectedSlot + 1}`
      }
      const slot = mod.data.selectedSlot
      const amount = slot === null ? 0 : mod.data.prizes[slot]
      solutionLabel = slot === null ? 'Tempo scaduto' : 'Cassa ' + (slot+1) + (amount ? ' · +' + amount + ' pt' : ' · Vuota')
    } else {
      const band = mod.data.assignments[playerId]
      if (band) {
        choiceLabel = BAND_META[band].plural
        const sameIds = Object.entries(mod.data.assignments)
          .filter(([, b]) => b === band)
          .map(([pid]) => pid)
        const res = toPeers(sameIds)
        peers = res.peers
        peersTotalCount = res.total
      }
      const winMeta = BAND_META[mod.data.winningBand]
      solutionLabel = `Banda vincente: ${winMeta.plural}`
    }
  }

  let summary: string
  if (!wasEligible) {
    summary = 'Hai guardato questo turno: entri dal prossimo!'
  } else if (!answered && !isCancelled && mod.kind !== 'cards') {
    summary =
      mod.kind === 'price'
        ? `Nessuna risposta · Prezzo: ${formatCentsEur(mod.data.question.priceCents)}`
        : 'Tempo scaduto: nessuna risposta inviata.'
  } else {
    summary = buildPersonalSummary(mod, playerId, delta)
  }

  return {
    status,
    summary,
    choiceLabel,
    solutionLabel,
    comparison,
    peers,
    peersTotalCount,
  }
}

export function buildPersonalSummary(mod: ActiveModuleState, playerId: PlayerId, delta: number): string {
  switch (mod.kind) {
    case 'price': {
      const est = mod.data.estimates[playerId]
      return est !== undefined
        ? `Stima: ${formatCentsEur(est)} · Prezzo: ${formatCentsEur(mod.data.question.priceCents)}`
        : `Nessuna risposta · Prezzo: ${formatCentsEur(mod.data.question.priceCents)}`
    }
    case 'higher':
      return delta > 0 ? 'Risposta esatta!' : 'Stavolta non hai indovinato.'
    case 'takes':
      return mod.data.cancelledInsufficientVotes
        ? 'Quesito annullato (meno di 4 voti anonimi).'
        : `Stima percentuale · +${delta} punti`
    case 'herd':
      return delta > 0 ? `Ottimo! +${delta} punti` : 'Fuori dal gruppo vincente.'
    case 'song':
      return mod.data.winnerId === playerId
        ? `Hai indovinato «${mod.data.question.title}»!`
        : `Titolo: «${mod.data.question.title}»`
    case 'hues':
      return mod.data.cancelledNoClue
        ? 'Turno annullato (nessun indizio confermato).'
        : playerId === mod.data.clueGiverId
          ? `Hai fatto da suggeritore · +${delta} punti`
          : `Sfumature · +${delta} punti`
    case 'cups':
      return delta > 0 ? `Occhio di falco! +${delta} punti` : 'Bicchiere vuoto! Ritenta al prossimo giro.'
    case 'year': {
      const est = mod.data.estimates[playerId]
      return est !== undefined
        ? `Stima: ${est} · Anno: ${mod.data.question.year} · +${delta} punti`
        : `Nessuna risposta · Anno: ${mod.data.question.year}`
    }
    case 'roll':
      return mod.data.cancelledInsufficientPhotos
        ? 'Sfida annullata (meno di 2 foto).'
        : delta > 0
          ? `Foto votata dalla sala! +${delta} punti`
          : 'Votazione completata!'
    case 'sketch':
      return mod.data.cancelledInfiltratorLeft
        ? 'Mano annullata (infiltrato uscito).'
        : delta > 0
          ? `Ottima giocata! +${delta} punti`
          : `Parola segreta: ${mod.data.question.word}`
    case 'age':
      return delta > 0
        ? `Età nella foto: ${mod.data.question.ageAtPhoto} anni · +${delta} punti`
        : `Età nella foto: ${mod.data.question.ageAtPhoto} anni`
    case 'frames':
      return delta > 0
        ? `Hai riconosciuto «${mod.data.question.title}»! +${delta} punti`
        : `Opera: «${mod.data.question.title}»`
    case 'cards': {
      if (mod.variant === 'chests') {
        if (mod.data.selectedSlot === null) return 'Nessuna cassa aperta'
        if (mod.data.chosenPlayerId !== playerId) return 'La sala ha visto aprire la cassa ' + (mod.data.selectedSlot+1)
        return delta > 0 ? `Cassa fortunata: +${delta} punti!` : 'Nessun bonus dalle casse.'
      }
      const meta = BAND_META[mod.data.winningBand]
      return delta > 0 ? `${meta.emoji} ${meta.plural} +${delta}!` : 'Stavolta niente.'
    }
  }
}

export function buildAdminReview(mod: ActiveModuleState, phase: Phase): Json {
  if (mod.kind === 'price') {
    return {
      kind: 'price',
      answeredCount: Object.keys(mod.data.estimates).length,
      eligibleCount: mod.data.eligible.length,
      itemTitle: mod.data.question.itemTitle,
      isDemo: mod.data.question.isDemo,
    }
  }
  if (mod.kind === 'herd') {
    return {
      kind: 'herd',
      answeredCount: Object.keys(mod.data.rawAnswers).length,
      eligibleCount: mod.data.eligible.length,
      groups: phase === 'locked' ? (getHerdAnonymousGroups(mod.data) as unknown as Json) : [],
    }
  }
  if (mod.kind === 'higher') {
    const q = mod.data.question
    return {
      kind: 'higher',
      answeredCount: Object.keys(mod.data.picks).length,
      eligibleCount: mod.data.eligible.length,
      termA: q.termA,
      termB: q.termB,
      metricLabel: q.metricLabel,
      periodLabel: q.periodLabel,
      sourceLabel: q.sourceLabel,
      verificationDate: q.verificationDate,
    }
  }
  if (mod.kind === 'takes') {
    return {
      kind: 'takes',
      stepName: mod.data.stepName,
      answeredCount:
        mod.data.stepName === 'vote'
          ? mod.data.votedPlayerIds.length
          : Object.keys(mod.data.estimates).length,
      eligibleCount: mod.data.eligible.length,
    }
  }
  if (mod.kind === 'song') {
    return {
      kind: 'song',
      stepName: mod.data.stepName,
      eligibleCount: mod.data.eligible.length,
    }
  }
  if (mod.kind === 'hues') {
    return {
      kind: 'hues',
      stepName: mod.data.stepName,
      answeredCount: Object.keys(mod.data.guesses).length,
      eligibleCount: mod.data.eligible.length,
    }
  }
  if (mod.kind === 'cups') {
    return {
      kind: 'cups',
      stepName: mod.data.stepName,
      answeredCount: Object.keys(mod.data.picks).length,
      eligibleCount: mod.data.eligible.length,
    }
  }
  if (mod.kind === 'year') {
    return {
      kind: 'year',
      answeredCount: Object.keys(mod.data.estimates).length,
      eligibleCount: mod.data.eligible.length,
      category: mod.data.question.category,
      isDemo: mod.data.question.isDemo,
    }
  }
  if (mod.kind === 'roll') {
    return {
      kind: 'roll',
      stepName: mod.data.stepName,
      submittedCount: Object.keys(mod.data.uploads).length,
      votedCount: Object.keys(mod.data.votes).length,
      eligibleCount: mod.data.eligible.length,
    }
  }
  if (mod.kind === 'sketch') {
    return {
      kind: 'sketch',
      stepName: mod.data.stepName,
      category: mod.data.question.category,
      strokesCount: mod.data.strokes.length,
      eligibleCount: mod.data.eligible.length,
    }
  }
  if (mod.kind === 'age') {
    return {
      kind: 'age',
      stepName: mod.data.stepName,
      lockedCount: Object.keys(mod.data.answers).length,
      eligibleCount: mod.data.eligible.length,
      isDemo: mod.data.question.isDemo,
    }
  }
  if (mod.kind === 'frames') {
    return {
      kind: 'frames',
      stepName: mod.data.stepName,
      category: mod.data.question.category,
      solvedCount: Object.keys(mod.data.solvedAtStep).length,
      eligibleCount: mod.data.eligible.length,
      isDemo: mod.data.question.isDemo,
    }
  }
  return {
    kind: 'cards',
    variant: mod.variant,
    eligibleCount: mod.data.eligible.length,
  }
}
