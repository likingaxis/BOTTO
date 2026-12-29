import { paintCups } from './cups3d.js'
import type { AwardItem, PlayerPublicInfo, Snapshot } from '../../shared/contracts.js'
import type { HigherBoardView } from '../../games/higher/public.js'
import type { TakesBoardView } from '../../games/takes/public.js'
import type { HerdBoardView } from '../../games/herd/public.js'
import type { SongBoardView } from '../../games/song/public.js'
import {
  computeHueDistance,
  computeHueFractionFromDistance,
  HUES_COL_LABELS,
  HUES_ROW_LABELS,
  type HuesBoardView,
} from '../../games/hues/public.js'
import { computeCupsPosesAtElapsed, CUPS_PRIZE_META, type CupsBoardView } from '../../games/cups/public.js'
import { BAND_META, BAND_SYMBOLS, type IntermezzoBoardView } from '../../games/intermezzo/public.js'
import { face, getAvatar } from '../shared/avatars.js'
import {
  describeHigherMetric,
  formatHigherValueHtml,
  formatHigherValueText,
} from '../shared/higher-format.js'
import { escapeHtml, type ServerClockSync } from '../shared/socket.js'
import { GAME_ICONS, GAME_TITLES, GAME_TUTORIAL_SLOTS } from './copy.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>

export interface GameStageOutput {
  stageHtml: string
  promptText: string
  counterText: string
  isDemo: boolean
}

const PARTY_CUP_SVG = `
<svg viewBox="0 0 110 120" aria-hidden="true" class="tv-cup-svg">
  <defs>
    <linearGradient id="party-cup-body" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0%" stop-color="#ff7a72"/>
      <stop offset="32%" stop-color="#ee323d"/>
      <stop offset="78%" stop-color="#c9182b"/>
      <stop offset="100%" stop-color="#8f0d1f"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="108" rx="44" ry="8" fill="rgba(0,0,0,0.28)"/>
  <path d="M18 104 L28 18 Q55 10 82 18 L92 104 Q55 114 18 104 Z" fill="url(#party-cup-body)" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/>
  <ellipse cx="55" cy="18" rx="27" ry="6.5" fill="#ffd9d6" stroke="#ffffff" stroke-width="2.5"/>
  <path d="M27 52 Q55 58 83 52" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="4" stroke-linecap="round"/>
  <path d="M24 72 Q55 78 86 72" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M35 28 L29 94" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="6" stroke-linecap="round"/>
</svg>
`

let cupsRafId: number | null = null

export function renderAvatarVisual(p: PlayerPublicInfo, sizeCss: string, fontSizeCss: string): string {
  const av = getAvatar(p.avatarId)
  if (p.selfieUrl) {
    return `<img class="avatar-photo" src="${escapeHtml(p.selfieUrl)}" alt="${escapeHtml(p.name)}" style="width:${sizeCss};height:${sizeCss};" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge" style="display:none; background:${av.bg}; width:${sizeCss}; height:${sizeCss}; font-size:${fontSizeCss};">${face(av)}</span>`
  }
  return `<span class="avatar-badge" style="background:${av.bg}; width:${sizeCss}; height:${sizeCss}; font-size:${fontSizeCss};">${face(av)}</span>`
}

export function stopCupsAnimation(): void {
  if (cupsRafId !== null) {
    window.cancelAnimationFrame(cupsRafId)
    cupsRafId = null
  }
}

export function syncCupsAnimation(
  snap: TvSnapshot | null,
  uiLayer: HTMLElement,
  clock: ServerClockSync,
): void {
  stopCupsAnimation()
  const board = (snap?.board && typeof snap.board === 'object' ? snap.board : null) as CupsBoardView | null
  if (!snap || !board || board.kind !== 'cups') {
    return
  }

  const host = uiLayer.querySelector<HTMLElement>('.tv-cups-arena')
  if (!host) return
  if (snap.phase !== 'open' || board.stepName !== 'shuffle') {
    const peek = board.stepName === 'peek'
    paintCups(
      host,
      board,
      computeCupsPosesAtElapsed(
        board.cupCount,
        peek ? [] : board.swaps,
        board.swapDurationMs,
        board.swaps.length * board.swapDurationMs + 1,
      ),
      peek || !!board.reveal,
    )
    return
  }
  const slotSpacingPct = 100 / board.cupCount
  const tickFrame = (): void => {
    const arena = uiLayer.querySelector<HTMLElement>('.tv-cups-arena')
    if (!arena) return
    const started = board.shuffleStartedAtMs ?? clock.now()
    const elapsedMs = snap.paused
      ? Math.max(0, board.swaps.length * board.swapDurationMs - (snap.remainingMs ?? 0))
      : Math.max(0, clock.now() - started)

    const poses = computeCupsPosesAtElapsed(board.cupCount, board.swaps, board.swapDurationMs, elapsedMs)

    paintCups(arena, board, poses, false)
    for (const pose of poses) {
      const el = arena.querySelector<HTMLElement>(`[data-cup-id="${pose.cupId}"]`)
      if (!el) continue
      const leftPct = (pose.slotX + 0.5) * slotSpacingPct
      const yCqw = pose.arcY * 4.6
      const scale = 1 + pose.arcY * 0.08
      el.style.left = `${leftPct}%`
      el.style.transform = `translate(-50%, ${yCqw.toFixed(2)}cqw) scale(${scale.toFixed(3)})`
      el.style.zIndex = String(10 + Math.round(pose.arcY * 5))
    }

    if (!snap.paused) {
      cupsRafId = window.requestAnimationFrame(tickFrame)
    }
  }

  tickFrame()
}

export function herdGroups(board: HerdBoardView, players: Map<string, PlayerPublicInfo>) {
  const groups =
    board.reveal?.groups.map((g) => ({
      label: g.label,
      n: g.playerIds.length,
      win: g.fraction >= 0.99,
      pink: g.isPinkCow,
      people: g.playerIds.map((id) => players.get(id)?.name ?? '').join(' · '),
    })) ??
    board.lockedGroups?.map((g) => ({ label: g.label, n: g.count, win: false, pink: false, people: '' }))
  if (!groups) return ''
  const sorted = [...groups].sort((a, b) => Number(b.win) - Number(a.win) || b.n - a.n)
  const rest = sorted.slice(6)
  const otherWins = rest.filter((g) => g.win).length
  return `<div class="flock">${sorted
    .slice(0, 6)
    .map(
      (g) =>
        `<div class="${g.win ? 'gold' : g.pink ? 'pink' : ''}"><b>${escapeHtml(g.label)}</b><strong>×${g.n}</strong><small>${g.pink ? 'Mucca rosa · ' : g.win ? '★ ' : ''}${escapeHtml(g.people) || (g.n === 1 ? 'Una risposta' : g.n + ' risposte')}</small></div>`,
    )
    .join('')}</div>
 <div class="total">${groups.length} gruppi${rest.length ? ' · Altri ' + rest.length + ' gruppi (' + rest.reduce((n, g) => n + g.n, 0) + ' risposte)' : ''}${otherWins ? ' · ' + otherWins + ' vincenti fuori elenco' : ''}</div>`
}
function renderHighlighted(text: string, highlight?: string | null): string {
  if (!highlight) return escapeHtml(text)
  const clean = highlight.trim()
  if (!clean) return escapeHtml(text)
  const idx = text.toLowerCase().indexOf(clean.toLowerCase())
  if (idx === -1) return escapeHtml(text)
  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + clean.length)
  const after = text.slice(idx + clean.length)
  return `${escapeHtml(before)}<mark>${escapeHtml(match)}</mark>${escapeHtml(after)}`
}

function subjectImage(url?: string | null) {
  if (!url || !url.startsWith('/') || url.startsWith('//')) return ''
  const safeUrl = escapeHtml(url)
  return `<div class="comparison-photo-frame"><img class="comparison-photo-bg" src="${safeUrl}" alt="" aria-hidden="true"><img class="comparison-photo" src="${safeUrl}" alt=""></div>`
}

const SONG_NOTE_GOLD_SVG = `
<svg viewBox="0 0 64 72" aria-hidden="true" class="song-note-svg">
  <defs>
    <linearGradient id="sn-gold" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="#fff8ad"/>
      <stop offset="48%" stop-color="#ffcf24"/>
      <stop offset="100%" stop-color="#eb7e0c"/>
    </linearGradient>
  </defs>
  <path d="M35 10 V46 C31 43 24 43 19 46 C12 50 10 58 15 62 C20 66 29 64 35 59 C39 56 41 51 41 46 V24 L55 20 V10 Z" fill="url(#sn-gold)" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
</svg>`

const SONG_NOTE_PINK_SVG = `
<svg viewBox="0 0 84 74" aria-hidden="true" class="song-note-svg">
  <defs>
    <linearGradient id="sn-pink" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="#ffc9f4"/>
      <stop offset="48%" stop-color="#ff5fd2"/>
      <stop offset="100%" stop-color="#b81994"/>
    </linearGradient>
  </defs>
  <path d="M29 14 L67 8 V48 C63 45 56 45 51 48 C45 52 44 59 49 63 C54 67 63 65 68 60 C72 57 73 53 73 48 V18 L35 24 V54 C31 51 24 51 19 54 C13 58 12 65 17 69 C22 73 31 71 36 66 C40 63 41 59 41 54 V24 Z" fill="url(#sn-pink)" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
</svg>`

interface AwardVisualMeta {
  theme: 'gold' | 'cyan' | 'emerald' | 'coral' | 'pink' | 'violet' | 'lime' | 'electric' | 'magenta' | 'teal'
  kicker: string
  emblemHtml: string
  hasCrown?: boolean
}

const AWARD_SNAIL_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-snail-bg" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#e3ff8c"/>
      <stop offset="55%" stop-color="#7bc928"/>
      <stop offset="100%" stop-color="#3e7d12"/>
    </radialGradient>
    <linearGradient id="aw-shell-g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffe082"/>
      <stop offset="55%" stop-color="#f59e28"/>
      <stop offset="100%" stop-color="#b5590c"/>
    </linearGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#3f7a12" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-snail-bg)"/>
  <path d="M18 53 Q40 57 60 51 Q64 46 57 42 Q50 40 46 45 L22 46 Q15 48 18 53 Z" fill="#fff3b0" stroke="#754308" stroke-width="2.2"/>
  <circle cx="35" cy="39" r="14" fill="url(#aw-shell-g)" stroke="#ffffff" stroke-width="2.4"/>
  <path d="M35 39 m-7 0 a7 7 0 1 1 14 0 a5 5 0 1 1 -10 0 a2.5 2.5 0 1 1 5 0" fill="none" stroke="#fff4c4" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M55 43 L59 31 M60 44 L65 34" stroke="#754308" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="59" cy="30" r="3.4" fill="#ffffff" stroke="#754308" stroke-width="1.8"/>
  <circle cx="65" cy="33" r="3.4" fill="#ffffff" stroke="#754308" stroke-width="1.8"/>
</svg>`

const AWARD_FLASH_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-flash-bg" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#8cf4ff"/>
      <stop offset="55%" stop-color="#2c7ef7"/>
      <stop offset="100%" stop-color="#193ba6"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#1b3fa8" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-flash-bg)"/>
  <circle cx="40" cy="43" r="15" fill="#ffffff" stroke="#173894" stroke-width="2.4"/>
  <rect x="35" y="21" width="10" height="5" rx="2" fill="#ffd93d" stroke="#173894" stroke-width="1.8"/>
  <polygon points="44,31 32,45 40,45 36,56 49,41 41,41" fill="#ffad0a" stroke="#173894" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`

const AWARD_WILDCARD_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-wild-bg" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#ffadf0"/>
      <stop offset="55%" stop-color="#e0369c"/>
      <stop offset="100%" stop-color="#8c1260"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#8c1260" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-wild-bg)"/>
  <path d="M18 39 L28 33 L28 45 Z M62 39 L52 33 L52 45 Z" fill="#ffffff" opacity="0.92"/>
  <rect x="26" y="26" width="28" height="28" rx="7" fill="#ffd233" stroke="#ffffff" stroke-width="2.5" transform="rotate(-10 40 40)"/>
  <text x="40" y="47" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" fill="#7d2500">€!</text>
</svg>`

const AWARD_ORACLE_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-orc-bg" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#d8b8ff"/>
      <stop offset="55%" stop-color="#7c4dff"/>
      <stop offset="100%" stop-color="#3f1ea6"/>
    </radialGradient>
    <radialGradient id="aw-orb-g" cx="36%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#9beeff"/>
      <stop offset="100%" stop-color="#4e6bff"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#3f1ea6" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-orc-bg)"/>
  <circle cx="40" cy="36" r="15" fill="url(#aw-orb-g)" stroke="#ffffff" stroke-width="2.6"/>
  <path d="M27 54 Q40 49 53 54 L50 60 Q40 57 30 60 Z" fill="#ffca28" stroke="#ffffff" stroke-width="2"/>
  <circle cx="34" cy="31" r="3.5" fill="#ffffff" opacity="0.9"/>
</svg>`

const AWARD_LUCKY_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-lck-bg" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#99ffe3"/>
      <stop offset="55%" stop-color="#12b886"/>
      <stop offset="100%" stop-color="#086b52"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#086b52" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-lck-bg)"/>
  <circle cx="33" cy="31" r="8.5" fill="#fff275" stroke="#ffffff" stroke-width="2"/>
  <circle cx="47" cy="31" r="8.5" fill="#fff275" stroke="#ffffff" stroke-width="2"/>
  <circle cx="33" cy="45" r="8.5" fill="#fff275" stroke="#ffffff" stroke-width="2"/>
  <circle cx="47" cy="45" r="8.5" fill="#fff275" stroke="#ffffff" stroke-width="2"/>
  <path d="M40 46 Q41 56 35 61" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
</svg>`

const AWARD_SHOWMAN_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-shw-bg" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#ffc2f0"/>
      <stop offset="55%" stop-color="#b63ee8"/>
      <stop offset="100%" stop-color="#5d1494"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#5d1494" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-shw-bg)"/>
  <rect x="31" y="19" width="18" height="26" rx="9" fill="#eef9ff" stroke="#ffffff" stroke-width="2.2"/>
  <path d="M25 38 A15 15 0 0 0 55 38 M40 53 V61 M31 61 H49" fill="none" stroke="#ffdf4d" stroke-width="3.8" stroke-linecap="round"/>
</svg>`

const AWARD_BULLSEYE_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-tgt-g" cx="38%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#8cf4ff"/>
      <stop offset="55%" stop-color="#00b4dc"/>
      <stop offset="100%" stop-color="#006e9c"/>
    </radialGradient>
    <linearGradient id="aw-dart-g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff4a8"/>
      <stop offset="55%" stop-color="#ffbb1c"/>
      <stop offset="100%" stop-color="#d96c00"/>
    </linearGradient>
  </defs>
  <circle cx="38" cy="42" r="30" fill="#ffffff" stroke="#0b6f96" stroke-width="3.5"/>
  <circle cx="38" cy="42" r="24" fill="url(#aw-tgt-g)"/>
  <circle cx="38" cy="42" r="15.5" fill="#ffffff"/>
  <circle cx="38" cy="42" r="8.5" fill="#ff4c4c"/>
  <circle cx="38" cy="42" r="3.5" fill="#fff4a3"/>
  <path d="M40 40 L63 17" stroke="#183852" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M40 40 L63 17" stroke="url(#aw-dart-g)" stroke-width="3.2" stroke-linecap="round"/>
  <polygon points="57,11 71,9 69,23 61,19" fill="#ff5442" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="39" cy="41" r="3.2" fill="#fff8c6"/>
</svg>`

const AWARD_TEAM_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-herd-g" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#a6f7ad"/>
      <stop offset="55%" stop-color="#28bd64"/>
      <stop offset="100%" stop-color="#0d7a40"/>
    </radialGradient>
    <linearGradient id="aw-star-g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8b5"/>
      <stop offset="55%" stop-color="#ffca28"/>
      <stop offset="100%" stop-color="#e58700"/>
    </linearGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#137b42" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-herd-g)"/>
  <path d="M29 22 L32.2 31.2 L42 31.5 L34.2 37.3 L37 46.8 L29 41.2 L21 46.8 L23.8 37.3 L16 31.5 L25.8 31.2 Z" fill="url(#aw-star-g)" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M51 31 L53.5 38.2 L61 38.5 L55 43 L57.2 50.4 L51 46 L44.8 50.4 L47 43 L41 38.5 L48.5 38.2 Z" fill="url(#aw-star-g)" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M24 54 Q40 62 56 54" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
</svg>`

const AWARD_SURGE_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-surge-g" cx="35%" cy="25%" r="72%">
      <stop offset="0%" stop-color="#ffba7a"/>
      <stop offset="55%" stop-color="#f75639"/>
      <stop offset="100%" stop-color="#b82314"/>
    </radialGradient>
    <linearGradient id="aw-bolt-g" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#fff9bd"/>
      <stop offset="55%" stop-color="#ffd02b"/>
      <stop offset="100%" stop-color="#ff8c00"/>
    </linearGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#b32a17" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-surge-g)"/>
  <polygon points="46,16 25,43 39,43 33,64 56,36 42,36" fill="url(#aw-bolt-g)" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round"/>
</svg>`

const AWARD_PINK_SVG = `
<svg viewBox="0 0 80 80" aria-hidden="true" class="award-emblem-svg">
  <defs>
    <radialGradient id="aw-pink-g" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#ffc9e6"/>
      <stop offset="55%" stop-color="#f059a6"/>
      <stop offset="100%" stop-color="#a81d68"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="40" r="31" fill="#ffffff" stroke="#a61e65" stroke-width="3.5"/>
  <circle cx="40" cy="40" r="25" fill="url(#aw-pink-g)"/>
  <ellipse cx="40" cy="44" rx="16" ry="11" fill="#ffe1ef" stroke="#ffffff" stroke-width="2.4"/>
  <circle cx="34" cy="44" r="3.1" fill="#c93680"/>
  <circle cx="46" cy="44" r="3.1" fill="#c93680"/>
  <circle cx="32" cy="31" r="2.8" fill="#ffffff"/>
  <circle cx="48" cy="31" r="2.8" fill="#ffffff"/>
</svg>`

function awardMeta(id: string): AwardVisualMeta {
  if (id === 'award.winner') {
    return {
      theme: 'gold',
      kicker: 'Trofeo della serata',
      emblemHtml: `<img class="award-emblem-img" src="/assets/icons/party/trophy.webp" alt="">`,
      hasCrown: true,
    }
  }
  if (id === 'award.sniper' || id === 'award.price') {
    return {
      theme: 'cyan',
      kicker: 'Occhio chirurgico',
      emblemHtml: AWARD_BULLSEYE_SVG,
    }
  }
  if (id === 'award.herd') {
    return {
      theme: 'emerald',
      kicker: 'Sintonia totale',
      emblemHtml: AWARD_TEAM_SVG,
    }
  }
  if (id === 'award.comeback' || id === 'award.surge') {
    return {
      theme: 'coral',
      kicker: 'Scatto imparabile',
      emblemHtml: AWARD_SURGE_SVG,
    }
  }
  if (id === 'award.snail') {
    return {
      theme: 'lime',
      kicker: 'Con tutta calma',
      emblemHtml: AWARD_SNAIL_SVG,
    }
  }
  if (id === 'award.flash') {
    return {
      theme: 'electric',
      kicker: 'Riflessi fulminei',
      emblemHtml: AWARD_FLASH_SVG,
    }
  }
  if (id === 'award.wildcard') {
    return {
      theme: 'magenta',
      kicker: 'Brivido puro',
      emblemHtml: AWARD_WILDCARD_SVG,
    }
  }
  if (id === 'award.oracle') {
    return {
      theme: 'violet',
      kicker: 'Sfera di cristallo',
      emblemHtml: AWARD_ORACLE_SVG,
    }
  }
  if (id === 'award.lucky') {
    return {
      theme: 'teal',
      kicker: 'Baciato dalla sorte',
      emblemHtml: AWARD_LUCKY_SVG,
    }
  }
  if (id === 'award.showman') {
    return {
      theme: 'magenta',
      kicker: 'Orecchio assoluto',
      emblemHtml: AWARD_SHOWMAN_SVG,
    }
  }
  if (id === 'award.pinkCow') {
    return {
      theme: 'pink',
      kicker: 'Spirito ribelle',
      emblemHtml: AWARD_PINK_SVG,
    }
  }
  return {
    theme: 'violet',
    kicker: 'Premio speciale',
    emblemHtml: `<img class="award-emblem-img" src="/assets/icons/party/star.webp" alt="">`,
  }
}

const AWARD_CONFETTI_HTML = `<div class="award-confetti" aria-hidden="true">${Array.from(
  { length: 18 },
  (_, i) => `<i style="--ci:${i}"></i>`,
).join('')}</div>`

function renderAwardActors(
  playerIds: readonly string[],
  playerMap: Map<string, PlayerPublicInfo>,
  playerIndexMap: Map<string, number>,
  hasCrown: boolean,
): string {
  const shown = playerIds
    .slice(0, 4)
    .map((id) => ({ p: playerMap.get(id), idx: playerIndexMap.get(id) ?? 0 }))
    .filter((entry): entry is { p: PlayerPublicInfo; idx: number } => Boolean(entry.p))
  return shown
    .map(({ p, idx }, pos) => {
      const posePct = (idx % 6) * 20
      const tint = idx % 6
      return `<div class="award-actor" data-tint="${tint}" style="--pose:${posePct}%;--actor-i:${pos}">
        ${hasCrown ? `<img class="award-crown" src="/assets/icons/party/crown.webp" alt="">` : ''}
        <div class="award-head ${p.selfieUrl ? 'is-selfie' : 'is-tv'}">${renderAvatarVisual(p, 'var(--actor-face)', 'calc(var(--actor-face) * 0.66)')}</div>
      </div>`
    })
    .join('')
}
export function renderGameStage(snap: TvSnapshot): GameStageOutput {
  const playerMap = new Map(snap.players.map((p) => [p.playerId, p]))
  const gameId = snap.game ?? 'price'

  if (snap.phase === 'draw') {
    const title = GAME_TITLES[gameId] ?? 'BOTTO!'
    const icon = GAME_ICONS[gameId] ?? '/assets/icons/prezzo.svg'
    return {
      stageHtml: `
        <div class="draw-presenter" aria-hidden="true"><div></div></div>
        <div class="wheel-case"><div class="spark-ring" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--turn:${i * 36}deg;--reach:${i % 2 ? 17 : 19}cqw"></i>`).join('')}</div>
        <div class="roulette"><div>${[...Object.keys(GAME_ICONS).filter((k) => k !== 'cards' && k !== gameId), gameId].map((k) => `<img src="${escapeHtml(GAME_ICONS[k] ?? icon)}" alt="">`).join('')}</div></div></div>
        <h2 class="picked">${escapeHtml(title)}</h2>
      `,
      promptText: 'Si gioca tutti insieme!',
      counterText: '',
      isDemo: false,
    }
  }

  const raw = snap.board && typeof snap.board === 'object' ? (snap.board as Record<string, unknown>) : null
  const kind = raw?.kind as string | undefined

  if (snap.phase === 'break' || kind === 'break') {
    const currentBlock = Number(raw?.currentBlock ?? 1)
    const blockCount = Number(raw?.blockCount ?? 1)
    return {
      stageHtml: `
        <div class="tv-statement-sheet pause-block">
          <div class="siesta" aria-hidden="true"><i>z</i><i>Z</i></div>
          <span class="pause-ribbon">Pausa · Blocco ${currentBlock} di ${blockCount}</span>
          <h2 class="pause-title">Un brindisi e si riparte!</h2>
          <p class="pause-note">La Regia fa ripartire il prossimo blocco quando siete pronti.</p>
        </div>
      `,
      promptText: 'Pausa! È il momento di un brindisi.',
      counterText: `${snap.players.length} in sala`,
      isDemo: false,
    }
  }

  if (snap.phase === 'finale' || kind === 'finale') {
    const total = Number(raw?.total ?? 3)
    return {
      stageHtml: `
        <div class="tv-statement-sheet">
          <span class="pill tv-pill pill-demo">GRAN FINALE</span>
          <h2 style="margin:0; font-size:3cqw;">Ultime ${total} stime per la vittoria!</h2>
          <p style="margin:0; font-size:1.5cqw; color:var(--ink-muted);">Fino a 100 punti in palio · nessun bonus rientro nel finale.</p>
        </div>
      `,
      promptText: 'Preparate i telefoni per il Gran Finale!',
      counterText: `${snap.players.length} in gioco`,
      isDemo: false,
    }
  }

  if (snap.phase === 'awards' || kind === 'awards') {
    const awards = (raw?.awards as AwardItem[] | undefined) ?? []
    const playerIndexMap = new Map(snap.players.map((p, idx) => [p.playerId, idx]))
    return {
      stageHtml: `
        <div class="tv-awards-grid ceremony" data-step-ms="${Number(raw?.stepMs ?? 4500)}">
          ${awards
            .map((a) => {
              const meta = awardMeta(a.id)
              const cleanTitle = a.title.replace(/^[^\p{L}\p{N}]+/u, '')
              const castCount = Math.min(4, a.playerIds.length)
              const namesText = a.playerIds.map((id) => escapeHtml(playerMap.get(id)?.name ?? id)).join(' · ')
              return `
            <article class="tv-award-card" data-award="${escapeHtml(a.id)}" data-theme="${meta.theme}" data-cast="${castCount}">
              ${AWARD_CONFETTI_HTML}
              <header class="award-ribbon">
                <div class="award-emblem">${meta.emblemHtml}</div>
                <div class="award-heading">
                  <span class="award-kicker">${escapeHtml(meta.kicker)}</span>
                  <h3 class="award-title">${escapeHtml(cleanTitle)}</h3>
                </div>
              </header>
              <div class="award-stage">
                <div class="award-sunburst" aria-hidden="true"></div>
                <div class="award-pedestal" aria-hidden="true"></div>
                <div class="team award-cast">${renderAwardActors(a.playerIds, playerMap, playerIndexMap, Boolean(meta.hasCrown))}</div>
              </div>
              <div class="award-banner">
                <div class="award-names">${namesText}</div>
                <div class="tv-subtitle">${escapeHtml(a.subtitle)}</div>
              </div>
            </article>
          `
            })
            .join('')}
        </div>
      `,
      promptText: 'Pagelle ufficiali della serata!',
      counterText: 'Podio tra un attimo…',
      isDemo: false,
    }
  }

  if (kind === 'higher') {
    const board = raw as unknown as HigherBoardView
    const reveal = board.reveal
    const metric = describeHigherMetric(board.metricLabel, board.periodLabel)
    const valueAHtml = formatHigherValueHtml(board.valueA, board.metricLabel)
    const valueBHtml = reveal ? formatHigherValueHtml(reveal.valueB, board.metricLabel) : '<span class="higher-val-num">?</span>'
    const valueBText = reveal ? formatHigherValueText(reveal.valueB, board.metricLabel) : ''

    let socialHtml = ''
    let promptText = `Scegli sul telefono: «${board.termB}» è più alto o più basso?`
    let counterText = `${board.answeredCount} / ${board.eligibleCount} risposte`

    if (reveal) {
      const sortSelfieFirst = (list: PlayerPublicInfo[]): PlayerPublicInfo[] =>
        [...list].sort((a, b) => Number(Boolean(b.selfieUrl)) - Number(Boolean(a.selfieUrl)))

      const higherPlayers: PlayerPublicInfo[] = []
      const lowerPlayers: PlayerPublicInfo[] = []
      for (const [pid, pick] of Object.entries(reveal.picks)) {
        const p = playerMap.get(pid)
        if (!p) continue
        if (pick === 'higher') higherPlayers.push(p)
        else lowerPlayers.push(p)
      }

      const answeredCount = Object.keys(reveal.picks).length
      const abstainedCount = Math.max(0, board.eligibleCount - answeredCount)
      const abstainedPlayers =
        abstainedCount > 0
          ? snap.players
              .filter((p) => !(p.playerId in reveal.picks) && !p.spectator)
              .slice(0, abstainedCount)
          : []

      const winners = reveal.winnerPlayerIds
        .map((id) => playerMap.get(id))
        .filter((p): p is PlayerPublicInfo => Boolean(p))
      const loneWinner = winners.length === 1 && board.eligibleCount >= 2 ? winners[0]! : null
      const maxVisiblePerLane = snap.players.length >= 10 ? 3 : 4

      const renderLane = (
        side: 'higher' | 'lower',
        label: string,
        symbol: string,
        list: PlayerPublicInfo[],
      ): string => {
        const isCorrect = reveal.correctPick === side
        const ordered = sortSelfieFirst(list)
        const visible = ordered.slice(0, maxVisiblePerLane)
        const overflow = ordered.length - visible.length
        const isLoneLane = Boolean(loneWinner && isCorrect)

        let body: string
        if (isLoneLane && loneWinner) {
          body = `
            <div class="higher-lone-hero">
              <div class="higher-lone-avatar">
                <img class="higher-lone-crown" src="/assets/icons/party/crown.webp" alt="">
                ${renderAvatarVisual(loneWinner, '4.2cqw', '2.3cqw')}
              </div>
              <div class="higher-lone-copy">
                <span class="higher-lone-kicker">Unico a indovinare!</span>
                <strong class="higher-lone-name">${escapeHtml(loneWinner.name)}</strong>
              </div>
            </div>
          `
        } else if (ordered.length === 0) {
          body = `<div class="higher-lane-empty">Nessun voto</div>`
        } else {
          body = `
            <div class="higher-faces-row">
              ${visible
                .map(
                  (p) => `
                <div class="higher-face-chip">
                  ${renderAvatarVisual(p, '3.35cqw', '1.85cqw')}
                  <span>${escapeHtml(p.name)}</span>
                </div>
              `,
                )
                .join('')}
              ${overflow > 0 ? `<span class="higher-overflow-pill tabular">+${overflow} altri</span>` : ''}
            </div>
          `
        }

        return `
          <div class="higher-lane lane-${side} ${isCorrect ? 'is-correct' : 'is-wrong'} ${isLoneLane ? 'is-lone-winner' : ''}">
            <div class="higher-lane-head">
              <span class="higher-lane-label">${symbol} ${label}</span>
              <span class="higher-lane-count tabular">${ordered.length}</span>
            </div>
            ${body}
          </div>
        `
      }

      const abstainedHtml =
        abstainedCount > 0
          ? `
            <div class="higher-lane lane-abstain">
              <div class="higher-lane-head">
                <span class="higher-lane-label">Astenuti</span>
                <span class="higher-lane-count tabular">${abstainedCount}</span>
              </div>
              <div class="higher-faces-row">
                ${abstainedPlayers
                  .slice(0, 2)
                  .map(
                    (p) => `
                  <div class="higher-face-chip is-muted">
                    ${renderAvatarVisual(p, '2.9cqw', '1.6cqw')}
                    <span>${escapeHtml(p.name)}</span>
                  </div>
                `,
                  )
                  .join('')}
                ${abstainedCount > Math.min(2, abstainedPlayers.length) ? `<span class="higher-overflow-pill is-muted tabular">+${abstainedCount - Math.min(2, abstainedPlayers.length)}</span>` : ''}
              </div>
            </div>
          `
          : ''

      socialHtml = `
        <div class="higher-social ${abstainedCount > 0 ? 'has-abstained' : ''}">
          ${renderLane('higher', 'Più alto', '▲', higherPlayers)}
          ${renderLane('lower', 'Più basso', '▼', lowerPlayers)}
          ${abstainedHtml}
        </div>
      `

      const verdictWord = reveal.correctPick === 'higher' ? 'più alto' : 'più basso'
      if (loneWinner) {
        promptText = `Solo ${loneWinner.name} ci ha preso! «${board.termB}» è ${verdictWord} (${valueBText}).`
      } else if (answeredCount > 0 && winners.length === 0) {
        promptText = `Nessuno ci ha preso! «${board.termB}» è ${verdictWord} (${valueBText}).`
      } else if (answeredCount >= 2 && winners.length === board.eligibleCount) {
        promptText = `Tutti a segno! «${board.termB}» è ${verdictWord} (${valueBText}).`
      } else {
        promptText = `«${board.termB}» è ${verdictWord}: ${valueBText}.`
      }
      counterText = `${winners.length} / ${board.eligibleCount} a segno`
    }

    return {
      isDemo: board.isDemo,
      counterText,
      promptText,
      stageHtml: `
        <div class="higher-stage ${reveal ? 'is-reveal' : 'is-open'}">
          <div class="higher-question-head">
            <h2 class="higher-question-title">${escapeHtml(metric.tvQuestion)}</h2>
            ${metric.periodBadge ? `<span class="higher-period-pill">${escapeHtml(metric.periodBadge)}</span>` : ''}
          </div>
          <div class="tv-higher-row" data-pick="${reveal?.correctPick ?? 'pending'}">
            <div class="tv-higher-card">${subjectImage(board.imageUrlA)}
              <span class="pill tv-pill">Riferimento</span>
              <div class="tv-higher-term">${escapeHtml(board.termA)}</div>
              <div class="tv-higher-val tabular">${valueAHtml}</div>
            </div>
            <div class="tv-higher-card card-b">${subjectImage(board.imageUrlB)}
              <span class="pill tv-pill verdict">${reveal ? (reveal.correctPick === 'higher' ? 'Più alto' : 'Più basso') : 'Alto o basso?'}</span>
              <div class="tv-higher-term">${escapeHtml(board.termB)}</div>
              <div class="tv-higher-val tabular result">${valueBHtml}</div>
            </div>
          </div>
          ${socialHtml}
        </div>
      `,
    }
  }

  if (kind === 'takes') {
    const board = raw as unknown as TakesBoardView
    const reveal = board.reveal
    return {
      isDemo: board.isDemo,
      counterText: `${board.answeredCount} / ${board.eligibleCount} risposte`,
      promptText: reveal ? 'Ecco come avete votato!' : board.questionPrompt,
      stageHtml: `
        <div class="tv-statement-sheet diner">
          <span class="pill tv-pill diner-phase">${reveal ? 'Il voto della sala' : board.stepName === 'vote' ? 'Passo 1 · Voto anonimo' : 'Passo 2 · Previsione %'}</span>
          <h2 class="diner-quote">«${renderHighlighted(board.statement, board.highlight)}»</h2>
          ${
            reveal
              ? reveal.cancelledInsufficientVotes
                ? `<div class="pill tv-pill pill-paused">Annullato: servono almeno 4 voti per l’anonimato (${reveal.validVotes} ricevuti).</div>`
                : `
                <div class="poll">
                  <div class="vote-totals">
                    <span>Sì <b>${Math.round(reveal.exactYesPercent ?? 0)}%</b> <small>(${reveal.yesCount})</small></span>
                    <span><small>(${reveal.noCount})</small> <b>${100 - Math.round(reveal.exactYesPercent ?? 0)}%</b> No</span>
                  </div>
                  <div class="tv-meter-bar">
                    <div class="tv-meter-fill" style="width:${Math.round(reveal.exactYesPercent ?? 0)}%"></div>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      `,
    }
  }

  if (kind === 'herd') {
    const board = raw as unknown as HerdBoardView
    const reveal = board.reveal
    return {
      isDemo: board.isDemo,
      counterText: `${board.answeredCount} / ${board.eligibleCount} risposte`,
      promptText:
        snap.phase === 'locked'
          ? 'Controllo sinonimi in regia…'
          : reveal
            ? reveal.groups.some((g) => g.fraction >= 0.99)
              ? 'In oro le risposte vincenti!'
              : 'Nessun gruppo a punteggio pieno.'
            : board.ruleHint,
      stageHtml: `
        <div class="meadow">
          <div class="pasture" data-variant="${escapeHtml(board.variant)}"><img src="${GAME_ICONS.herd}" alt=""><div><span class="pasture-badge">${board.variant === 'gregge' ? 'Gregge · La più comune' : 'Gemello · In coppia'}</span><h2>${renderHighlighted(board.promptText, board.highlight)}</h2></div></div>
          ${herdGroups(board, playerMap)}
        </div>
      `,
    }
  }

  if (kind === 'song') {
    const board = raw as unknown as SongBoardView
    const reveal = board.reveal
    const winnerName = board.winnerId ? (playerMap.get(board.winnerId)?.name ?? board.winnerId) : null
    return {
      isDemo: board.isDemo,
      counterText: board.stepName === 'vote' ? `${board.votesReceived} / ${board.votersEligible} voti` : '',
      promptText: reveal ? 'Si torna in pista!' : board.questionPrompt,
      stageHtml: `
        <div class="jukebox">
        <div class="turntable" aria-hidden="true"><div class="vinyl"></div><i></i><b class="note-gold">${SONG_NOTE_GOLD_SVG}</b><em class="note-pink">${SONG_NOTE_PINK_SVG}</em></div><div class="music-call">
          ${winnerName ? `<span class="pill tv-pill">Titolo indovinato da ${escapeHtml(winnerName)}!</span>` : ''}
          ${
            reveal
              ? `
            <h2 style="margin:0; font-size:2.6cqw;">«${escapeHtml(reveal.title)}»</h2>
            <div style="font-size:1.5cqw; color:var(--ink-muted);">${escapeHtml(reveal.artist)}</div>
            ${reveal.performed ? `<div class="pill tv-pill">Voti karaoke: ${reveal.yesVotes} Sì · ${reveal.noVotes} No ${reveal.bonusAwarded ? '· Bonus +20%!' : ''}</div>` : ''}
          `
              : `<h2>${board.stepName === 'vote' ? 'Il verdetto' : board.stepName === 'listen' ? 'Che pezzo è?' : 'Microfono aperto'}</h2>`
          }
        </div></div>
      `,
    }
  }

  if (kind === 'hues') {
    const board = raw as unknown as HuesBoardView
    const reveal = board.reveal
    const giverName = playerMap.get(board.clueGiverId)?.name ?? board.clueGiverId
    const paid =
      reveal?.guesses
        .map((g) => ({
          name: playerMap.get(g.playerId)?.name ?? 'Ospite',
          share: computeHueFractionFromDistance(
            computeHueDistance(g.row, g.col, reveal.targetRow, reveal.targetCol),
          ),
        }))
        .filter((g) => g.share > 0)
        .sort((a, b) => b.share - a.share) ?? []
    const panel = (start: number) =>
      paid.length
        ? `<aside class="hue-scores">${paid
            .slice(start, start + 9)
            .map((g) => {
              const pct = Math.round(g.share * 100)
              return `<div data-tier="${pct}"><b>${escapeHtml(g.name)}</b><strong>${pct}%</strong></div>`
            })
            .join('')}</aside>`
        : ''
    const guessesByCell = new Map<string, number>()
    if (reveal) {
      for (const g of reveal.guesses) {
        const key = `${g.row},${g.col}`
        guessesByCell.set(key, (guessesByCell.get(key) ?? 0) + 1)
      }
    }

    return {
      isDemo: false,
      counterText:
        board.stepName === 'clue'
          ? `Suggerisce ${giverName}`
          : `${board.answeredCount} / ${board.guessersEligible} scelte`,
      promptText: reveal
        ? reveal.cancelledNoClue
          ? 'Nessun indizio confermato in tempo.'
          : `Il bersaglio era ${reveal.targetCoord}!`
        : board.questionPrompt,
      stageHtml: `
        ${panel(0)}<div class="hues-board-wrap">
          <div class="pill tv-pill">Suggeritore: <strong>${escapeHtml(giverName)}</strong></div>
          <div class="hues-grid">
            <div></div>
            ${HUES_COL_LABELS.map((c) => `<div class="hues-axis">${c}</div>`).join('')}
            ${board.swatches
              .map(
                (rowArr, rIdx) => `
              <div class="hues-axis">${HUES_ROW_LABELS[rIdx]}</div>
              ${rowArr
                .map((hex, cIdx) => {
                  const isTarget = Boolean(
                    reveal &&
                      !reveal.cancelledNoClue &&
                      reveal.targetRow === rIdx &&
                      reveal.targetCol === cIdx,
                  )
                  const count = guessesByCell.get(`${rIdx},${cIdx}`) ?? 0
                  const share =
                    reveal && !reveal.cancelledNoClue
                      ? computeHueFractionFromDistance(
                          computeHueDistance(rIdx, cIdx, reveal.targetRow, reveal.targetCol),
                        )
                      : 0
                  return `<div data-share="${share}" class="hues-cell tv-cell ${isTarget ? 'target-hit' : ''}" style="background:${hex};">${isTarget || count > 0 ? `<span class="count">${isTarget ? '★' + (count || '') : count}</span>` : ''}</div>`
                })
                .join('')}
            `,
              )
              .join('')}
          </div>
          <div class="tv-subtitle">${reveal && !reveal.cancelledNoClue ? '★ Centro 100% · 1 passo 60% · 2 passi 25%<br>Numero = giocatori sulla casella' : escapeHtml(board.screenNote)}</div>
        </div>${panel(9)}
      `,
    }
  }

  if (kind === 'cups') {
    const board = raw as unknown as CupsBoardView
    const reveal = board.reveal
    const isIntro = snap.phase === 'intro'
    const isPeek = snap.phase === 'open' && board.stepName === 'peek'
    const isShuffle = snap.phase === 'open' && board.stepName === 'shuffle'
    const isPick = snap.phase === 'open' && board.stepName === 'pick'
    const isLifted = isIntro || isPeek || Boolean(reveal)
    const slotSpacingPct = 100 / board.cupCount

    const finalPoses = computeCupsPosesAtElapsed(
      board.cupCount,
      board.swaps,
      board.swapDurationMs,
      board.swaps.length * board.swapDurationMs + 100,
    )

    const cupPoses =
      isIntro || isPeek
        ? Array.from({ length: board.cupCount }, (_, i) => ({ cupId: i, slotX: i, arcY: 0, currentSlot: i }))
        : finalPoses

    const prizesUnderSlots = reveal ? reveal.finalPrizes : isIntro || isPeek ? board.initialPrizes : null

    return {
      isDemo: board.isDemo,
      counterText: isPick
        ? `${board.answeredCount} / ${board.eligibleCount} scelte`
        : isShuffle
          ? `${board.swaps.length} scambi in corso!`
          : reveal
            ? `${reveal.winnerPlayerIds.length} Jackpot`
            : `${board.cupCount} bicchieri`,
      promptText: isIntro
        ? 'Guarda dove finiscono i punti sotto i bicchieri, poi seguili durante gli scambi!'
        : board.questionPrompt,
      stageHtml: `
        <div class="tv-cups-table">
          <div class="tv-cups-arena ${isShuffle ? 'shuffling' : ''}">
            ${Array.from({ length: board.cupCount }, (_, slot) => {
              const leftPct = (slot + 0.5) * slotSpacingPct
              const prizeKind = prizesUnderSlots ? prizesUnderSlots[slot]! : null
              const prize = prizeKind ? CUPS_PRIZE_META[prizeKind] : null
              const pickers = reveal ? (reveal.picksBySlot[slot] ?? []) : []
              const shownNames = pickers
                .slice(0, 2)
                .map((id) => escapeHtml(playerMap.get(id)?.name ?? id))
                .join(', ')
              const moreCount = pickers.length > 2 ? ` +${pickers.length - 2}` : ''
              return `
                <div class="tv-cup-slot" style="left:${leftPct}%;">
                  ${
                    prize
                      ? `
                    <div class="tv-cup-prize ${prize.kind}">
                      <span class="emoji">${prize.kind === 'empty' ? '–' : `<img src="/assets/icons/party/${prize.kind === 'jackpot' ? 'trophy' : 'star'}.webp" alt="">`}</span>
                      <span class="lbl">${escapeHtml(prize.label)}</span>
                    </div>
                  `
                      : ''
                  }
                  <div class="tv-cup-slot-num ${isPick ? 'active' : ''}">${slot + 1}</div>
                  ${
                    reveal && pickers.length > 0
                      ? `<div class="tv-cup-pickers"><strong>${pickers.length}</strong><span>${shownNames}${moreCount}</span></div>`
                      : ''
                  }
                </div>
              `
            }).join('')}

            ${cupPoses
              .map((pose) => {
                const leftPct = (pose.slotX + 0.5) * slotSpacingPct
                return `
                  <div class="tv-cup-actor ${isLifted ? 'lifted' : ''} ${isPick ? 'pickable' : ''}" data-cup-id="${pose.cupId}" style="left:${leftPct}%;">
                    ${PARTY_CUP_SVG}
                  </div>
                `
              })
              .join('')}
          </div>
        </div>
      `,
    }
  }

  if (kind === 'cards') {
    const board = raw as unknown as IntermezzoBoardView
    if (board.variant === 'chests') {
      const chosenName = playerMap.get(board.chosenPlayerId)?.name ?? board.chosenPlayerId
      const reveal = board.reveal
      return {
        isDemo: false,
        counterText: reveal ? chosenName : `Sceglie ${chosenName}`,
        promptText: reveal ? 'Ecco cosa c’era nelle casse!' : GAME_TUTORIAL_SLOTS.chests.recall,
        stageHtml: `
          <div class="tv-bands-grid cases">
            ${[0, 1, 2]
              .map((slot) => {
                const isChosen = (reveal?.selectedSlot ?? board.selectedSlot) === slot
                const prize = reveal?.prizes[slot] ?? null
                return `
                  <div class="tv-band-col chest-card ${isChosen ? 'winner' : ''}" data-slot="${slot + 1}">
                    <span class="chest-seal" aria-hidden="true">${slot + 1}</span>
                    ${prize === null ? `<span class="treasure closed" aria-hidden="true"></span>` : `<span class="treasure lid ${prize > 0 ? 'coins' : ''}" aria-hidden="true"></span>`}
                    <strong class="chest-label">${isChosen ? '✓ Scelta' : 'Cassa ' + (slot + 1)}</strong>
                    <div class="chest-prize ${prize === null ? 'pending' : prize === 0 ? 'empty' : 'won'}">${prize === null ? '?' : prize === 0 ? 'Vuota' : `+${prize} pt`}</div>
                  </div>
                `
              })
              .join('')}
          </div>
        `,
      }
    }

    const symbol = (kind: (typeof BAND_SYMBOLS)[number]) =>
      `<img class="fruit" src="/assets/icons/party/${kind}.webp" alt="${escapeHtml(BAND_META[kind].label)}">`
    const spinnerName = playerMap.get(board.spinnerId)?.name ?? board.spinnerId
    const reveal = board.reveal
    const reels = reveal?.reels ?? board.reels
    return {
      isDemo: false,
      counterText: `${board.revealedCount} / ${board.totalParticipants} biglietti`,
      promptText: reveal
        ? `Vince la banda ${BAND_META[reveal.winningBand].plural}!`
        : board.stepName === 'scratch'
          ? GAME_TUTORIAL_SLOTS.bandSlot.recall
          : board.questionPrompt,
      stageHtml: `
        <div class="arcade">
          <div class="machine"><div class="lever"><i></i></div>
            <div class="tv-reels-row">
            ${[0, 1, 2]
              .map((i) => {
                const sym = reels?.[i]
                const spin = board.stepName === 'spin' && !reveal
                return `<div class="tv-reel ${spin ? 'rolling' : ''}" style="--speed:${0.32 + i * 0.06}s;--stop:${i * 0.09}s"><div>${spin ? [...BAND_SYMBOLS, BAND_SYMBOLS[0]!].map((k) => `<span>${symbol(k)}</span>`).join('') : sym ? symbol(sym) : '<span class="mystery">?</span>'}</div></div>`
              })
              .join('')}
            </div>
          </div>
          <div class="tv-bands-grid">
            ${BAND_SYMBOLS.map((sym) => {
              const meta = BAND_META[sym]
              const members = board.revealedByBand[sym] ?? []
              const isWin = reveal?.winningBand === sym
              return `
                <div class="tv-band-col ${isWin ? 'winner' : ''}">
                  <div class="band-name">${symbol(sym)}${escapeHtml(meta.plural)}</div>
                  ${isWin ? `<span class="pill tv-pill">+${reveal!.pointsPerWinner} pt ciascuno!</span>` : ''}
                  <div class="team">${
                    members
                      .map((id) => playerMap.get(id))
                      .map((p) => (p ? renderAvatarVisual(p, '2.8cqw', '2cqw') : ''))
                      .join('') || '—'
                  }</div>
                </div>
              `
            }).join('')}
          </div>
          <div class="spinner">${reveal ? 'Ha tirato la leva' : 'Alla leva'} <strong>${escapeHtml(spinnerName)}</strong></div>
        </div>
      `,
    }
  }

  return { stageHtml: '', promptText: 'Guarda la TV!', counterText: '', isDemo: false }
}
