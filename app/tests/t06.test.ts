import { afterEach, describe, it, expect, vi } from 'vitest'
import { Cues, theme, isolateQuiz, Soundtrack } from '../clients/tv/soundtrack.js'
import type { Snapshot } from '../shared/contracts.js'
type TV = Extract<Snapshot, { role: 'tv' }>
const state = (patch: Partial<TV> = {}) =>
  ({ sessionId: 's', phase: 'open', game: 'takes', players: [], stepId: 'x', roundId: 'one', ...patch }) as TV
const standing = (id: string, winner: string) =>
  state({ phase: 'standings', roundId: id, players: [{ playerId: winner, rank: 1 }] as TV['players'] })
const vol = { music: 35, fx: 60, quiz: 80, voice: 0 }
function setup() {
  const gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
    setTargetAtTime: vi.fn(),
  }
  const source = () => ({
    start: vi.fn(),
    stop: vi.fn(),
    playbackRate: { value: 1 },
    connect: (x: any) => x,
    loop: false,
  })
  const sources: ReturnType<typeof source>[] = []
  const ctx = {
    state: 'running',
    currentTime: 0,
    decodeAudioData: async () => ({ duration: 12 }),
    createGain: () => ({ gain, connect: vi.fn() }),
    createBufferSource() {
      const v = source()
      sources.push(v)
      return v
    },
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) })),
  )
  return { audio: new Soundtrack(ctx as unknown as AudioContext), ctx, sources, gain }
}
const drain = () => new Promise((resolve) => setTimeout(resolve, 0))
afterEach(() => vi.unstubAllGlobals())
describe('T06 · TV', () => {
  it('one bed per non-quiz game, lobby and menu share Pausa pranzo', () => {
    expect(theme(null)).toBe('lunch')
    expect(theme(state({ phase: 'lobby' }))).toBe('lunch')
    expect(
      new Set(
        (['takes', 'cups', 'higher', 'herd', 'price', 'hues', 'cards'] as const).map((game) =>
          theme(state({ game })),
        ),
      ).size,
    ).toBe(7)
  })
  it('keeps the song and karaoke clear', () => {
    for (const phase of ['draw', 'intro', 'open', 'locked', 'reveal'] as const) {
      for (const stepName of ['prepare', 'listen', 'invite', 'perform', 'vote']) {
        const s = state({ game: 'song', phase, stepName })
        expect(isolateQuiz(s)).toBe(true)
        expect(theme(s)).toBeNull()
      }
    }
  })
  it('only plays a rise on a new sole leader and never on reconnect', () => {
    const cues = new Cues()
    expect(cues.next(standing('1', 'a'))).toBeNull()
    expect(cues.next(standing('2', 'b'))).toBe('lift')
    expect(cues.next(standing('2', 'b'))).toBeNull()
    expect(cues.next(standing('3', 'b'))).toBeNull()
    cues.reset()
    expect(cues.next(standing('4', 'a'))).toBeNull()
  })
  it('retains the playhead after pause and deduplicates messages', async () => {
    const { audio, ctx, sources } = setup()
    audio.sync(null, vol)
    await drain()
    audio.sync(state({ phase: 'lobby' }), vol)
    await drain()
    expect(sources).toHaveLength(1)
    ctx.currentTime = 3.5
    audio.sync(state({ phase: 'lobby', paused: true }), vol)
    expect(sources[0]!.stop).toHaveBeenCalled()
    ctx.currentTime = 25
    audio.sync(state({ phase: 'lobby' }), vol)
    await drain()
    expect(sources[1]!.start).toHaveBeenCalledWith(25, 3.5)
  })
  it('cancels late decodes across song, mute and disconnect', async () => {
    const { audio, sources } = setup()
    audio.sync(null, vol)
    audio.play('join')
    audio.sync(state({ game: 'song' }), vol)
    await drain()
    audio.sync(null, vol)
    audio.sync(null, { ...vol, music: 0, fx: 0 })
    audio.play('choose')
    await drain()
    audio.sync(null, vol)
    audio.disconnect()
    await drain()
    expect(sources).toHaveLength(0)
  })
  it('stops fading tails and pending effects before the quiz', async () => {
    const { audio, sources } = setup()
    audio.sync(null, vol)
    await drain()
    audio.sync(state(), vol)
    audio.play('join')
    await drain()
    audio.sync(state({ game: 'song' }), vol)
    await drain()
    expect(sources.length).toBeGreaterThanOrEqual(2)
    for (const node of sources) expect(node.stop).toHaveBeenLastCalledWith()
  })
  it('zero music keeps effects available and vice versa', async () => {
    const { audio, sources } = setup()
    audio.sync(null, { ...vol, music: 0 })
    audio.play('score')
    await drain()
    expect(sources.map((s) => s.loop)).toEqual([false])
    audio.sync(null, { ...vol, fx: 0 })
    audio.play('join')
    await drain()
    expect(sources.map((s) => s.loop)).toEqual([false, true])
  })
})

it('keeps Bonus running into the final table without replaying the trophy',async()=>{
  const { audio,sources }=setup()
  audio.sync(state({phase:'awards'}),vol)
  await drain()
  audio.sync(state({phase:'end'}),vol)
  await drain()
  expect(sources).toHaveLength(1)
  expect(sources[0]!.stop).not.toHaveBeenCalled()
})
it('resumes the spoken example at the correct offset and keeps recalls silent',async()=>{
  const {audio,sources}=setup()
  const first=state({phase:'intro',introVariant:'first',game:'price'})
  const mix={...vol,voice:85,music:0}
  audio.sync(first,mix,1650)
  await drain()
  expect(sources[0]!.start).toHaveBeenCalledWith(0,1,expect.any(Number))
  audio.sync({...first,paused:true},mix,1650)
  expect(sources[0]!.stop).toHaveBeenCalled()
  audio.sync(first,mix,2650)
  await drain()
  expect(sources[1]!.start).toHaveBeenCalledWith(0,2,expect.any(Number))
  audio.sync({...first,introVariant:'recall'},mix)
  await drain()
  expect(sources).toHaveLength(2)
})

it('marks a new clue or vote exactly once and stays quiet on reconnect',()=>{
  for(const [game,first,next] of [['roll','upload','vote'],['sketch','discuss','vote'],['age','first','clue'],['frames','frame1','frame2'],['hues','clue','guess']] as const){
    const c=new Cues()
    expect(c.next(state({game,stepName:first}))).toBeNull()
    expect(c.next(state({game,stepName:next}))).toBeTruthy()
    expect(c.next(state({game,stepName:next}))).toBeNull()
    c.reset()
    expect(c.next(state({game,stepName:next}))).toBeNull()
  }
})
