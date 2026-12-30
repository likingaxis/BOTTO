import { higherLabels } from '../../shared/controller.js'
import { paintCups } from './cups3d.js'
import type { AwardItem, PlayerPublicInfo, Snapshot } from '../../shared/contracts.js'
import type { HigherBoardView } from '../../games/higher/public.js'
import type { TakesBoardView } from '../../games/takes/public.js'
import type { HerdBoardView } from '../../games/herd/public.js'
import type { SongBoardView } from '../../games/song/public.js'
import {
  HUES_COL_LABELS,
  HUES_ROW_LABELS,
  type HuesBoardView,
} from '../../games/hues/public.js'
import { cupsShuffleElapsed, computeCupsPosesAtElapsed, CUPS_PRIZE_META, type CupsBoardView } from '../../games/cups/public.js'
import { BAND_META, BAND_SYMBOLS, type IntermezzoBoardView } from '../../games/intermezzo/public.js'
import type { YearBoardView } from '../../games/year/public.js'
import type { RollBoardView } from '../../games/roll/public.js'
import type { SketchBoardView, SketchStroke } from '../../games/sketch/public.js'
import type { AgeBoardView } from '../../games/age/public.js'
import type { FramesBoardView } from '../../games/frames/public.js'
import { face, getAvatar } from '../shared/avatars.js'
import {
  describeHigherMetric,
  formatHigherValueHtml,
} from '../shared/higher-format.js'
import { escapeHtml, type ServerClockSync } from '../shared/socket.js'
import { GAME_ICONS, GAME_TITLES } from './copy.js'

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
  const still = uiLayer.closest('.tv-frame')?.getAttribute('data-motion') === 'still' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cue = host.querySelector<HTMLElement>('.swap-cue')
  const slots = host.querySelectorAll<HTMLElement>('.shell-dock')
  let last = -2
  const tickFrame = (): void => {
    const arena = uiLayer.querySelector<HTMLElement>('.tv-cups-arena')
    if (!arena) return
    const started = board.shuffleStartedAtMs ?? clock.now()
    const elapsedMs = snap.paused
      ? cupsShuffleElapsed(board.swaps.length,board.swapDurationMs,snap.remainingMs ?? 0)
      : Math.max(0, clock.now() - started)

    const moving = elapsedMs - 360
    const index = Math.floor(moving / board.swapDurationMs)
    if (index !== last) {
      last = index
      const pair = board.swaps[index]
      if (cue) cue.textContent = !pair ? (index < 0 ? 'Pronti?' : 'Stop!') :
        still ? `${pair[0]+1}  ↔  ${pair[1]+1}` : `Scambio ${index+1} / ${board.swaps.length}`
      slots.forEach((s,i)=>s.classList.toggle('paired',still && !!pair?.includes(i)))
    } else if (still) {
      if (!snap.paused) cupsRafId = window.requestAnimationFrame(tickFrame)
      return
    }
    const poses = computeCupsPosesAtElapsed(board.cupCount, board.swaps, board.swapDurationMs, Math.max(0,still ? index*board.swapDurationMs : moving))

    paintCups(arena, board, poses, false)
    for (const pose of poses) {
      const el = arena.querySelector<HTMLElement>(`[data-cup-id="${pose.cupId}"]`)
      if (!el) continue
      const leftPct = (pose.slotX + 0.5) * slotSpacingPct
      const yCqw = pose.arcY * 5.1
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
    board.reveal?.groups.map((g) => {
      const members = g.playerIds
        .map((id) => players.get(id))
        .filter((p): p is PlayerPublicInfo => Boolean(p))
      const sortedMembers = [...members].sort(
        (a, b) => Number(Boolean(b.selfieUrl)) - Number(Boolean(a.selfieUrl)),
      )
      return {
        label: g.label,
        n: g.playerIds.length,
        win: g.fraction >= 0.99,
        pink: g.isPinkCow,
        members: sortedMembers,
        people: sortedMembers.map((p) => p.name).join(' · '),
      }
    }) ??
    board.lockedGroups?.map((g) => ({
      label: g.label,
      n: g.count,
      win: false,
      pink: false,
      members: [] as PlayerPublicInfo[],
      people: '',
    }))
  if (!groups) return ''
  const sorted = [...groups].sort(
    (a, b) => Number(b.win) - Number(a.win) || b.n - a.n,
  )
  if (!sorted.length) return '<div class="word-empty">Nessuna risposta</div>'
  const cols = sorted.length <= 2 ? sorted.length : sorted.length <= 6 ? 3 : sorted.length <= 12 ? 4 : 5
  return `<div class="word-groups ${sorted.length > 6 ? 'compact' : ''}" style="--cols:${cols}">
    ${sorted.map((g,i) => {
      const pair = board.variant === 'gemello' && g.win
      const faces = g.members.slice(0,sorted.length > 6 ? 2 : 4)
      return `<article class="${g.win ? 'gold' : g.pink ? 'pink' : ''} ${pair ? 'twins' : ''}" style="--delay:${i*45}ms">
        <b data-size="${g.label.length > 21 ? 'xl' : g.label.length > 12 ? 'long' : 'short'}">${escapeHtml(g.label)}</b>
        <div class="word-faces" aria-label="${g.n} risposte">${faces.map(p=>renderAvatarVisual(p,sorted.length > 6 ? '2.5cqw' : '3.8cqw','1.65cqw')).join('')}
        ${!faces.length || g.n > faces.length ? `<em>${faces.length ? '+' : '×'}${g.n-faces.length}</em>` : ''}</div>
        <small>${g.win ? '★ ' : ''}${g.pink ? 'Mucca Rosa · ' : ''}${escapeHtml(g.people) || (g.n === 1 ? 'Una risposta' : g.n + ' risposte')}</small>
      </article>`
    }).join('')}
  </div>`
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

export function renderGameStage(snap: TvSnapshot): GameStageOutput {
  const playerMap = new Map(snap.players.map((p) => [p.playerId, p]))
  const facesFor = (ids: string[], limit = 5) => ids.slice(0,limit).map(id => {
    const p = playerMap.get(id)
    return p ? renderAvatarVisual(p,'3.6cqw','2cqw') : ''
  }).join('') + (ids.length > limit ? `<b>+${ids.length-limit}</b>` : '')
  const gameId = snap.game ?? 'price'

  if (snap.phase === 'draw') {
    const title = GAME_TITLES[gameId] ?? 'BOTTO!'
    const icon = GAME_ICONS[gameId] ?? '/assets/icons/prezzo.svg'
    return {
      stageHtml: `
        <div class="draw-presenter" aria-hidden="true"><div></div></div>
        <div class="wheel-case"><div class="spark-ring" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--turn:${i * 36}deg;--reach:${i % 2 ? 17 : 19}cqw"></i>`).join('')}</div>
        <div class="roulette"><div>${[...Object.keys(GAME_ICONS).filter((k) => k !== 'cards' && k !== 'cups' && k !== gameId), gameId].map((k) => `<img src="${escapeHtml(GAME_ICONS[k] ?? icon)}" alt="">`).join('')}</div></div></div>
        <h2 class="picked">${gameId === 'cups' ? 'Extra · ' : ''}${escapeHtml(title)}</h2>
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
      stageHtml: `<div class="last-call"><img src="/assets/icons/party/trophy.webp" alt="">
        <div><small>Il prezzo giusto</small><h2>${total === 1 ? 'L’ultima stima' : 'Le ultime '+total+' stime'}</h2>
        <strong>Fino a 100 punti in tutto</strong></div></div>`,
      promptText: 'Pronti a indovinare il prezzo?',
      counterText: '', isDemo:false,
    }
  }

  if (snap.phase === 'awards' || kind === 'awards') {
    const awards = (raw?.awards as AwardItem[] | undefined) ?? []
    const durations = raw?.durations as number[] | undefined
    return {
      stageHtml: `<div class="curtain-call">
        ${awards.map((a,i)=>{
          const meta=awardMeta(a.id)
          const ids=a.playerIds
          const size=ids.length>12?4.7:ids.length>6?6:ids.length>4?8:ids.length>2?10:13
          return `<article class="honour" data-title="${a.id==='award.winner'}" data-ms="${durations?.[i] ?? 4500}" hidden>
            <header>${meta.emblemHtml}<h2>${escapeHtml(a.title.replace(/^[^\p{L}\p{N}]+/u,''))}</h2></header>
            <div class="honourees" style="--diam:${size}cqw;--cols:${ids.length<=6?ids.length:Math.ceil(ids.length/(ids.length>12?3:2))}">
              ${ids.map(id=>{
                const p=playerMap.get(id)
                return p ? `<div>${renderAvatarVisual(p,size+'cqw',size*.61+'cqw')}<b>${escapeHtml(p.name)}</b></div>` : ''
              }).join('')}
            </div>
            <strong>${escapeHtml(a.subtitle)}</strong>
          </article>`
        }).join('')}
      </div>`,
      promptText: 'Le pagelle della serata',
      counterText: '',
      isDemo: false,
    }
  }

  if (kind === 'higher') {
    const board = raw as unknown as HigherBoardView
    const reveal = board.reveal
    const metric = describeHigherMetric(board.metricLabel, board.periodLabel)
    const valueAHtml = formatHigherValueHtml(board.valueA, board.metricLabel)
    const valueBHtml = reveal ? formatHigherValueHtml(reveal.valueB, board.metricLabel) : '<span class="higher-val-num">?</span>'
    let socialHtml = ''
    const [up, down] = higherLabels(board.metricLabel)
    const picks = reveal?.picks ?? board.lockedPicks
    let promptText = metric.tvQuestion.replace(' (anno più alto)', '')
    let counterText = `${board.answeredCount} / ${board.eligibleCount}`

    if (picks) {
      const sortSelfieFirst = (list: PlayerPublicInfo[]): PlayerPublicInfo[] =>
        [...list].sort((a, b) => Number(Boolean(b.selfieUrl)) - Number(Boolean(a.selfieUrl)))

      const higherPlayers: PlayerPublicInfo[] = []
      const lowerPlayers: PlayerPublicInfo[] = []
      for (const [pid, pick] of Object.entries(picks)) {
        const p = playerMap.get(pid)
        if (!p) continue
        if (pick === 'higher') higherPlayers.push(p)
        else lowerPlayers.push(p)
      }

      const answeredCount = Object.keys(picks).length
      const abstainedCount = Math.max(0, board.eligibleCount - answeredCount)
      const abstainedPlayers =
        abstainedCount > 0
          ? snap.players
              .filter((p) => board.abstainedIds?.includes(p.playerId) ?? (!(p.playerId in picks) && !p.spectator))
              .slice(0, abstainedCount)
          : []

      const winners = (reveal?.winnerPlayerIds ?? [])
        .map((id) => playerMap.get(id))
        .filter((p): p is PlayerPublicInfo => Boolean(p))
      const loneWinner = winners.length === 1 && board.eligibleCount >= 2 ? winners[0]! : null
      const maxVisiblePerLane = abstainedCount ? 4 : 6

      const renderLane = (
        side: 'higher' | 'lower',
        label: string,
        symbol: string,
        list: PlayerPublicInfo[],
      ): string => {
        const isCorrect = reveal?.correctPick === side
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
                <span class="higher-lone-kicker">Unica risposta esatta</span>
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
              ${overflow > 0 ? `<span class="higher-overflow-pill tabular">+${overflow} ${overflow === 1 ? 'altro' : 'altri'}</span>` : ''}
            </div>
          `
        }

        return `
          <div class="higher-lane lane-${side} ${!reveal ? 'neutral' : isCorrect ? 'is-correct' : 'is-wrong'} ${isLoneLane ? 'is-lone-winner' : ''}">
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
          ${renderLane('higher', up, '▲', higherPlayers)}
          ${renderLane('lower', down, '▼', lowerPlayers)}
          ${abstainedHtml}
        </div>
      `

      if (!reveal) {
        promptText = 'Scelte bloccate!'
      } else {
      const verdict = (reveal.correctPick === 'higher' ? up : down) + '!'
      if (!answeredCount) promptText = 'Tempo scaduto! Nessuna risposta.'
      else if (loneWinner) promptText = `Solo ${loneWinner.name} ci ha preso!`
      else if (!winners.length) promptText = 'Nessuno ci ha preso!'
      else if (winners.length === board.eligibleCount) promptText = 'Tutti a segno!'
      else promptText = verdict
      counterText = `${winners.length} / ${board.eligibleCount} a segno`
      }
    }

    return {
      isDemo: board.isDemo,
      counterText,
      promptText,
      stageHtml: `
        <div class="higher-stage ${picks ? 'is-reveal' : 'is-open'}">
          <div class="higher-question-head">
            ${picks ? `<h2 class="higher-question-title" data-long="${metric.tvQuestion.length > 34}">${escapeHtml(metric.tvQuestion.replace(" (anno più alto)", ""))}</h2>` : ''}
            ${metric.periodBadge ? `<span class="higher-period-pill">${escapeHtml(metric.periodBadge)}</span>` : ''}
          </div>
          <div class="tv-higher-row" data-pick="${reveal?.correctPick ?? 'pending'}">
            <div class="tv-higher-card">${subjectImage(board.imageUrlA)}

              <div class="tv-higher-term">${escapeHtml(board.termA)}</div>
              <div class="tv-higher-val tabular">${valueAHtml}</div>
            </div>
            <div class="tv-higher-card card-b">${subjectImage(board.imageUrlB)}
              <div class="tv-higher-term">${escapeHtml(board.termB)}</div>
              <div class="tv-higher-val tabular result">${reveal ? `<span class="bay-direction">${reveal.correctPick === 'higher' ? '▲' : '▼'}</span>` : ''}${valueBHtml}</div>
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
    let oracleHtml = ''
    if (reveal && !reveal.cancelledInsufficientVotes && reveal.estimates.length > 0) {
      // Anonimato assoluto: qui mostriamo SOLO chi ha indovinato meglio la %, MAI il voto Sì/No.
      const bestDiff = Math.min(...reveal.estimates.map(e => Math.abs(e.diffPercent)))
      const bestEntries = reveal.estimates.filter(e => Math.abs(e.diffPercent) === bestDiff)
      const shownBest = bestEntries.slice(0, 3)
      const extraBest = bestEntries.length - shownBest.length
      oracleHtml = `
        <div class="best-forecast">
          <span class="best-forecast-kicker">${bestEntries.length === 1 ? 'Previsione migliore' : 'Previsioni migliori'}</span>
          <div class="best-forecast-list">
            ${shownBest
              .map((entry) => {
                const p = playerMap.get(entry.playerId)
                return `<div class="best-forecast-chip">
                  ${p ? renderAvatarVisual(p, '4cqw', '2cqw') : ''}
                  <div class="best-forecast-meta">
                    <strong>${escapeHtml(p?.name ?? 'Ospite')}</strong>
                    <span class="tabular">Stima ${Math.round(entry.percent)}%</span>
                  </div>
                </div>`
              })
              .join('')}
            ${extraBest > 0 ? `<span class="best-forecast-more tabular">+${extraBest} ${extraBest === 1 ? 'altro' : 'altri'}</span>` : ''}
          </div>
        </div>
      `
    }

    const cancelled = reveal?.cancelledInsufficientVotes
    const yes = Math.round(reveal?.exactYesPercent ?? 0)
    const voting = board.stepName === 'vote'
    const label = reveal ? 'Il voto della sala' : voting ? '1 · Voto anonimo' : '2 · Previsione'
    return {
      isDemo: board.isDemo,
      counterText: reveal ? (cancelled ? '' : reveal.validVotes + ' voti') : board.answeredCount + ' / ' + board.eligibleCount,
      promptText: cancelled ? 'Servono almeno 4 voti anonimi' : reveal ? 'Ve lo aspettavate?' :
        voting ? 'Sei d’accordo?' : 'Che percentuale ha detto sì?',
      stageHtml: `<div class="consensus ${reveal ? 'counted' : ''}">
        <div class="opinion pearl"><span>${label}</span>
          <h2 data-long="${board.statement.length > 85}">«${renderHighlighted(board.statement,board.highlight)}»</h2>
          ${cancelled ? '<strong>Mano annullata</strong>' : reveal ?
            `<div class="reading"><strong>${yes}% di sì</strong><span>${reveal.yesCount} sì · ${reveal.noCount} no</span></div>
             <div class="thermometer" style="--level:${yes}%"><i></i></div>` :
            voting ? '<p>La tua scelta resta segreta</p>' :
            '<div class="sealed"><b>0%</b><i>?</i><b>100%</b></div>'}
        </div>
        ${oracleHtml}
      </div>`,
    }
  }

  if (kind === 'herd') {
    const board = raw as unknown as HerdBoardView
    const reveal = board.reveal
    const twin = board.variant === 'gemello'
    const wins = reveal?.groups.filter(g => g.fraction >= .99).length ?? 0
    return {
      isDemo: board.isDemo,
      counterText: board.answeredCount + ' / ' + board.eligibleCount,
      promptText: snap.phase === 'locked' ? 'Quali risposte si somigliano?' : reveal ?
        (wins ? (twin ? (wins === 1 ? 'Una coppia perfetta!' : wins + ' coppie perfette!') :
          (wins === 1 ? 'Ecco la risposta più comune!' : 'Pari merito!')) :
          twin ? 'Nessuna coppia esatta' : 'Nessuna risposta in comune') :
        twin ? 'Scrivi la stessa cosa di una sola persona' : 'Quale risposta sarà la più comune?',
      stageHtml: `<div class="pasture-stage ${board.lockedGroups || reveal ? 'grouped' : ''}">
        <section class="pearl"><span>${twin ? 'Gemello · In due' : 'Gregge · La più comune'}</span>
          <h2 data-long="${board.promptText.length > 65}">${renderHighlighted(board.promptText,board.highlight)}</h2>
        </section>
        ${herdGroups(board,playerMap)}
      </div>`,
    }
  }

  if (kind === 'song') {
    const b = raw as unknown as SongBoardView
    const r = b.reveal
    const winner = b.winnerId ? playerMap.get(b.winnerId) : null
    const line = {
      prepare: 'Tra poco si ascolta…', listen: 'Che canzone è?',
      invite: 'Canti per passare dall’80% al 100%?', perform: 'Tocca a te, canta!', vote: 'Merita il bonus?'
    }[b.stepName]
    return {
      isDemo: b.isDemo,
      counterText: !r && b.stepName === 'vote' ? b.votesReceived + ' / ' + b.votersEligible : '',
      promptText: !r ? line : r.cancelledAudioFailed ? 'Audio non disponibile' :
        !winner ? 'Nessuno ha trovato il titolo' : r.bonusAwarded ? 'Bonus canto! Punteggio pieno' :
        r.performed ? 'La sala ha votato' : 'Titolo indovinato!',
      stageHtml: `<div class="record-stage" data-beat="${r ? 'end' : b.stepName}">
        <div class="record-deck">
          <div class="record-disc"></div>
          <div class="record-label">${winner ? renderAvatarVisual(winner,'12cqw','7cqw') : '<b>?</b>'}</div>
          <b class="gold-note">${SONG_NOTE_GOLD_SVG}</b><b class="rose-note">${SONG_NOTE_PINK_SVG}</b>
        </div>
        <div class="c4-sheet">
          <small>${r?.cancelledAudioFailed ? 'Turno annullato' : winner ? 'Primo titolo corretto' : r ? 'Soluzione' : 'Gara di velocità'}</small>
          <h2>${r?.cancelledAudioFailed ? 'Clip non disponibile' : winner ? escapeHtml(winner.name) : r ? '' : 'Ascolta e scrivi il titolo'}</h2>
          ${r?.cancelledAudioFailed ? '' : r ? `<strong>${escapeHtml(r.title)}</strong><p>${escapeHtml(r.artist)}</p>
            ${r.performed ? `<small>${r.yesVotes} sì · ${r.noVotes} no</small>` : ''}` :
            winner ? `<p>${b.stepName === 'vote' ? 'Vota sul telefono' : b.stepName === 'perform' ? 'Il palco è tuo!' : 'Puoi anche passare'}</p>` :
            '<div class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'}
        </div>
      </div>`,
    }
  }

  if (kind === 'hues') {
    const board = raw as unknown as HuesBoardView
    const reveal = board.reveal
    const giverPlayer = playerMap.get(board.clueGiverId) ?? null
    const giverName = giverPlayer?.name ?? board.clueGiverId
    const result = reveal && !reveal.cancelledNoClue ? reveal : null
    const guesses = result?.guesses ?? []
    const exact = guesses.filter(g => g.distance === 0)
    const clue = board.stepName === 'clue'
    return {
      isDemo: false,
      counterText: reveal ? (result ? exact.length + ' al centro' : '') : clue ? '' : board.answeredCount + ' / ' + board.guessersEligible,
      promptText: reveal ? result ? 'Il colore era ' + result.targetCoord + '!' : 'Nessun indizio in tempo' :
        clue ? 'Ascolta l’indizio' : 'Quale colore ti viene in mente?',
      stageHtml: `<div class="palette-stage">
        <div class="pearl color-guide">
          ${result ? `<div class="color-sample" style="background:${escapeHtml(result.targetSwatch)}"></div>
            <strong>${escapeHtml(result.targetCoord)}</strong><small>Colore segreto</small>` :
            `${giverPlayer ? renderAvatarVisual(giverPlayer,'7cqw','4cqw') : ''}
              <strong>${escapeHtml(giverName)}</strong><small>${clue ? 'Dà l’indizio' : 'Ha dato l’indizio'}</small>`}
        </div>
        <div class="paint-board pearl"><span></span>
          ${HUES_COL_LABELS.map(c=>`<span>${c}</span>`).join('')}
          ${board.swatches.map((row,r)=>`<span>${HUES_ROW_LABELS[r]}</span>
            ${row.map((hex,c)=>{
              const target = result && result.targetRow === r && result.targetCol === c
              const here = guesses.filter(g => g.row === r && g.col === c)
              const player = here.length ? playerMap.get(here[0]!.playerId) : null
              return `<div class="paint ${target ? 'bullseye' : ''}" style="background:${escapeHtml(hex)}">
                ${player ? `<div class="token">${renderAvatarVisual(player,'2.65cqw','1.5cqw')}${here.length>1 ? `<b>+${here.length-1}</b>` : ''}</div>` : ''}
              </div>`
            }).join('')}`).join('')}
        </div>
        <aside class="pearl color-key">
          ${result ? [0,1,2].map(d=>{
            const hits = guesses.filter(g=>g.distance===d)
            return `<div><strong>${d===0?'Centro · 100%':d===1?'Un passo · 60%':'Due passi · 25%'}</strong>
              <div>${hits.slice(0,5).map(g=>{
                const p=playerMap.get(g.playerId)
                return p ? renderAvatarVisual(p,'3cqw','1.7cqw') : ''
              }).join('')}${hits.length>5? '+'+(hits.length-5) : !hits.length ? '–' : ''}</div></div>`
          }).join('') : `<img src="/assets/icons/hues.svg" alt=""><strong>${clue ? 'Una o due parole' : 'Tocca una casella'}</strong>
             <small>${clue ? 'Senza dire il colore' : 'Sul tuo telefono'}</small>`}
        </aside>
      </div>`,
    }
  }

  if (kind === 'cups') {
    const board = raw as unknown as CupsBoardView
    const reveal = board.reveal
    const peek = snap.phase === 'open' && board.stepName === 'peek'
    const shuffle = snap.phase === 'open' && board.stepName === 'shuffle'
    const locked = snap.phase === 'locked'
    const prizes = reveal?.finalPrizes ?? (peek ? board.initialPrizes : [])
    const picks = reveal?.picksBySlot ?? board.lockedPicks
    const winners = reveal?.winnerPlayerIds.length ?? 0
    const positions = Array.from({length:board.cupCount},(_,i)=>i)
    return {
      isDemo:board.isDemo,
      counterText: peek || shuffle ? '' : `${board.answeredCount} / ${board.eligibleCount}`,
      promptText: peek ? 'Segui la coppa!' : shuffle ? 'Occhio agli scambi!' : locked ? 'Ecco le vostre scelte!' :
        reveal ? !winners ? 'La coppa è sfuggita a tutti!' : winners===1 ? 'Un solo occhio di falco!' : `In ${winners} avete trovato la coppa!` :
        'Sotto quale bicchiere è la coppa?',
      stageHtml: `<div class="shell-game" data-play="${reveal?'result':locked?'locked':board.stepName}">
        <div class="tv-cups-arena">
          ${shuffle ? '<div class="swap-cue"></div>' : ''}
          ${positions.map(i=>{
            const prize = prizes[i]
            const ids = picks?.[i] ?? []
            return `<div class="shell-dock ${prize ?? ''}" style="left:${(i+.5)*100/board.cupCount}%">
              ${prize ? `<div class="shell-prize">
                ${prize==='empty'?'':`<img src="/assets/icons/party/${prize==='jackpot'?'trophy':'star'}.webp" alt="">`}
                ${escapeHtml(CUPS_PRIZE_META[prize].label)}
              </div>` : ''}
              <b class="station">${i+1}</b>
              ${ids.length ? `<div class="supporters">${facesFor(ids,4)}</div>` : ''}
            </div>
            <div class="tv-cup-actor ${peek || reveal?'raised':''}" data-cup-id="${i}" style="left:${(i+.5)*100/board.cupCount}%">${PARTY_CUP_SVG}</div>`
          }).join('')}
        </div>
      </div>`,
    }
  }

  if (kind === 'cards') {
    const b = raw as unknown as IntermezzoBoardView
    const host = playerMap.get(b.variant==='chests' ? b.chosenPlayerId : b.spinnerId)
    const spotlight = (label:string)=>`<div class="bonus-lead">
      ${host ? renderAvatarVisual(host,'4.85cqw','3.1cqw') : ''}
      <span>${label}</span><b>${escapeHtml(host?.name ?? 'Ospite')}</b></div>`
    if(b.variant==='chests'){
      const r=b.reveal
      const picked=r?.selectedSlot ?? b.selectedSlot
      return {
        isDemo:false,
        counterText:'',
        promptText: !r ? 'Quale cassa consigliate?' : picked===null ? 'Tempo scaduto, nessun bonus' :
          r.awardedPoints ? `Cassa ${picked+1} · +${r.awardedPoints} punti!` : `La cassa ${picked+1} era vuota!`,
        stageHtml:`<div class="bonus-set treasure-hunt">
          ${spotlight(!r?'Sceglie':picked===null?'Tempo scaduto per':'Ha scelto')}
          <div class="vault">
            ${[0,1,2].map(i=>{
              const amount=r?.prizes[i]
              const selected=i===picked
              return `<article class="coffer ${selected?'chosen':''}" data-case="${i+1}">
                <div class="coffer-art ${!r?'shut':amount?'rich':'bare'}"></div>
                <div class="coffer-line"><b>${i+1}</b><strong>${!r?'?':amount?'+'+amount+' pt':'Vuota'}</strong></div>
                ${selected?'<span>✓ Scelta</span>':''}
              </article>`
            }).join('')}
          </div>
          ${!r?'<div class="bonus-hint">Una vuota · Una da 25 · Una da 50 punti</div>':''}
        </div>`,
      }
    }

    const r=b.reveal
    const scratch=b.stepName==='scratch' && !r
    const spin=b.stepName==='spin' && !r
    const fruit=(key:typeof BAND_SYMBOLS[number])=>`<img src="/assets/icons/party/${key}.webp" alt="${BAND_META[key].label}">`
    return {
      isDemo:false,
      counterText:scratch?`${b.revealedCount} / ${b.totalParticipants}`:'',
      promptText:r?`${r.isTriple?'Tris':'Coppia'} · ${BAND_META[r.winningBand].plural} +${r.pointsPerWinner} a testa!` :
        scratch?'Gratta il biglietto sul telefono!' : spin?'Tifa per la tua banda!' : 'Due uguali +5 punti · Tris +10',
      stageHtml:`<div class="bonus-set fairground" data-turn="${r?'result':b.stepName}">
        ${scratch?'<div class="bonus-hint">Due uguali +5 punti · Tris +10</div>':
          spotlight(r?'Alla leva':spin?'Giro di':'Alla leva')}
        <div class="fruit-box">
          ${[0,1,2].map(i=>{
            const key=r?.reels[i]
            return `<div class="drum ${key && key===r?.winningBand?'hit':''}" style="--n:${i}">
              ${key ? fruit(key) : !spin?'<b>?</b>':
                `<div class="strip">${Array.from({length:4},(_,j)=>fruit(BAND_SYMBOLS[(j+i)%3]!)).join('')}</div>`}
            </div>`
          }).join('')}
          <div class="pull-stick"><i></i></div>
        </div>
        <div class="fan-clubs">
          ${BAND_SYMBOLS.map(k=>{
            const ids=b.revealedByBand[k] ?? []
            return `<article data-fruit="${k}" class="${r?.winningBand===k?'victors':''}">
              <header>${fruit(k)}${BAND_META[k].plural}${r?.winningBand===k?`<b>+${r.pointsPerWinner}</b>`:''}</header>
              <div>${facesFor(ids,6) || '<i>···</i>'}</div>
            </article>`
          }).join('')}
        </div>
      </div>`,
    }
  }

  if (kind === 'year') {
    const b = raw as unknown as YearBoardView
    const r = b.reveal
    const years = b.previewYears ?? r?.entries.map(e=>e.estimatedYear) ?? []
    const values = [...new Set(years)].sort((a,b)=>a-b)
    const best = r?.entries.filter(e=>r.closestPlayerIds.includes(e.playerId)) ?? []
    const closest = [...new Set(best.map(e=>e.estimatedYear))].sort((a,b)=>a-b)
    const gap = best[0]?.absDiffYears
    const timeline = snap.phase === 'locked' || !!r
    const pins = r ? [...new Set([...closest,r.targetYear])].sort((a,b)=>a-b) : values
    return {
      isDemo:b.isDemo,
      counterText: r ? (best.length > 1 ? best.length + ' a pari merito' : '') : b.answeredCount + ' / ' + b.eligibleCount,
      promptText: !timeline ? 'In che anno è successo?' : !r ? 'Le vostre stime' :
        gap == null ? 'Nessuna stima' : gap === 0 ? 'Anno esatto!' : 'A ' + gap + (gap === 1 ? ' anno' : ' anni') + ' di distanza',
      stageHtml: `<div class="calendar-stage ${timeline ? 'unfold' : ''}">
        <div class="c4-sheet history">
          ${!timeline && b.assetUrl ? `<img src="${escapeHtml(b.assetUrl)}" alt="">` : ''}
          <div><small>${escapeHtml(b.category)}</small><h2>${escapeHtml(b.event)}</h2></div>
        </div>
        ${!timeline ? '<div class="date-leaves"><b>?</b><b>?</b><b>?</b><b>?</b></div>' :
          `<div class="chronology ${pins.length > 6 ? 'dense' : ''}">
            ${pins.map(y=>{
              const hits = best.filter(e=>e.estimatedYear===y)
              const count = years.filter(v=>v===y).length
              const exact = y === r?.targetYear
              return `<div class="date-pin ${exact?'actual':''}">
                <strong>${y}</strong>
                ${r ? `<small>${exact ? 'Anno esatto' : y < r.targetYear ? 'Prima' : 'Dopo'}</small>` :
                  count > 1 ? `<small>×${count}</small>` : ''}
                ${hits.length ? `<div class="c4-faces">${facesFor(hits.map(e=>e.playerId),4)}</div>
                  <span>${hits.length === 1 ? escapeHtml(playerMap.get(hits[0]!.playerId)?.name ?? 'Ospite') : hits.length + ' giocatori'}</span>` : ''}
              </div>`
            }).join('')}
          </div>`}
      </div>`,
    }
  }

  if (kind === 'roll') {
    const board = raw as unknown as RollBoardView
    const reveal = board.reveal
    if (reveal) {
      if (reveal.cancelledInsufficientPhotos) {
        return {
          isDemo: board.isDemo,
          counterText: 'Turno annullato',
          promptText: 'Meno di 2 foto ricevute: nessuna penalità!',
          stageHtml: `
            <div class="t08-sheet">
              <span class="pill tv-pill pill-paused">Sfida Rullino annullata</span>
              <h2 class="t08-hero-title">Servono almeno 2 foto per votare!</h2>
              <p class="tv-subtitle">Nessuna penalità: si passa al prossimo turno.</p>
            </div>
          `,
        }
      }
    }
    const winners = reveal?.winnerPlayerIds ?? []
    const champion = winners.length === 1 ? playerMap.get(winners[0]!) : null
    if (reveal || board.stepName === 'vote') {
      const byNumber = new Map(reveal?.entries.map(e => [e.photoNumber, e]))
      const pages = board.pages.length ? board.pages : [board.gallery]
      return {
        isDemo: board.isDemo,
        counterText: reveal ? (winners.length ? reveal.maxVotes + (reveal.maxVotes === 1 ? ' voto' : ' voti') : '0 voti')
          : board.votedCount + ' / ' + board.eligibleCount,
        promptText: !reveal ? 'Quale foto centra il tema?' : !winners.length ? 'Nessun voto. Ecco gli autori!'
          : winners.length > 1 ? 'Pari merito per ' + winners.length + ' foto!' : 'Vince la foto di ' + (champion?.name ?? 'un ospite') + '!',
        stageHtml: `<div class="album">
          <div class="album-theme">${escapeHtml(board.prompt)}</div>
          ${pages.map((page, i) => `<div class="album-page" ${i ? 'hidden' : ''}>
            ${page.map(photo => {
              const entry = byNumber.get(photo.photoNumber)
              const author = entry && playerMap.get(entry.authorPlayerId)
              const win = entry && winners.includes(entry.authorPlayerId)
              return `<figure class="print ${win ? 'prized' : ''}">
                <img src="${escapeHtml(photo.url)}" alt="Foto ${photo.photoNumber}">
                <b>${photo.photoNumber}</b>
                ${entry ? `<figcaption>${author ? renderAvatarVisual(author,'2.6cqw','1.6cqw') : ''}<span>${escapeHtml(author?.name ?? 'Ospite')}</span></figcaption>
                  <small>${win ? '★ ' : ''}${entry.votes} ${entry.votes === 1 ? 'voto' : 'voti'}</small>` : ''}
              </figure>`
            }).join('')}
            ${pages.length > 1 ? `<span class="album-index">${i + 1} / ${pages.length}</span>` : ''}
          </div>`).join('')}
        </div>`,
      }
    }

    return {
      isDemo: board.isDemo,
      counterText: board.submittedCount + ' foto',
      promptText: 'Scegli una foto o passa il turno',
      stageHtml: `<div class="album-cover">
        <img src="/assets/icons/roll.svg" alt="">
        <small>${escapeHtml(board.category)}</small>
        <h2>${escapeHtml(board.prompt)}</h2>
        <div class="film-strip" aria-label="${board.submittedCount} foto ricevute">
          ${Array.from({ length:board.eligibleCount }, (_,i) => `<i class="${i < board.submittedCount ? 'loaded' : ''}"></i>`).join('')}
        </div>
      </div>`,
    }
  }

  if (kind === 'sketch') {
    const board = raw as unknown as SketchBoardView
    const reveal = board.reveal
    const renderStrokesSvg = (strokes: readonly SketchStroke[]) => `
      <svg class="sketch-board-svg" viewBox="0 0 1000 600" role="img" aria-label="Lavagna condivisa">
        ${strokes
          .map((s) => {
            const pts = s.points
              .map((pt) => `${(pt.x * 1000).toFixed(1)},${(pt.y * 600).toFixed(1)}`)
              .join(' ')
            return `<polyline pathLength="1" data-turn="${s.turnIndex}" class="${reveal && reveal.infiltratorPlayerId === s.playerId ? 'suspect-line' : 'ink-line'}" points="${pts}" fill="none" stroke="${escapeHtml(s.color)}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />`
          })
          .join('')}
      </svg>
    `

    const drawer = board.currentDrawerId ? playerMap.get(board.currentDrawerId) : null
    const drawerColor = board.currentDrawerId ? (board.playerColors[board.currentDrawerId] ?? '#00a8cb') : '#00a8cb'
    const legendEntries = Object.entries(board.playerColors)
      .map(([pid, color]) => ({ p: playerMap.get(pid), color }))
      .filter((x): x is { p: PlayerPublicInfo; color: string } => Boolean(x.p))

    if (reveal) {
      const infiltrator = playerMap.get(reveal.infiltratorPlayerId)
      const outcomeTitle =
        reveal.outcome === 'infiltrator_caught'
          ? 'Infiltrato smascherato!'
          : reveal.outcome === 'infiltrator_escaped'
            ? 'L’infiltrato l’ha fatta franca!'
            : reveal.outcome === 'cancelled_infiltrator_left'
              ? 'Turno annullato: infiltrato uscito'
              : reveal.outcome === 'no_votes' ? 'Nessun voto' : 'Parità: nessun premio!'
      return {
        isDemo: board.isDemo,
        counterText: `${reveal.winnerPlayerIds.length} a segno`,
        promptText: 'La parola era «' + reveal.word + '»',
        stageHtml: `
          <div class="t08-sketch-layout is-reveal">
            <div class="sketch-board-frame">
              <div class="sketch-board-top">
                <span class="pill tv-pill">${escapeHtml(board.category)}</span>
                <span class="pill tv-pill sketch-word-pill">Parola: <strong>${escapeHtml(reveal.word)}</strong></span>
              </div>
              ${renderStrokesSvg(board.strokes)}
            </div>
            <div class="sketch-side-card">
              <h2 class="sketch-outcome-title">${escapeHtml(outcomeTitle)}</h2>
              ${
                infiltrator
                  ? `<div class="sketch-infiltrator-box">
                      <span class="sketch-inf-tag">L’infiltrato</span>
                      ${renderAvatarVisual(infiltrator, '4.8cqw', '2.5cqw')}
                      <strong>${escapeHtml(infiltrator.name)}</strong>
                    </div>`
                  : ''
              }
            </div>
          </div>
        `,
      }
    }

    const stepBadge =
      board.stepName === 'draw'
        ? `Turno ${Math.min(board.totalTurns, board.currentTurnIndex + 1)} / ${board.totalTurns}`
        : board.stepName === 'discuss'
          ? 'Discussione'
          : board.stepName === 'runoff'
            ? 'Ballottaggio!'
            : 'Vota l’infiltrato!'

    const candidates =
      board.stepName === 'runoff'
        ? board.runoffCandidates.map((id) => playerMap.get(id)).filter((p): p is PlayerPublicInfo => Boolean(p))
        : legendEntries.map((e) => e.p)

    return {
      isDemo: board.isDemo,
      counterText:
        board.stepName === 'vote' || board.stepName === 'runoff'
          ? `${board.votedCount} / ${board.eligibleCount} voti`
          : board.stepName === 'draw' ? stepBadge : board.strokes.length + ' tratti',
      promptText:
        board.stepName === 'draw' && drawer
          ? `Tocca a ${drawer.name} · un solo tratto!`
          : board.stepName === 'discuss'
            ? 'Chi non conosceva la parola?'
            : 'Chi è l’infiltrato?',
      stageHtml: `
        <div class="t08-sketch-layout">
          <div class="sketch-board-frame">
            <div class="sketch-board-top">
              <span class="pill tv-pill">Categoria: <strong>${escapeHtml(board.category)}</strong></span>
              ${
                board.stepName === 'draw' && drawer
                  ? `<span class="sketch-drawer-pill">
                      <i style="background:${escapeHtml(drawerColor)};"></i>
                      ${renderAvatarVisual(drawer, '2.2cqw', '1.2cqw')}
                      <strong>${escapeHtml(drawer.name)}</strong>
                    </span>`
                  : `<span class="pill tv-pill pill-demo">${escapeHtml(stepBadge)}</span>`
              }
            </div>
            ${renderStrokesSvg(board.strokes)}
          </div>
          <div class="sketch-side-card">
            <div class="sketch-side-title">${board.stepName === 'runoff' ? 'Al ballottaggio' : 'Artisti'}</div>
            <div class="sketch-legend">
              ${candidates
                .map((p) => {
                  const col = board.playerColors[p.playerId] ?? '#00a8cb'
                  const isTurn = board.stepName === 'draw' && board.currentDrawerId === p.playerId
                  return `<div class="sketch-artist ${isTurn ? 'is-active' : ''}">
                    <i style="background:${escapeHtml(col)};"></i>
                    ${renderAvatarVisual(p, '2.2cqw', '1.2cqw')}
                    <span>${escapeHtml(p.name)}</span>
                  </div>`
                })
                .join('')}
            </div>
          </div>
        </div>
      `,
    }
  }

  if (kind === 'age') {
    const b = raw as unknown as AgeBoardView
    const r = b.reveal
    const clue = b.stepName === 'clue'
    const hits = r?.entries.filter(e=>e.bandDistance===0) ?? []
    const date = r?.photoDate.split('-').reverse().join('/')
    return {
      isDemo:b.isDemo,
      counterText:r ? hits.length + ' / ' + b.eligibleCount : b.lockedCount + ' / ' + b.eligibleCount,
      promptText:r ? (hits.length ? 'Fascia giusta!' : 'Nessuno nella fascia giusta') : 'Quanti anni aveva nella foto?',
      stageHtml: `<div class="portrait-stage">
        <figure><img src="${escapeHtml(b.assetUrl)}" alt="Ritratto"><figcaption>${date ? 'Scatto del ' + escapeHtml(date) : 'Età nella foto'}</figcaption></figure>
        <div class="c4-sheet">${r ?
          `<small>${escapeHtml(r.personName)}</small><h2>${r.ageAtPhoto} anni</h2>
          <strong>Fascia ${escapeHtml(r.targetBandLabel)}</strong>
          <div class="c4-faces">${facesFor(hits.map(e=>e.playerId))}</div>` :
          `<small>${clue ? 'Indizio · massimo ' + b.clueLimit + '%' : 'Scegli una fascia'}</small>
          ${clue ? `<h2>${escapeHtml(b.clueText ?? '')}</h2>` :
            `<div class="age-options"><span>Blocca ora <b>100%</b></span><span>Aspetta l’indizio <b>${b.clueLimit}%</b></span></div>`}
          <div class="c4-faces">${facesFor(b.lockedPlayerIds) || 'Nessuna fascia bloccata'}</div>`}
        </div>
      </div>`,
    }
  }

  if (kind === 'frames') {
    const b = raw as unknown as FramesBoardView
    const r = b.reveal
    const urls = r?.assetUrls ?? b.visibleAssetUrls
    const rates = [100,67,33]
    return {
      isDemo:b.isDemo,
      counterText:b.solvedCount + ' / ' + b.eligibleCount,
      promptText:r ? 'Chi l’ha riconosciuto per primo?' : 'Qual è il titolo?',
      stageHtml: `<div class="cinema-stage ${r ? 'credits' : ''}">
        ${r ? `<h2>${escapeHtml(r.title)}${r.year ? ' · ' + r.year : ''}</h2>` :
          `<div class="projection"><img src="${escapeHtml(urls.at(-1) ?? '')}" alt="Indizio ${b.frameIndex}"></div>`}
        <div class="film-track">
          ${rates.map((rate,i)=>{
            const url = urls[i]
            const ids = r?.entries.filter(e => e.solvedAtStep === 'frame'+(i+1)).map(e=>e.playerId) ?? []
            return `<figure class="${!r && b.frameIndex===i+1?'lit':''}">
              ${url ? `<img src="${escapeHtml(url)}" alt="Indizio ${i+1}">` : '<b>?</b>'}
              <figcaption>${i+1}° · ${rate}%</figcaption>
              ${r ? `<div class="c4-faces">${facesFor(ids,4) || '–'}</div>` : ''}
            </figure>`
          }).join('')}
        </div>
      </div>`,
    }
  }

  return { stageHtml: '', promptText: 'Guarda la TV!', counterText: '', isDemo: false }
}
