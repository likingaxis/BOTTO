import { existsSync } from 'node:fs'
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
  normalizeSongTitle,
  SONG_GAME_ID,
  SONG_MAX_TITLE_ATTEMPTS,
  SONG_MIN_PLAYERS,
  type SongBoardView,
  type SongRevealData,
  type SongStepName,
} from './public.js'

export interface SongQuestionPrivate {
  id: string
  version: number
  language: 'it'
  reviewStatus: 'demo' | 'verified'
  isDemo: boolean
  clipId: string
  audioPath: string
  title: string
  artist: string
  aliases: string[]
  [key: string]: Json
}

export interface SongState {
  sessionId: string
  roundId: string
  eligible: PlayerId[]
  question: SongQuestionPrivate
  stepName: SongStepName
  audioStarted: boolean
  cancelledAudioFailed: boolean
  attemptsUsed: Record<PlayerId, number>
  winnerId: PlayerId | null
  performed: boolean
  votes: Record<PlayerId, boolean>
  resolved: boolean
  [key: string]: Json
}

export function filterAvailableSongQuestions(questions: readonly SongQuestionPrivate[]): SongQuestionPrivate[] {
  return questions.filter((q) => q.audioPath.length > 0 && existsSync(q.audioPath))
}

function matchesSongTitle(input: string, q: SongQuestionPrivate): boolean {
  const norm = normalizeSongTitle(input)
  if (!norm) return false
  const allowed = [q.title, ...q.aliases].map(normalizeSongTitle).filter(Boolean)
  return allowed.includes(norm)
}

function countVotes(state: SongState): { yes: number, no: number, bonusAwarded: boolean } {
  let yes = 0
  let no = 0
  for (const [pid, good] of Object.entries(state.votes)) {
    if (pid === state.winnerId) continue
    if (good) yes += 1
    else no += 1
  }
  const nonWinnerEligible = state.eligible.filter((pid) => pid !== state.winnerId).length
  const minVotes = nonWinnerEligible === 1 ? 1 : 2
  const bonusAwarded = Boolean(state.winnerId && state.performed && yes + no >= minVotes && yes > no)
  return { yes, no, bonusAwarded }
}

function buildReveal(state: SongState): SongRevealData {
  const { yes, no, bonusAwarded } = countVotes(state)
  return {
    cancelledAudioFailed: state.cancelledAudioFailed,
    title: state.question.title,
    artist: state.question.artist,
    winnerId: state.winnerId,
    performed: state.performed,
    yesVotes: yes,
    noVotes: no,
    bonusAwarded,
    isDemo: state.question.isDemo,
  }
}

export const songGameModule: GameModule<'song', SongState, SongQuestionPrivate> = {
  id: SONG_GAME_ID,
  minimumPlayers: SONG_MIN_PLAYERS,

  create(context: Context, content: SongQuestionPrivate): SongState {
    return {
      sessionId: context.sessionId,
      roundId: context.roundId,
      eligible: [...context.active],
      question: content,
      stepName: 'prepare',
      audioStarted: false,
      cancelledAudioFailed: false,
      attemptsUsed: {},
      winnerId: null,
      performed: false,
      votes: {},
      resolved: false,
    }
  },

  board(state: SongState, phase: Phase): Json {
    const showReveal = phase === 'reveal' || phase === 'standings' || phase === 'end'
    const votersEligible = state.winnerId
      ? state.eligible.filter((pid) => pid !== state.winnerId).length
      : 0

    const promptByStep: Record<SongStepName, string> = {
      prepare: 'Preparazione clip musicale sulla TV…',
      listen: 'Ascolta e scrivi il titolo per primo!',
      invite: 'Titolo indovinato! Vuole cantare per il bonus?',
      perform: 'Microfono aperto: canta in sala!',
      vote: 'Ha cantato bene? Vota sul telefono!',
    }

    // Nessun titolo, artista o alias esposto prima del reveal!
    const view: SongBoardView = {
      kind: 'song',
      isDemo: state.question.isDemo,
      stepName: state.stepName,
      audioUrl: `/media/song/${encodeURIComponent(state.question.clipId)}`,
      winnerId: state.winnerId,
      questionPrompt: promptByStep[state.stepName],
      votesReceived: Object.keys(state.votes).length,
      votersEligible,
      reveal: showReveal ? buildReveal(state) : null,
    }
    return view as unknown as Json
  },

  prompt(state: SongState, id: PlayerId): Prompt {
    if (!state.eligible.includes(id)) {
      return { kind: 'wait', message: 'Guarda la TV: giochi dalla prossima canzone.' }
    }
    if (state.stepName === 'prepare') {
      return { kind: 'wait', message: 'Titolo bloccato finché non parte l’audio sulla TV…' }
    }
    if (state.stepName === 'listen') {
      const used = state.attemptsUsed[id] ?? 0
      const triesLeft = Math.max(0, SONG_MAX_TITLE_ATTEMPTS - used)
      if (triesLeft === 0) {
        return { kind: 'wait', message: 'Tentativi esauriti per questa canzone. Ascolta la TV!' }
      }
      return {
        kind: 'text',
        maxLength: 80,
        title: `Indovina il titolo (${triesLeft} ${triesLeft === 1 ? 'tentativo rimasto' : 'tentativi rimasti'})`,
        placeholder: 'Scrivi il titolo esatto…',
        triesLeft,
      }
    }
    if (state.stepName === 'invite') {
      if (id === state.winnerId) {
        return {
          kind: 'buttons',
          title: 'Hai indovinato! Canti per il bonus +20%?',
          choices: [
            { id: 'sing', label: 'Canto!' },
            { id: 'pass', label: 'Passo (tengo i punti base)' },
          ],
        }
      }
      return { kind: 'wait', message: 'Titolo indovinato! Attendi se parte il karaoke…' }
    }
    if (state.stepName === 'perform') {
      if (id === state.winnerId) {
        return {
          kind: 'buttons',
          title: 'Canta in sala! Premi quando hai finito.',
          choices: [{ id: 'finished', label: 'Ho finito!' }],
        }
      }
      return { kind: 'wait', message: 'Ascolta l’esibizione: tra poco voti!' }
    }
    // vote
    if (id === state.winnerId) {
      return { kind: 'wait', message: 'La sala sta votando la tua esibizione…' }
    }
    if (id in state.votes) {
      return { kind: 'wait', message: 'Voto ricevuto. Guarda la TV!' }
    }
    return {
      kind: 'buttons',
      title: 'Ha cantato bene?',
      choices: [
        { id: 'yes', label: 'Sì, bravissimo!' },
        { id: 'no', label: 'No, stavolta no' },
      ],
    }
  },

  validate(state: SongState, id: PlayerId, data: unknown): data is InputMap['song'] {
    if (state.resolved || !state.eligible.includes(id)) return false
    if (typeof data !== 'object' || data === null) return false

    if (state.stepName === 'listen') {
      if (!state.audioStarted || state.winnerId !== null) return false
      const used = state.attemptsUsed[id] ?? 0
      if (used >= SONG_MAX_TITLE_ATTEMPTS) return false
      const title = (data as { title?: unknown }).title
      return typeof title === 'string' && normalizeSongTitle(title).length > 0
    }

    if (state.stepName === 'invite') {
      if (id !== state.winnerId) return false
      return typeof (data as { sing?: unknown }).sing === 'boolean'
    }

    if (state.stepName === 'perform') {
      if (id !== state.winnerId) return false
      return (data as { finished?: unknown }).finished === true
    }

    if (state.stepName === 'vote') {
      // Il cantante NON può votare se stesso!
      if (id === state.winnerId) return false
      if (id in state.votes) return false
      return typeof (data as { good?: unknown }).good === 'boolean'
    }

    return false
  },

  answer(state: SongState, id: PlayerId, data: InputMap['song']): Step<SongState> {
    if (state.stepName === 'listen' && 'title' in data) {
      if (state.winnerId !== null) return { state, action: 'stay' }
      const used = (state.attemptsUsed[id] ?? 0) + 1
      const nextAttempts = { ...state.attemptsUsed, [id]: used }

      if (matchesSongTitle(data.title, state.question)) {
        return {
          state: {
            ...state,
            attemptsUsed: nextAttempts,
            winnerId: id,
            stepName: 'invite',
          },
          action: 'nextStep',
        }
      }

      return {
        state: { ...state, attemptsUsed: nextAttempts },
        action: 'stay',
      }
    }

    if (state.stepName === 'invite' && 'sing' in data && id === state.winnerId) {
      if (data.sing) {
        return {
          state: { ...state, performed: true, stepName: 'perform' },
          action: 'nextStep',
        }
      }
      return {
        state: { ...state, performed: false, resolved: true },
        action: 'resolve',
      }
    }

    if (state.stepName === 'perform' && 'finished' in data && id === state.winnerId) {
      return {
        state: { ...state, stepName: 'vote' },
        action: 'nextStep',
      }
    }

    if (state.stepName === 'vote' && 'good' in data && id !== state.winnerId) {
      if (id in state.votes) return { state, action: 'stay' }
      const nextVotes = { ...state.votes, [id]: data.good }
      const voters = state.eligible.filter((pid) => pid !== state.winnerId)
      const allVoted = voters.every((pid) => pid in nextVotes)
      return {
        state: { ...state, votes: nextVotes, resolved: allVoted },
        action: allVoted ? 'resolve' : 'stay',
      }
    }

    return { state, action: 'stay' }
  },

  tick(state: SongState, event: Tick): Step<SongState> {
    if (event.kind === 'audio') {
      if (state.stepName !== 'prepare') return { state, action: 'stay' }
      if (event.status === 'started') {
        return {
          state: { ...state, audioStarted: true, stepName: 'listen' },
          action: 'nextStep',
        }
      }
      return {
        state: { ...state, cancelledAudioFailed: true, resolved: true },
        action: 'resolve',
      }
    }

    if (event.kind === 'left') {
      // Se il vincitore si scollega durante invite o perform, conserva i punti base 0.8 senza bloccare
      if (event.playerId === state.winnerId && (state.stepName === 'invite' || state.stepName === 'perform')) {
        return {
          state: { ...state, performed: false, resolved: true },
          action: 'resolve',
        }
      }
      return { state, action: 'stay' }
    }

    if (event.kind === 'deadline') {
      if (state.stepName === 'prepare') {
        return {
          state: { ...state, cancelledAudioFailed: true, resolved: true },
          action: 'resolve',
        }
      }
      if (state.stepName === 'listen') {
        return { state: { ...state, resolved: true }, action: 'resolve' }
      }
      if (state.stepName === 'invite') {
        return { state: { ...state, performed: false, resolved: true }, action: 'resolve' }
      }
      if (state.stepName === 'perform') {
        return { state: { ...state, stepName: 'vote' }, action: 'nextStep' }
      }
      return { state: { ...state, resolved: true }, action: 'resolve' }
    }

    return { state, action: 'stay' }
  },

  score(state: SongState): Outcome {
    const fractions: Record<PlayerId, number> = {}
    for (const pid of state.eligible) fractions[pid] = 0

    const facts: { id: string, data: Json }[] = []
    if (state.cancelledAudioFailed) {
      facts.push({ id: 'song.audioFailed', data: { clipId: state.question.clipId } })
      return { fractions, facts, reveal: buildReveal(state) as unknown as Json }
    }

    if (state.winnerId) {
      const { bonusAwarded } = countVotes(state)
      fractions[state.winnerId] = bonusAwarded ? 1 : 0.8
      facts.push({
        id: 'song.winner',
        data: { playerId: state.winnerId, performed: state.performed, bonusAwarded },
      })
    }

    return {
      fractions,
      facts,
      reveal: buildReveal(state) as unknown as Json,
    }
  },
}
