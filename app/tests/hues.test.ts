import { describe, expect, it } from 'vitest'
import { HUES_GRID_SRGB } from '../games/hues/public.js'
import { huesGameModule } from '../games/hues/server.js'
import { listAvailablePlayableGames } from '../registry/index.js'

describe('Estensione · Sfumature (hues)', () => {
  it('exposes hues in Piazza with identical 6x6 sRGB matrix on TV & phones and hides target before reveal', () => {
    expect(listAvailablePlayableGames().some((g) => g.id === 'hues')).toBe(true)

    const state = huesGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r1',
        active: ['p1', 'p2', 'p3', 'p4', 'p5'],
        mode: { kind: 'single', game: 'hues' },
        priorScores: { p1: 0, p2: 0, p3: 0, p4: 0, p5: 0 },
        draws: [0.1, 0.7],
      },
      { id: 'h-corner', roundIndex: 0, fixedTargetRow: 0, fixedTargetCol: 0, fixedClueGiverIndex: 0 },
    )

    // Solo p1 vede lo swatch bersaglio; board TV e altri player NON vedono il bersaglio
    const p1Prompt = huesGameModule.prompt(state, 'p1')
    expect(p1Prompt.kind).toBe('clue')
    if (p1Prompt.kind === 'clue') {
      expect(p1Prompt.swatch).toBe(HUES_GRID_SRGB[0]![0])
    }
    const p2Prompt = huesGameModule.prompt(state, 'p2')
    expect(p2Prompt.kind).toBe('wait')
    expect(JSON.stringify(p2Prompt)).not.toContain(HUES_GRID_SRGB[0]![0])

    const boardOpen = huesGameModule.board(state, 'open') as { swatches: string[][], reveal: unknown }
    expect(boardOpen.reveal).toBeNull()
    expect(boardOpen.swatches).toEqual(HUES_GRID_SRGB)
    expect(JSON.stringify(boardOpen)).not.toContain('targetRow')
    expect(JSON.stringify(boardOpen)).not.toContain('targetCoord')

    // p1 conferma indizio -> passo guess; matrice sRGB del telefono identica a quella TV
    const step2 = huesGameModule.answer(state, 'p1', { clueReady: true })
    expect(step2.action).toBe('nextStep')
    let st = step2.state
    const gridPrompt = huesGameModule.prompt(st, 'p2')
    expect(gridPrompt.kind).toBe('grid')
    if (gridPrompt.kind === 'grid') {
      expect(gridPrompt.swatches).toEqual(boardOpen.swatches)
    }

    // Il suggeritore non può votare sulla griglia
    expect(huesGameModule.validate(st, 'p1', { row: 0, col: 0 })).toBe(false)

    // Se il suggeritore esce DOPO aver confermato l'indizio, la votazione prosegue normalmente!
    const leftAfterClue = huesGameModule.tick(st, { kind: 'left', playerId: 'p1' })
    expect(leftAfterClue.action).toBe('stay')
    st = leftAfterClue.state

    // Bersaglio d'angolo (0,0): distanze 0, 1, 2, 3 -> frazioni 1, 0.6, 0.25, 0
    st = huesGameModule.answer(st, 'p2', { row: 0, col: 0 }).state // dist 0 -> 1
    st = huesGameModule.answer(st, 'p3', { row: 1, col: 1 }).state // dist 1 -> 0.6
    st = huesGameModule.answer(st, 'p4', { row: 2, col: 1 }).state // dist 2 -> 0.25
    const end = huesGameModule.answer(st, 'p5', { row: 3, col: 0 }) // dist 3 -> 0
    expect(end.action).toBe('resolve')

    const out = huesGameModule.score(end.state)
    expect(out.fractions.p2).toBe(1)
    expect(out.fractions.p3).toBe(0.6)
    expect(out.fractions.p4).toBe(0.25)
    expect(out.fractions.p5).toBe(0)
    // Media delle risposte valide al suggeritore: (1 + 0.6 + 0.25 + 0) / 4 = 0.4625
    expect(out.fractions.p1).toBeCloseTo(0.4625, 6)
  })

  it('reassigns once with a new color if clue-giver times out, then cancels on second timeout', () => {
    const state = huesGameModule.create(
      {
        sessionId: 's1',
        roundId: 'r2',
        active: ['p1', 'p2', 'p3'],
        mode: { kind: 'single', game: 'hues' },
        priorScores: { p1: 0, p2: 0, p3: 0 },
        draws: [0.05, 0.85],
      },
      { id: 'h-timeout', roundIndex: 0, fixedTargetRow: 0, fixedTargetCol: 0, fixedClueGiverIndex: 0 },
    )

    // Prima scadenza -> riassegna a p2 con un colore diverso
    const reassigned = huesGameModule.tick(state, { kind: 'deadline' })
    expect(reassigned.action).toBe('nextStep')
    expect(reassigned.state.clueGiverId).toBe('p2')
    expect(
      reassigned.state.targetRow !== 0 || reassigned.state.targetCol !== 0,
    ).toBe(true)

    // Seconda scadenza -> annulla con 0 punti
    const cancelled = huesGameModule.tick(reassigned.state, { kind: 'deadline' })
    expect(cancelled.action).toBe('resolve')
    expect(cancelled.state.cancelledNoClue).toBe(true)
    expect(huesGameModule.score(cancelled.state).fractions).toEqual({ p1: 0, p2: 0, p3: 0 })
  })
})
