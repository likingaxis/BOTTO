import { describe, expect, it } from 'vitest'
import { ALL_12_GAMES, ContentDuplicateTracker, DEFAULT_7_GAMES, runDurationAudit } from '../tools/measure-durations.mjs'

describe('T10-A2 · Rilevatore duplicati su veri ID contenuto e audit durate (prima ora, +1, +4, +16)', () => {
  it('detects an intentionally injected duplicate contentId across different rounds while allowing multi-step questions on the same roundId', () => {
    const tracker = new ContentDuplicateTracker()
    // Stessa domanda su più passi (es. takes vote -> estimate, frames 1 -> 2 -> 3): NON è duplicato
    expect(tracker.record('frames', 'frames-m1-q1', 'fr-01')).toBe(false)
    expect(tracker.record('frames', 'frames-m1-q1', 'fr-01')).toBe(false)
    expect(tracker.record('frames', 'frames-m1-q1', 'fr-01')).toBe(false)
    expect(tracker.duplicates).toHaveLength(0)

    // Iniezione volontaria di un duplicato reale: stesso contentId in un round diverso!
    expect(tracker.record('frames', 'frames-m2-q1', 'fr-01')).toBe(true)
    expect(tracker.duplicates).toHaveLength(1)
    expect(tracker.duplicates[0]).toEqual({
      game: 'frames',
      contentId: 'fr-01',
      firstRoundId: 'frames-m1-q1',
      duplicateRoundId: 'frames-m2-q1',
    })
  })

  it('verifies zero real duplicates, tutorial exclusion, and Finale availability across 1st hour, +1, +4, and up to +16 blocks with disconnects, reconnects, and restart', () => {
    const hour7 = runDurationAudit('hour-7', {
      partyGames: DEFAULT_7_GAMES,
      partyLength: 'hour',
      questionCount: 4,
      maxExtensions: 0,
      answerRatio: 0.9,
      simulateDisconnects: true,
      simulatePause: true,
    })
    expect(hour7.duplicates).toEqual([])
    expect(hour7.sawFinale).toBe(true)
    expect(hour7.sawTutorialItem23).toBe(false)
    expect(hour7.uniqueContentIds).toBeGreaterThan(20)
    expect(hour7.timerMin).toBeGreaterThan(15)

    const plus1 = runDurationAudit('hour-7-plus1', {
      partyGames: DEFAULT_7_GAMES,
      partyLength: 'hour',
      questionCount: 4,
      maxExtensions: 1,
      answerRatio: 0.9,
    })
    expect(plus1.duplicates).toEqual([])
    expect(plus1.extensionsApplied).toBe(1)
    expect(plus1.sawFinale).toBe(true)
    expect(plus1.timerMin).toBeGreaterThan(hour7.timerMin)

    const plus4 = runDurationAudit('12-games-plus4', {
      partyGames: ALL_12_GAMES,
      partyLength: 'hour',
      questionCount: 3,
      maxExtensions: 4,
      answerRatio: 0.85,
      simulateRestart: true,
    })
    expect(plus4.duplicates).toEqual([])
    expect(plus4.extensionsApplied).toBe(4)
    expect(plus4.sawFinale).toBe(true)
    expect(plus4.sawTutorialItem23).toBe(false)

    const plus16 = runDurationAudit('12-games-plus16', {
      partyGames: ALL_12_GAMES,
      partyLength: 'hour',
      questionCount: 3,
      maxExtensions: 16,
      answerRatio: 0.85,
      simulateDisconnects: true,
      simulateRestart: true,
    })
    expect(plus16.duplicates).toEqual([])
    expect(plus16.sawFinale).toBe(true)
    expect(plus16.sawTutorialItem23).toBe(false)
    expect(plus16.gamesPlayed.length).toBe(11)
    expect(plus16.gamesPlayed).not.toContain('cups')
    expect(plus16.extrasPlayed).toContain('cups')
  })
})
