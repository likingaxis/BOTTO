import type { AwardItem, PlayerId, PlayerPublicInfo } from '../shared/contracts.js'
import type { PersistedSessionState, PlayerAwardStats } from './engine-types.js'

const MAX_CEREMONY_AWARDS = 6

function formatEur(cents: number): string {
  return (cents / 100).toLocaleString('it-IT', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

function formatSec(ms: number): string {
  return (ms / 1000).toLocaleString('it-IT', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

/**
 * Genera le Pagelle ufficiali di fine Serata a partire dai soli fatti
 * verificabili registrati durante la partita, valorizzando varietà creativa
 * (es. La Lumaca, Dito più veloce, Fuori scala, L’Oracolo, Mano d’oro)
 * e dando visibilità a più partecipanti possibile sul palco.
 */
export function computePartyAwards(
  ranked: readonly PlayerPublicInfo[],
  state: PersistedSessionState,
): AwardItem[] {
  const activeIds = new Set(ranked.map((p) => p.playerId))
  const statsEntries: Array<[PlayerId, PlayerAwardStats]> = Object.entries(state.playerStats ?? {}).filter(
    ([pid]) => activeIds.has(pid),
  )

  const guaranteed: AwardItem[] = []
  const candidates: Array<{ item: AwardItem, priority: number }> = []

  // 1. Campione / Campioni della serata (sempre primo e garantito)
  const winners = ranked.filter((p) => p.rank === 1).map((p) => p.playerId)
  if (winners.length > 0) {
    guaranteed.push({
      id: 'award.winner',
      title: winners.length > 1 ? '🏆 Campioni a pari merito' : '🏆 Campione della serata',
      subtitle: `${ranked[0]!.points} punti totali`,
      playerIds: winners,
    })
  }

  // 2. Cecchino del prezzo (esatto garantito; altrimenti la stima più vicina della serata)
  if (state.exactPriceHits.length > 0) {
    guaranteed.push({
      id: 'award.sniper',
      title: '🎯 Cecchino del prezzo',
      subtitle: 'Ha centrato il prezzo esatto al centesimo',
      playerIds: [...state.exactPriceHits],
    })
  } else {
    let bestDiff: number | null = null
    let bestIds: PlayerId[] = []
    for (const [pid, st] of statsEntries) {
      if (st.bestPriceDiffCents === null) continue
      if (bestDiff === null || st.bestPriceDiffCents < bestDiff) {
        bestDiff = st.bestPriceDiffCents
        bestIds = [pid]
      } else if (st.bestPriceDiffCents === bestDiff) {
        bestIds.push(pid)
      }
    }
    if (bestDiff !== null && bestIds.length > 0) {
      candidates.push({
        priority: 92,
        item: {
          id: 'award.sniper',
          title: '🎯 Occhio di falco',
          subtitle: `Stima più chirurgica: a soli ${formatEur(bestDiff)} € dal prezzo`,
          playerIds: bestIds,
        },
      })
    }
  }

  // 3. Bonus rientro +5 (garantito se sbloccato)
  if (state.comebackAwardedIds.length > 0) {
    guaranteed.push({
      id: 'award.comeback',
      title: '🚀 Rientro col botto',
      subtitle: 'Ha conquistato il bonus rientro +5',
      playerIds: [...state.comebackAwardedIds],
    })
  }

  // 4. La Lumaca (risposte più lente / spesso ultimo a confermare!)
  const timed = statsEntries
    .filter(([, st]) => st.responseCount >= 2)
    .map(([pid, st]) => ({
      pid,
      avgMs: st.responseTotalMs / st.responseCount,
      lastCount: st.lastToAnswerCount,
    }))

  let snailWinnerId: PlayerId | null = null
  if (timed.length >= 2) {
    const bySlowest = [...timed].sort((a, b) => b.avgMs - a.avgMs || b.lastCount - a.lastCount)
    const slowest = bySlowest[0]!
    const fastest = bySlowest[bySlowest.length - 1]!
    if (slowest.avgMs - fastest.avgMs >= 450 || slowest.lastCount >= 2) {
      snailWinnerId = slowest.pid
      candidates.push({
        priority: 96,
        item: {
          id: 'award.snail',
          title: '🐌 La Lumaca',
          subtitle:
            slowest.lastCount >= 2
              ? `Ha risposto per ultimo ${slowest.lastCount} volte (${formatSec(slowest.avgMs)} s di media)`
              : `Se l’è presa comoda: media di ${formatSec(slowest.avgMs)} s a risposta`,
          playerIds: [slowest.pid],
        },
      })
    }

    // 5. Dito più veloce (risposta media più rapida, distinto dalla Lumaca)
    if (fastest.pid !== snailWinnerId && slowest.avgMs - fastest.avgMs >= 450) {
      candidates.push({
        priority: 90,
        item: {
          id: 'award.flash',
          title: '⚡ Dito più veloce',
          subtitle: `Fulmine sul telefono: media di ${formatSec(fastest.avgMs)} s a risposta`,
          playerIds: [fastest.pid],
        },
      })
    }
  }

  // 6. Fuori scala (stima più sballata della serata a Il prezzo giusto!)
  let worstDiff = 0
  let worstIds: PlayerId[] = []
  for (const [pid, st] of statsEntries) {
    if (st.worstPriceDiffCents === null) continue
    if (st.worstPriceDiffCents > worstDiff) {
      worstDiff = st.worstPriceDiffCents
      worstIds = [pid]
    } else if (st.worstPriceDiffCents === worstDiff) {
      worstIds.push(pid)
    }
  }
  if (worstDiff >= 1500 && worstIds.length > 0) {
    candidates.push({
      priority: 94,
      item: {
        id: 'award.wildcard',
        title: '💸 Fuori scala',
        subtitle: `Stima più pazza della serata: fuori di ${formatEur(worstDiff)} €!`,
        playerIds: worstIds,
      },
    })
  }

  // 7. Mucca Rosa (spirito solitario in Mente alveare)
  let topCow = 0
  let cowIds: PlayerId[] = []
  for (const [pid, st] of statsEntries) {
    if (st.pinkCowCount > topCow) {
      topCow = st.pinkCowCount
      cowIds = [pid]
    } else if (st.pinkCowCount === topCow && topCow > 0) {
      cowIds.push(pid)
    }
  }
  if (cowIds.length === 0 && state.pinkCowHits.length > 0) {
    cowIds = [...state.pinkCowHits]
    topCow = 1
  }
  if (cowIds.length > 0) {
    candidates.push({
      priority: 88,
      item: {
        id: 'award.pinkCow',
        title: '🐄 Mucca Rosa',
        subtitle:
          topCow > 1
            ? `Spirito libero: ${topCow} risposte solitarie in Mente alveare`
            : 'Unica risposta solitaria in Mente alveare',
        playerIds: cowIds,
      },
    })
  }

  // 8. Spirito di squadra (più centri in Mente alveare)
  let topHerd = 0
  let herdIds: PlayerId[] = []
  for (const [pid, st] of statsEntries) {
    if (st.herdWins > topHerd) {
      topHerd = st.herdWins
      herdIds = [pid]
    } else if (st.herdWins === topHerd && topHerd > 0) {
      herdIds.push(pid)
    }
  }
  if (topHerd >= 2 && herdIds.length > 0) {
    candidates.push({
      priority: 86,
      item: {
        id: 'award.herd',
        title: '🐑 Spirito di squadra',
        subtitle: `Sempre in sintonia con la sala (${topHerd} centri in Mente alveare)`,
        playerIds: herdIds,
      },
    })
  }

  // 9. L'Oracolo (miglior sesto senso su Alto o basso + Hot Take)
  let topOracle = 0
  let oracleIds: PlayerId[] = []
  for (const [pid, st] of statsEntries) {
    if (st.oracleHits > topOracle) {
      topOracle = st.oracleHits
      oracleIds = [pid]
    } else if (st.oracleHits === topOracle && topOracle > 0) {
      oracleIds.push(pid)
    }
  }
  if (topOracle >= 2 && oracleIds.length > 0) {
    candidates.push({
      priority: 84,
      item: {
        id: 'award.oracle',
        title: '🔮 L’Oracolo',
        subtitle: `Sesto senso imbattibile: ${topOracle} previsioni centrate`,
        playerIds: oracleIds,
      },
    })
  }

  // 10. Mano d'oro (fortuna ai Bicchieri / Slot / Casse)
  let topLucky = 0
  let luckyIds: PlayerId[] = []
  for (const [pid, st] of statsEntries) {
    if (st.luckyWins > topLucky) {
      topLucky = st.luckyWins
      luckyIds = [pid]
    } else if (st.luckyWins === topLucky && topLucky > 0) {
      luckyIds.push(pid)
    }
  }
  if (topLucky >= 1 && luckyIds.length > 0) {
    candidates.push({
      priority: 82,
      item: {
        id: 'award.lucky',
        title: '🍀 Mano d’oro',
        subtitle:
          topLucky > 1
            ? `${topLucky} colpi fortunati tra Bicchieri, Slot e Casse!`
            : 'Ha pescato il colpo fortunato della serata!',
        playerIds: luckyIds,
      },
    })
  }

  // 11. Star del microfono (Indovina la canzone)
  let topSong = 0
  let songIds: PlayerId[] = []
  for (const [pid, st] of statsEntries) {
    if (st.songWins > topSong) {
      topSong = st.songWins
      songIds = [pid]
    } else if (st.songWins === topSong && topSong > 0) {
      songIds.push(pid)
    }
  }
  if (topSong >= 1 && songIds.length > 0) {
    candidates.push({
      priority: 80,
      item: {
        id: 'award.showman',
        title: '🎤 Star del microfono',
        subtitle:
          topSong > 1 ? `Ha indovinato ${topSong} brani al volo!` : 'Orecchio assoluto a Indovina la canzone!',
        playerIds: songIds,
      },
    })
  }

  // 12. Scatto migliore (fallback/bonus se non c'è stato comeback o se serve varietà)
  if (state.bestSingleDelta) {
    candidates.push({
      priority: state.comebackAwardedIds.length > 0 ? 70 : 85,
      item: {
        id: 'award.surge',
        title: '📈 Scatto migliore',
        subtitle: `+${state.bestSingleDelta.delta} punti in un solo quesito`,
        playerIds: [state.bestSingleDelta.playerId],
      },
    })
  }

  // Selezione finale: mantieni sempre i garantiti, poi scegli fino a MAX_CEREMONY_AWARDS
  // premiando chi porta in scena volti nuovi!
  const result: AwardItem[] = [...guaranteed]
  const featuredPlayers = new Set<PlayerId>(guaranteed.flatMap((a) => a.playerIds))
  const remaining = [...candidates]

  while (result.length < MAX_CEREMONY_AWARDS && remaining.length > 0) {
    let bestIdx = 0
    let bestScore = -1
    for (let i = 0; i < remaining.length; i++) {
      const c = remaining[i]!
      const bringsNewFace = c.item.playerIds.some((pid) => !featuredPlayers.has(pid))
      const score = c.priority + (bringsNewFace ? 18 : 0)
      if (score > bestScore) {
        bestScore = score
        bestIdx = i
      }
    }
    const [picked] = remaining.splice(bestIdx, 1)
    if (!picked) break
    result.push(picked.item)
    for (const pid of picked.item.playerIds) featuredPlayers.add(pid)
  }

  return result
}
