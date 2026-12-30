import { HIGHER_INTRO_DURATION_MS } from '../../games/higher/public.js'
import { PRICE_EXAMPLE_MS } from '../../games/price/public.js'
import type { BottoSettingsDto, Snapshot } from '../../shared/contracts.js'
type TV = Extract<Snapshot, { role: 'tv' }>
type Volumes = BottoSettingsDto['audio']
type Bed = 'lunch' | 'price' | 'higher' | 'herd' | 'hues' | 'cups' | 'takes' | 'bonus'
type Asset = 'lesson-higher' | 'lesson-price' | Bed | 'rise' | 'pop'
type Effect = 'join' | 'back' | 'choose' | 'score' | 'lift' | 'win'
const level = (pct: number) => Math.max(0, Math.min(pct / 100, 1))

export function isolateQuiz(s: TV | null) {
  return (
    !!s &&
    s.game === 'song' &&
    !(['lobby', 'break', 'awards', 'end', 'standings'] as string[]).includes(s.phase)
  )
}
export function theme(s: TV | null): Bed | null {
  if (!s || s.phase === 'lobby' || s.phase === 'break') return 'lunch'
  if (s.phase === 'finale' || s.phase === 'awards' || s.phase === 'end') return 'bonus'
  if (s.phase === 'standings') return 'bonus'
  if (isolateQuiz(s) || !s.game || s.game === 'song') return null
  if (s.game === 'cards') return 'bonus'
  if (s.game === 'year') return 'higher'
  if (s.game === 'age') return 'price'
  if (s.game === 'roll') return 'takes'
  if (s.game === 'sketch') return 'hues'
  if (s.game === 'frames') return 'cups'
  return s.game
}

// One cue per transition, never on a restored snapshot. No answer or private data required.
export class Cues {
  private previous: TV | null | undefined
  private top = ''
  private table = ''
  private session = ''
  reset() {
    this.previous = undefined
  }
  next(s: TV | null): Effect | null {
    const prev = this.previous
    this.previous = s
    if (!s) return null
    if (this.session !== s.sessionId) {
      this.session = s.sessionId
      this.top = ''
      this.table = ''
    }
    const arrived = prev?.sessionId === s.sessionId && !prev.paused && !s.paused && !isolateQuiz(s)
    if (s.phase === 'standings') {
      const key = JSON.stringify([s.sessionId, s.roundId, s.stepId])
      if (this.table === key) return null
      const first = s.players.filter((p) => p.rank === 1)
      const top = first.length === 1 ? first[0]!.playerId : ''
      const rise = top && this.top && top !== this.top
      this.top = top
      this.table = key
      return arrived && rise ? 'lift' : null
    }
    if (!arrived) return null
    if (s.phase === 'lobby' && prev.phase === 'lobby' && s.players.length > prev.players.length) return 'join'
    // Mark a new action, not an incoming vote or a drawing stroke.
    if (s.phase === 'open' && prev.phase === 'open' && prev.game===s.game &&
        prev.roundId===s.roundId && prev.stepName!==s.stepName) {
      if ((s.game==='frames' && ['frame2','frame3'].includes(s.stepName ?? '')) ||
          (s.game==='age' && s.stepName==='clue') || (s.game==='hues' && s.stepName==='guess')) return 'choose'
      if ((s.game==='sketch' || s.game==='roll') && s.stepName==='vote') return 'score'
    }
    if (s.game==='cards' && s.phase==='open' && s.stepName==='spin' && prev.stepName==='pull') return 'choose'
    if (s.game==='cards' && s.phase==='reveal' && prev.phase==='open') return 'lift'
    if (prev.phase === s.phase) return null
    if (s.phase === 'end' && prev.phase !== 'awards') return 'win'
    if (s.phase === 'finale') return 'lift'
    if (s.phase === 'reveal') return 'score'
    if (s.phase === 'draw') return 'choose'
    return null
  }
}

// Short cuts from the original effects sheet and the last bar of the reveal cue.
const accents: Record<Effect, [Asset, number, number, number]> = {
  join: ['pop', 1.875, 0.2, 1.22],
  back: ['pop', 3.16, 0.19, 0.76],
  choose: ['pop', 0.085, 0.17, 1],
  score: ['pop', 7.05, 0.21, 1.03],
  lift: ['rise', 7.12, 2.7, 1],
  win: ['rise', 6.26, 3.55, 1],
}
type Playing = { node: AudioBufferSourceNode; gain: GainNode; started: number; name: Bed }
export class Soundtrack {
  private cache = new Map<Asset, Promise<AudioBuffer>>()
  private cues = new Cues()
  private current: Playing | null = null
  private tails = new Set<AudioBufferSourceNode>()
  private effects = new Set<AudioBufferSourceNode>()
  private desired: Bed | null = null
  private offset = 0
  private serial = 0
  private cueSerial = 0
  private quiet = true
  private fxLevel = 0
  private bedLevel = 0
  private connected = true
  private lastPop = -Infinity
  private lastStep = ''
  private bedBus: GainNode
  private narration = ''
  private speaker?: AudioBufferSourceNode
  constructor(private ctx: AudioContext) {
    this.bedBus = ctx.createGain()
    this.bedBus.connect(ctx.destination)
    this.preload('pop')
    this.preload('bonus')
  }
  private buffer(name: Asset) {
    let pending = this.cache.get(name)
    if (!pending) {
      const url = new URL(`./sounds/${name}.mp3`, import.meta.url)
      pending = fetch(url)
        .then((r) => {
          if (!r.ok) throw Error('Missing soundtrack')
          return r.arrayBuffer()
        })
        .then((b) => this.ctx.decodeAudioData(b))
      this.cache.set(name, pending)
    }
    return pending
  }
  private preload(name: Asset) {
    void this.buffer(name).catch(() => {})
  }
  private cutEffects() {
    ++this.cueSerial
    for (const node of this.effects) node.stop()
    this.effects.clear()
  }
  play(kind: Effect, delay = 0) {
    if (this.quiet || !this.fxLevel) return
    const [name, at, duration, rate] = accents[kind]
    const now = performance.now()
    if (name === 'pop' && now - this.lastPop < (kind === 'join' ? 880 : 75)) return
    if (name === 'pop') this.lastPop = now
    const ticket = this.cueSerial
    void this.buffer(name)
      .then((buf) => {
        if (
          ticket !== this.cueSerial ||
          this.quiet ||
          !this.fxLevel ||
          performance.now() - now > 300 ||
          this.ctx.state !== 'running'
        )
          return
        const node = this.ctx.createBufferSource(),
          gain = this.ctx.createGain(),
          t = this.ctx.currentTime + delay
        node.buffer = buf
        node.playbackRate.value = rate
        const peak = this.fxLevel * (kind === 'join' ? 0.32 : name === 'pop' ? 0.53 : 0.68)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(peak, t + 0.012)
        gain.gain.setValueAtTime(peak, t + duration / rate - 0.04)
        gain.gain.linearRampToValueAtTime(0, t + duration / rate)
        node.connect(gain).connect(this.ctx.destination)
        node.onended = () => this.effects.delete(node)
        this.effects.add(node)
        node.start(t, at, duration)
      })
      .catch(() => {})
  }
  private release(hard: boolean) {
    if (hard) {
      for (const node of this.tails) node.stop()
      this.tails.clear()
    }
    if (!this.current) return
    const { node, gain, started } = this.current,
      t = this.ctx.currentTime
    this.current = null
    this.offset = (t - started) % node.buffer!.duration
    if (hard) {
      node.stop()
      return
    }
    this.tails.add(node)
    node.onended = () => this.tails.delete(node)
    gain.gain.cancelScheduledValues(t)
    gain.gain.setValueAtTime(gain.gain.value, t)
    gain.gain.linearRampToValueAtTime(0, t + 0.21)
    node.stop(t + 0.22)
  }
  private stopVoice() {
    this.narration = ''
    this.speaker?.stop()
    this.speaker = undefined
    const gain = this.bedBus.gain
    gain.cancelScheduledValues(this.ctx.currentTime)
    gain.setTargetAtTime(1, this.ctx.currentTime, 0.065)
  }
  private narrate(key: string, elapsed: number, volume: number, higher: boolean) {
    if (this.narration === key) return
    this.stopVoice()
    if (!key) return
    this.narration = key
    const reference = this.ctx.currentTime
    void this.buffer(higher ? 'lesson-higher' : 'lesson-price')
      .then((buffer) => {
        if (key !== this.narration) return
        const now = this.ctx.currentTime
        const offset = (elapsed - (higher ? 0 : 650)) / 1000 + now - reference
        const start = now + Math.max(0, -offset)
        const end = Math.min(
          start + buffer.duration - Math.max(0, offset),
          reference + ((higher ? HIGHER_INTRO_DURATION_MS : PRICE_EXAMPLE_MS) - elapsed) / 1000,
        )
        if (end <= start) return
        const node = this.ctx.createBufferSource(),
          amp = this.ctx.createGain()
        this.speaker = node
        node.buffer = buffer
        // Local narration measures -16.7 / -20.1 LUFS. Match both near -19.
        amp.gain.value = level(volume) * (higher ? 0.77 : 1.13)
        node.connect(amp).connect(this.ctx.destination)
        node.start(start, Math.max(0, offset), end - start)
        const duck = this.bedBus.gain
        duck.setTargetAtTime(0.794, start, 0.045)
        duck.setTargetAtTime(1, end, 0.09)
      })
      .catch(() => {
        /* Captions remain usable offline if the clip is missing. */
      })
  }
  disconnect() {
    this.stopVoice()
    this.connected = false
    this.cues.reset()
    this.quiet = true
    this.cutEffects()
    this.release(true)
    ++this.serial
  }
  reconnect() {
    this.connected = true
  }
  sync(s: TV | null, vol: Volumes, elapsed = 0) {
    if (!this.connected) return
    const selection = theme(s)
    this.quiet = !!s?.paused || isolateQuiz(s)
    const next = JSON.stringify([s?.sessionId, s?.roundId, s?.stepId, s?.phase])
    if (next !== this.lastStep) this.cutEffects()
    this.lastStep = next
    this.fxLevel = level(vol.fx)
    if (this.quiet || !this.fxLevel) this.cutEffects()
    const cue = this.cues.next(s)
    if (cue && (s?.closesAtMs == null || s.closesAtMs - s.serverNowMs > 350)) this.play(cue, cue === 'choose' ? Math.max(0, ((s?.closesAtMs ?? 0) - (s?.serverNowMs ?? 0) - 1250) / 1000) : 0)
    if (this.fxLevel && !this.quiet && (s?.phase === 'lobby' || s?.phase === 'awards')) this.preload('rise')
    if (this.fxLevel && s?.phase==='standings') this.preload('rise')
    const example = s?.phase === 'intro' && (s.game === 'price' || s.game === 'higher') && s.introVariant === 'first'
    if (vol.voice && (s?.phase === 'lobby' || (s?.game === 'price' && s.phase === 'draw')))
      this.preload('lesson-price')
    if (vol.voice && (s?.phase === 'lobby' || (s?.game === 'higher' && s.phase === 'draw'))) this.preload('lesson-higher')
    this.narrate(example && !this.quiet && vol.voice ? next : '', elapsed, vol.voice, s?.game === 'higher')
    const gain =
      level(vol.music) * (!example && s?.phase === 'intro' ? 0.7 : s?.phase === 'end' ? 0.48 : s?.phase === 'awards' ? 0.68 : 0.95)
    const muted = this.quiet || !gain
    const changed = selection !== this.desired
    if (changed || muted) {
      ++this.serial
      this.release(muted)
      if (changed) this.offset = 0
      this.desired = selection
    }
    if (this.current && gain !== this.bedLevel) {
      const param = this.current.gain.gain,
        t = this.ctx.currentTime
      param.cancelScheduledValues(t)
      param.setTargetAtTime(gain, t, 0.045)
    }
    this.bedLevel = gain
    if (!selection || muted || this.current) return
    const ticket = ++this.serial
    void this.buffer(selection)
      .then((buf) => {
        if (ticket !== this.serial || this.quiet || this.current) return
        const node = this.ctx.createBufferSource(),
          amp = this.ctx.createGain(),
          t = this.ctx.currentTime
        node.buffer = buf
        node.loop = true
        amp.gain.setValueAtTime(0, t)
        amp.gain.linearRampToValueAtTime(this.bedLevel, t + 0.25)
        node.connect(amp).connect(this.bedBus)
        node.start(t, this.offset)
        this.current = { node, gain: amp, name: selection, started: t - this.offset }
      })
      .catch(() => {})
  }
}
