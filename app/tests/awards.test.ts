import { describe, expect, it } from 'vitest'
import { computePartyAwards } from '../server/awards.js'
import type { PersistedSessionState } from '../server/engine-types.js'
import type { PlayerPublicInfo } from '../shared/contracts.js'

function makePlayer(id: string, name: string, points: number, rank: number): PlayerPublicInfo {
  return {
    playerId: id,
    name,
    avatarId: 'smile',
    selfieUrl: null,
    points,
    rank,
    connected: true,
    spectator: false,
    lastDelta: 0,
  }
}

describe('computePartyAwards · Pagelle creative e varieta', () => {
  it('assegna La Lumaca, Dito piu veloce, Fuori scala, Spirito di squadra e limita a 6 premi vari', () => {
    const ranked = [
      makePlayer('p1', 'Marta', 420, 1),
      makePlayer('p2', 'Niccolo', 380, 2),
      makePlayer('p3', 'Giulia', 340, 3),
      makePlayer('p4', 'Lorenzo', 310, 4),
      makePlayer('p5', 'Chiara', 280, 5),
      makePlayer('p6', 'Matteo', 250, 6),
    ]

    const state = {
      exactPriceHits: [],
      pinkCowHits: ['p5'],
      comebackAwardedIds: [],
      bestSingleDelta: { playerId: 'p1', delta: 95 },
      playerStats: {
        p1: {
          responseTotalMs: 18_000,
          responseCount: 4,
          lastToAnswerCount: 0,
          herdWins: 1,
          pinkCowCount: 0,
          oracleHits: 1,
          luckyWins: 0,
          songWins: 0,
          bestPriceDiffCents: 200,
          worstPriceDiffCents: 900,
        },
        p2: {
          responseTotalMs: 6_400,
          responseCount: 4,
          lastToAnswerCount: 0,
          herdWins: 1,
          pinkCowCount: 0,
          oracleHits: 1,
          luckyWins: 0,
          songWins: 0,
          bestPriceDiffCents: 350,
          worstPriceDiffCents: 600,
        },
        p3: {
          responseTotalMs: 49_200,
          responseCount: 4,
          lastToAnswerCount: 3,
          herdWins: 3,
          pinkCowCount: 0,
          oracleHits: 1,
          luckyWins: 0,
          songWins: 0,
          bestPriceDiffCents: 500,
          worstPriceDiffCents: 1200,
        },
        p4: {
          responseTotalMs: 20_000,
          responseCount: 4,
          lastToAnswerCount: 0,
          herdWins: 1,
          pinkCowCount: 0,
          oracleHits: 0,
          luckyWins: 2,
          songWins: 0,
          bestPriceDiffCents: 800,
          worstPriceDiffCents: 24_500,
        },
        p5: {
          responseTotalMs: 22_000,
          responseCount: 4,
          lastToAnswerCount: 0,
          herdWins: 0,
          pinkCowCount: 2,
          oracleHits: 0,
          luckyWins: 0,
          songWins: 0,
          bestPriceDiffCents: 1500,
          worstPriceDiffCents: 3000,
        },
        p6: {
          responseTotalMs: 24_000,
          responseCount: 4,
          lastToAnswerCount: 0,
          herdWins: 0,
          pinkCowCount: 0,
          oracleHits: 0,
          luckyWins: 0,
          songWins: 2,
          bestPriceDiffCents: 900,
          worstPriceDiffCents: 2000,
        },
      },
    } as unknown as PersistedSessionState

    const awards = computePartyAwards(ranked, state)
    expect(awards.length).toBeLessThanOrEqual(6)
    expect(awards[0]!.id).toBe('award.winner')
    expect(awards.some((a) => a.id === 'award.snail' && a.playerIds.includes('p3'))).toBe(true)
    expect(awards.some((a) => a.id === 'award.flash' && a.playerIds.includes('p2'))).toBe(true)
    expect(awards.some((a) => a.id === 'award.wildcard' && a.playerIds.includes('p4'))).toBe(true)
    expect(awards.some((a) => a.id === 'award.pinkCow' && a.playerIds.includes('p5'))).toBe(true)
  })
})
