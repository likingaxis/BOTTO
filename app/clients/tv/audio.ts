import type { Socket } from 'socket.io-client'
import { Soundtrack, isolateQuiz } from './soundtrack.js'
import type { Snapshot } from '../../shared/contracts.js'
import type { SongBoardView } from '../../games/song/public.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>

/**
 * Gestore audio lato TV:
 * - sblocco autoplay Web Audio al primo gesto utente sul PC
 * - chime locale di prova casse (rispetta il muto reale a volume 0%)
 * - riproduzione clip locale per Indovina la canzone con pausa/ripresa coerente e fade-out morbido
 */
export class TvAudioController {
  private songAudioEl: HTMLAudioElement | null = null
  private lastSongRoundPrepared: string | null = null
  private audioCtx: AudioContext | null = null
  public lastTestMessage: string | null = null

  private track: Soundtrack | null = null
  private tests = new Set<OscillatorNode>()
  private blocked = false
  private online = true
  get music() {
    return this.track
  }
  get unlocked() {
    return !!this.track
  }
  disconnect() {
    this.online = false
    this.track?.disconnect()
    this.stopTests()
    this.songAudioEl?.pause()
    this.stopFade()
  }
  reconnect() {
    this.online = true
    this.track?.reconnect()
  }
  stopTests() {
    for (const osc of this.tests) osc.stop()
    this.tests.clear()
  }
  setExclusive(snapshot: TvSnapshot | null) {
    this.blocked = !!snapshot?.paused || isolateQuiz(snapshot)
    if (this.blocked) this.stopTests()
  }

  unlock(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      if (!this.audioCtx) this.audioCtx = new AudioCtx()
      if (!this.track) {
        this.track = new Soundtrack(this.audioCtx)
        if (!this.online) this.track.disconnect()
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {})
      }
    } catch {
      // Browser senza Web Audio
    }
  }

  playTestChime(volumePct: number, onMessage?: () => void): void {
    if (this.blocked || !this.online) return
    this.stopTests()
    this.unlock()
    if (volumePct <= 0) {
      this.lastTestMessage = 'Audio quiz impostato su 0% (muto).'
      onMessage?.()
      return
    }
    try {
      if (!this.audioCtx) return
      const vol = Math.min(1, volumePct / 100) * 0.25
      const now = this.audioCtx.currentTime
      const freqs = [523.25, 659.25, 783.99] // Do5 - Mi5 - Sol5
      freqs.forEach((freq, i) => {
        const osc = this.audioCtx!.createOscillator()
        const gain = this.audioCtx!.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now + i * 0.12)
        gain.gain.setValueAtTime(0.001, now + i * 0.12)
        gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.12 + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.26)
        osc.connect(gain)
        gain.connect(this.audioCtx!.destination)
        this.tests.add(osc)
        osc.onended = () => this.tests.delete(osc)
        osc.start(now + i * 0.12)
        osc.stop(now + i * 0.12 + 0.28)
      })
      this.lastTestMessage = 'Audio TV sbloccato e testato!'
    } catch {
      this.lastTestMessage = 'Clicca sulla pagina TV per sbloccare l’audio del browser.'
    }
    onMessage?.()
  }

  private fade: { el: HTMLAudioElement; timer: number } | null = null
  private stopFade() {
    if (!this.fade) return
    window.clearInterval(this.fade.timer)
    this.fade.el.pause()
    this.fade = null
  }
  private fadeOut(audio: HTMLAudioElement): void {
    this.stopFade()
    const startVol = audio.volume
    const steps = 7
    let step = 0
    const timer = window.setInterval(() => {
      step += 1
      audio.volume = Math.max(0, startVol * (1 - step / steps))
      if (step >= steps) {
        this.stopFade()
      }
    }, 50)
    this.fade = { el: audio, timer }
  }

  syncSongAudio(snap: TvSnapshot | null, socket: Socket, quizVolumePct: number): void {
    const board = (snap?.board && typeof snap.board === 'object' ? snap.board : null) as SongBoardView | null
    if (!this.online) return
    if (snap?.paused || snap?.phase !== 'open' || board?.stepName !== 'invite' || !quizVolumePct)
      this.stopFade()
    if (!snap || !board || board.kind !== 'song' || snap.phase !== 'open') {
      if (this.songAudioEl) {
        this.songAudioEl.pause()
        this.songAudioEl = null
      }
      if (!snap || snap.game !== 'song') this.lastSongRoundPrepared = null
      return
    }

    const clampedVol = Math.max(0, Math.min(1, quizVolumePct / 100))

    // A6: sospende e riprende coerentemente la clip in ascolto se la partita viene messa in pausa
    if (snap.paused) {
      if (this.songAudioEl && !this.songAudioEl.paused) {
        this.songAudioEl.pause()
      }
      return
    }

    if (board.stepName === 'prepare' && snap.roundId && this.lastSongRoundPrepared !== snap.roundId) {
      this.lastSongRoundPrepared = snap.roundId
      const audio = new Audio(board.audioUrl)
      audio.volume = clampedVol
      this.songAudioEl = audio
      audio
        .play()
        .then(() => {
          socket.emit('tv:audio', { sessionId: snap.sessionId, roundId: snap.roundId, status: 'started' })
        })
        .catch(() => {
          socket.emit('tv:audio', { sessionId: snap.sessionId, roundId: snap.roundId, status: 'failed' })
        })
    } else if (board.stepName === 'listen') {
      if (this.songAudioEl) {
        this.songAudioEl.volume = clampedVol
        if (this.songAudioEl.paused) {
          void this.songAudioEl.play().catch(() => {})
        }
      } else if (snap.roundId) {
        // Ricarica TV a metà ascolto: riallinea la riproduzione locale senza rispedire prepare
        const audio = new Audio(board.audioUrl)
        audio.volume = clampedVol
        this.songAudioEl = audio
        void audio.play().catch(() => {})
      }
    } else if (board.stepName !== 'prepare' && this.songAudioEl) {
      const activeEl = this.songAudioEl
      this.songAudioEl = null
      if (board.stepName === 'invite') this.fadeOut(activeEl)
      else activeEl.pause()
    }
  }
}
