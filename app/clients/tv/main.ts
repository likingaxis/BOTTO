import './pointer/index.js'
import { HIGHER_INTRO_DURATION_MS } from '../../games/higher/public.js'
import './album.css'
import './social.css'
import './spotlight.css'
import './cups.css'
import { awardScene } from '../../shared/ceremony.js'
import { playerInk } from '../../shared/controller.js'
import { priceExample, updateExample } from './lesson.js'
import { PRICE_EXAMPLE_MS } from '../../games/price/public.js'
import { guide, head, lessonBody, symbol } from './lessons.js'
import { type LessonId } from './copy.js'
import './deck.css'
import './show.css'
import './motion.css'
import './navigation.css'
import './scenery.css'
import './console.css'
import './spectators.css'
import './studio.css'
import './belvedere.css'
import './channels.css'
import './curtain.css'
import './bonus.css'
import { navigate, rememberTile, installTilt } from './navigation.js'
import { priceView } from './price.js'
import type {
  BottoSettingsDto,
  HostInfoResponse,
  PlayableId,
  Snapshot,
  TvScene,
} from '../../shared/contracts.js'
import { createPriceDevFixtures } from '../../games/price/public.js'
import { createPriceScene } from './studio-price.js'
import { createClientSocket, escapeHtml, makeCommandId, ServerClockSync } from '../shared/socket.js'
import { TvAudioController } from './audio.js'
import { ALL_PARTY_GAMES, GAME_ICONS, GAME_TITLES } from './copy.js'
import { renderAvatarVisual, renderGameStage, syncCupsAnimation } from './game-stages.js'
import { warmCups } from './cups3d.js'
import { TvSceneHost } from './scene-host.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>
type LocalScreen = 'home' | 'piazza' | 'settings' | 'guide' | 'saved'
let selectedLesson: LessonId = 'higher'
type SettingsTab = 'audio' | 'screen' | 'party' | 'network'

declare global {
  interface Window {
    __BOTTO_TV_DEV__?: {
      mountScene: (scene: TvScene | null) => Promise<void>
      setSceneEnabled: (enabled: boolean) => void
      getFixtures: () => Record<string, TvSnapshot>
      jumpToPhase: (phase: string | null) => void
      getCurrentSnapshot: () => TvSnapshot | null
    }
  }
}

const HERO_PARTY_SVG = `
<svg aria-hidden="true" viewBox="0 0 160 120">
  <defs>
    <linearGradient id="h-gold" x2=".24" y2="1"><stop stop-color="#ffe95a"/><stop offset=".53" stop-color="#ffaf12"/><stop offset="1" stop-color="#ee7910"/></linearGradient>
    <linearGradient id="h-red" x2=".24" y2="1"><stop stop-color="#ff8461"/><stop offset=".53" stop-color="#fa3434"/><stop offset="1" stop-color="#c5113b"/></linearGradient>
    <linearGradient id="h-green" x2=".24" y2="1"><stop stop-color="#a6ed5b"/><stop offset=".53" stop-color="#4ec635"/><stop offset="1" stop-color="#1b990c"/></linearGradient>
    <linearGradient id="h-blue" x2=".24" y2="1"><stop stop-color="#80adff"/><stop offset=".53" stop-color="#4265ec"/><stop offset="1" stop-color="#2634a1"/></linearGradient>
  </defs>
  <g transform="rotate(5 80 60)">
    <path d="M31 109L49 40L103 87Z" fill="#e47613"/>
    <path d="M31 105L49 36L104 83Z" fill="url(#h-gold)"/>
    <path d="M41 69L61 96L78 91L47 50ZM34 92L44 101L51 99L37 80Z" fill="url(#h-red)"/>
    <ellipse cx="76" cy="59" rx="36" ry="12" transform="rotate(40 76 59)" fill="#b53f29" stroke="#fff1b2" stroke-width="4"/>
    <g fill="none" stroke-linecap="round" stroke-width="6">
      <path d="M67 52Q84 11 49 15" stroke="#08accd"/>
      <path d="M79 52Q110 47 99 32T112 10" stroke="#fc5864"/>
      <path d="M90 64Q120 44 131 68" stroke="#6846e9"/>
    </g>
    <path d="M128 21l5 8 9 2-7 6 1 10-8-5-8 5 1-10-7-6 9-2Z" fill="url(#h-gold)"/>
    <circle cx="29" cy="45" r="6" fill="url(#h-green)"/>
    <circle cx="82" cy="11" r="4" fill="url(#h-blue)"/>
    <path d="M119 82l10 9M24 24l5 6" stroke="#00b5df" stroke-width="7"/>
  </g>
</svg>
`

const HERO_SINGLE_SVG = `
<svg aria-hidden="true" viewBox="0 0 160 120">
  <defs>
    <linearGradient id="g-milk" x2=".24" y2="1"><stop stop-color="#ffffff"/><stop offset=".53" stop-color="#ffffff"/><stop offset="1" stop-color="#dceaf5"/></linearGradient>
    <linearGradient id="g-red" x2=".24" y2="1"><stop stop-color="#ff8461"/><stop offset=".53" stop-color="#fa3434"/><stop offset="1" stop-color="#c5113b"/></linearGradient>
    <linearGradient id="g-green" x2=".24" y2="1"><stop stop-color="#a6ed5b"/><stop offset=".53" stop-color="#4ec635"/><stop offset="1" stop-color="#1b990c"/></linearGradient>
    <linearGradient id="g-blue" x2=".24" y2="1"><stop stop-color="#80adff"/><stop offset=".53" stop-color="#4265ec"/><stop offset="1" stop-color="#2634a1"/></linearGradient>
    <linearGradient id="g-gold" x2=".24" y2="1"><stop stop-color="#ffe95a"/><stop offset=".53" stop-color="#ffaf12"/><stop offset="1" stop-color="#ee7910"/></linearGradient>
  </defs>
  <g transform="rotate(-10 80 60)">
    <path d="M30 43Q38 26 56 31H107Q130 28 136 51L147 86Q152 115 131 109L105 88H55L33 108Q7 118 12 89Z" fill="#158eb5"/>
    <path d="M27 38Q33 22 55 25H106Q129 20 135 45L147 81Q151 106 130 102L105 80H55L31 101Q8 111 13 83Z" fill="url(#g-milk)" stroke="#b6cadd" stroke-width="2"/>
    <path d="M35 54h27M48 41v26" stroke="#294969" stroke-width="10" stroke-linecap="round"/>
    <circle cx="114" cy="42" r="7" fill="url(#g-red)"/>
    <circle cx="114" cy="66" r="7" fill="url(#g-green)"/>
    <circle cx="101" cy="54" r="7" fill="url(#g-blue)"/>
    <circle cx="127" cy="54" r="7" fill="url(#g-gold)"/>
    <rect x="72" y="48" width="14" height="5" rx="2" fill="#16c8df"/>
  </g>
</svg>
`

const ICON_HISTORY_SVG = `<svg aria-hidden="true" viewBox="0 0 24 24" style="width:1.6cqw;height:1.6cqw;color:#0099b8;"><path d="M2 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`

const appRoot = document.getElementById('app')!
const socket = createClientSocket()
const clock = new ServerClockSync()
const tvAudio = new TvAudioController()

const params = new URLSearchParams(window.location.search)
const isDevMode = params.get('dev') === '1'

let hostInfo: HostInfoResponse | null = null
let liveSnapshot: TvSnapshot | null = null
let devOverrideSnapshot: TvSnapshot | null = null
let localScreen: LocalScreen = 'home'
let settingsReturnScreen: 'home' | 'piazza' = 'home'
let settingsTab: SettingsTab = 'audio'
let settingsDraft: BottoSettingsDto | null = null
let sceneHost: TvSceneHost | null = null
let sceneEnabled = params.get('scene') !== 'off'
let uiError: string | null = null
let busyAction = false
let editingSavedId: string | null = null
let editingSavedDraft = ''
let confirmDeleteSavedId: string | null = null
let confirmClearSaved = false

appRoot.innerHTML = `
  <div class="tv-viewport">
    <div class="tv-frame">
      <div id="tv-scene-layer" class="tv-scene-layer">
        <canvas id="tv-scene-canvas"></canvas>
      </div>
      <div id="tv-ui-layer" class="tv-ui-layer ${isDevMode ? 'dev-mode' : ''}"></div>
      <div id="tv-dev-slot"></div>
    </div>
  </div>
`

const canvasEl = document.getElementById('tv-scene-canvas') as HTMLCanvasElement
const uiLayer = document.getElementById('tv-ui-layer')!
installTilt(uiLayer)
const devSlot = document.getElementById('tv-dev-slot')!

sceneHost = new TvSceneHost(canvasEl)
if (sceneEnabled) {
  void sceneHost.mount(createPriceScene(canvasEl))
} else {
  sceneHost.setEnabled(false)
}

function activeSnapshot(): TvSnapshot | null {
  return devOverrideSnapshot ?? liveSnapshot
}

async function fetchHostInfo(): Promise<void> {
  try {
    const res = await fetch('/api/host-info')
    hostInfo = res.ok ? ((await res.json()) as HostInfoResponse) : null
  } catch {
    hostInfo = null
  }
  render()
}

async function sendSessionRequest(body: Record<string, unknown>): Promise<boolean> {
  if (busyAction) return false
  busyAction = true
  uiError = null
  render()
  try {
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commandId: makeCommandId('tv'), ...body }),
    })
    const data = (await res.json()) as { ok: boolean; message?: string }
    if (!data.ok) {
      uiError = data.message ?? 'Operazione non riuscita.'
    }
    await fetchHostInfo()
    return data.ok
  } catch {
    uiError = 'Errore di comunicazione con il server locale.'
    return false
  } finally {
    busyAction = false
    render()
  }
}

function formatSavedTime(ms: number): string {
  try {
    const d = new Date(ms)
    const now = new Date()
    const time = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    if (sameDay) return time
    const day = d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })
    return `${day} · ${time}`
  } catch {
    return ''
  }
}

function formatPlayerCount(n: number): string {
  return n === 1 ? '1 giocatore' : `${n} giocatori`
}

function defaultSettingsFallback(): BottoSettingsDto {
  return {
    audio: { voice: 90, music: 35, fx: 60, quiz: 80 },
    screen: { quality: 'auto', reducedMotion: false },
    party: {
      jokes: true,
      intermezzo: 'bandSlot',
      comebackBonus: true,
      questionsPerRound: 4,
      enabledGames: [...ALL_PARTY_GAMES],
    },
  }
}

async function saveSettingsDraft(): Promise<void> {
  if (!settingsDraft || busyAction) return
  busyAction = true
  uiError = null
  render()
  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsDraft),
    })
    if (res.ok) {
      await fetchHostInfo()
      localScreen = settingsReturnScreen
      if (settingsDraft && settingsDraft.audio.music !== 0 && settingsTab === 'audio') menuMuted = false
      settingsDraft = null
    } else {
      uiError = 'Impossibile salvare le impostazioni.'
    }
  } catch {
    uiError = 'Errore di rete nel salvataggio impostazioni.'
  } finally {
    busyAction = false
    render()
    if (!settingsDraft) uiLayer.querySelector<HTMLElement>('[data-action="open-settings"]')?.focus()
  }
}

function renderSettings(): string {
  const d = settingsDraft ?? hostInfo?.settings ?? defaultSettingsFallback()
  const diag = hostInfo?.diagnostics
  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'audio', label: 'Audio' },
    { id: 'screen', label: 'Schermo' },
    { id: 'party', label: 'Serata' },
    { id: 'network', label: 'Rete e contenuti' },
  ]

  let body = ''
  if (settingsTab === 'audio') {
    body = `
      <div class="mix-heading">${symbol('audio')}<span><b>Pausa pranzo</b><small>La musica della Piazza</small></span><i aria-hidden="true"><em></em><em></em><em></em><em></em></i></div>
      <label class="tv-setting-row"><span>Musica</span><span><input type="range" min="0" max="100" data-set="audio.music" value="${d.audio.music}" /> <strong class="tabular">${d.audio.music}%</strong></span></label>
      <label class="tv-setting-row"><span>Voce tutorial</span><span><input type="range" min="0" max="100" data-set="audio.voice" value="${d.audio.voice}" /> <strong class="tabular">${d.audio.voice}%</strong></span></label>
      <label class="tv-setting-row"><span>Effetti</span><span><input type="range" min="0" max="100" data-set="audio.fx" value="${d.audio.fx}" /> <strong class="tabular">${d.audio.fx}%</strong></span></label>
      <label class="tv-setting-row"><span>Quiz musicale</span><span><input type="range" min="0" max="100" data-set="audio.quiz" value="${d.audio.quiz}" /> <strong class="tabular">${d.audio.quiz}%</strong></span></label>
      <div class="tv-setting-row">
        <span>Test del quiz</span>
        <button class="btn btn-primary tv-btn" data-action="test-audio">Prova audio</button>
      </div>
      ${tvAudio.lastTestMessage ? `<div class="tv-subtitle" style="color:#007699; font-weight:800;">${escapeHtml(tvAudio.lastTestMessage)}</div>` : ''}
    `
  } else if (settingsTab === 'screen') {
    body = `
      <label class="tv-setting-row">
        <span>Qualità 3D</span>
        <select data-set="screen.quality">
          <option value="auto" ${d.screen.quality === 'auto' ? 'selected' : ''}>Automatica</option>
          <option value="high" ${d.screen.quality === 'high' ? 'selected' : ''}>Alta · 4K</option>
          <option value="medium" ${d.screen.quality === 'medium' ? 'selected' : ''}>Media · 1440p</option>
          <option value="essential" ${d.screen.quality === 'essential' ? 'selected' : ''}>Essenziale · 1080p</option>
        </select>
      </label>
      <label class="tv-setting-row"><span>Movimento ridotto</span><input type="checkbox" data-set="screen.reducedMotion" ${d.screen.reducedMotion ? 'checked' : ''} /></label>
      <div class="tv-setting-row"><span>Schermo intero sul PC</span><button class="btn tv-btn" data-action="toggle-fullscreen">Attiva / Esci</button></div>
    `
  } else if (settingsTab === 'party') {
    const enabledSet = new Set(d.party.enabledGames ?? ALL_PARTY_GAMES)
    const selectableGames = (hostInfo?.availableGames ?? []).map((g) => g.id)
    const gameList = hostInfo ? selectableGames : ALL_PARTY_GAMES
    body = `

      <label class="tv-setting-row">
        <span>Intermezzo Serata</span>
        <select data-set="party.intermezzo">
          <option value="bandSlot" ${d.party.intermezzo === 'bandSlot' ? 'selected' : ''}>Slot delle bande</option>
          <option value="chests" ${d.party.intermezzo === 'chests' ? 'selected' : ''}>Casse</option>
          <option value="off" ${d.party.intermezzo === 'off' ? 'selected' : ''}>Nessuno</option>
        </select>
      </label>
      <label class="tv-setting-row"><span>Bonus di rientro (+5)</span><input type="checkbox" data-set="party.comebackBonus" ${d.party.comebackBonus ? 'checked' : ''} /></label>
      <label class="tv-setting-row">
        <span>Durata Serata</span>
        <select data-set="party.partyLength">
          <option value="short" ${(d.party.partyLength ?? 'short') === 'short' ? 'selected' : ''}>Giro breve (~15 min)</option>
          <option value="hour" ${d.party.partyLength === 'hour' ? 'selected' : ''}>Serata 1 ora (3 blocchi)</option>
        </select>
      </label>
      <label class="tv-setting-row">
        <span>Quesiti per ogni manche</span>
        <select data-set="party.questionsPerRound">
          ${[1, 3, 4, 5, 6]
            .map(
              (n) =>
                `<option value="${n}" ${(d.party.questionsPerRound ?? 4) === n ? 'selected' : ''}>${n === 1 ? '1 (prova rapida)' : `${n} quesiti`}</option>`,
            )
            .join('')}
        </select>
      </label>
      <div class="tv-setting-row game-picker">
        <span>Includi nella Serata (${gameList.filter(g => g !== "cups").length} giochi${gameList.includes("cups") ? " + extra" : ""})</span>
        <div class="tv-game-toggles ${gameList.length > 7 ? 'is-many' : ''}">
          ${gameList
            .map((gid) => {
              const checked = enabledSet.has(gid)
              return `
                <label class="tv-game-toggle ${checked ? 'on' : ''}">
                  <input type="checkbox" data-toggle-game="${escapeHtml(gid)}" ${checked ? 'checked' : ''} />
                  <img alt="" src="${escapeHtml(GAME_ICONS[gid] ?? '')}"><span>${gid === "cups" ? "Extra · " : ""}${escapeHtml(GAME_TITLES[gid] ?? gid)}</span><i aria-hidden="true">${checked ? '✓' : '–'}</i>
                </label>
              `
            })
            .join('')}
        </div>
      </div>
    `
  } else {
    body = `
      <div class="tv-setting-row"><span>Indirizzo LAN telefoni</span><strong style="color:#006e90;">${escapeHtml(hostInfo?.lanUrl ?? '—')}</strong></div>
      <div class="tv-setting-row"><span>Giochi storici</span><span class="tv-subtitle">Prezzo: ${diag?.priceQuestions ?? 0} · Alto/basso: ${diag?.higherQuestions ?? 0} · Hot Take: ${diag?.takesQuestions ?? 0} · Alveare: ${diag?.herdQuestions ?? 0}</span></div>
      <div class="tv-setting-row"><span>Espansioni T08</span><span class="tv-subtitle">Anno: ${diag?.yearQuestions ?? 0} · Rullino: ${diag?.rollPrompts ?? 0} · Tratto: ${diag?.sketchWords ?? 0} · Età: ${diag?.agePortraits ?? 0} · Fotogrammi: ${diag?.framesWorks ?? 0}</span></div>
      <div class="tv-setting-row"><span>Clip audio Canzoni</span><span class="tv-subtitle">${diag?.songClips ?? 0} clip locali ${(diag?.songClips ?? 0) === 0 ? '(canale nascosto automaticamente)' : ''}</span></div>
      <div class="tv-setting-row"><span>Salvataggi automatici</span><span class="tv-subtitle">${diag?.backupsCount ?? 0} copie locali</span></div>
    `
  }

  return `${head('Impostazioni', 'Sul PC')}
    <div class="guide-page">
      <nav>${tabs.map((t) => `<button data-action="settings-tab" data-tab="${t.id}" aria-pressed="${settingsTab === t.id}">${symbol(t.id)}${t.label}</button>`).join('')}</nav>
      <section class="guide-sheet preferences" data-options="${settingsTab}">${body}</section>
    </div>
    <footer class="dock"><button class="btn" data-action="settings-reset">Ripristina predefiniti</button>
      <span role="alert">${escapeHtml(uiError ?? '')}</span>
      <button class="btn" data-action="settings-cancel">Annulla</button>
      <button class="btn btn-primary" data-action="settings-apply" ${busyAction ? 'disabled' : ''}>Applica</button></footer>`
}

let menuMuted = false
function soundButton() {
  const playing = tvAudio.unlocked && !menuMuted && volumes().music > 0
  return `<button class="btn menu-sound" data-action="music" aria-pressed="${playing}">${symbol('audio')}${playing ? 'Pausa musica' : 'Attiva musica'}</button>`
}
function volumes() {
  return (
    (!activeSnapshot() && settingsDraft?.audio) ||
    hostInfo?.settings?.audio ||
    defaultSettingsFallback().audio
  )
}
function syncMix() {
  const s = activeSnapshot(),
    vol = volumes()
  uiLayer.dataset.playing = tvAudio.unlocked && vol.music > 0 ? 'yes' : 'no'
  tvAudio.setExclusive(s)
  tvAudio.music?.sync(
    s,
    !s && menuMuted && !(localScreen === 'settings' && settingsTab === 'audio') ? { ...vol, music: 0 } : vol,
    s ? exampleTime(s) : 0,
  )
}
function renderHome(): string {
  const saved = hostInfo?.savedSessions ?? (hostInfo?.resumableParty ? [hostInfo.resumableParty] : [])
  const latest = saved[0] ?? null
  const disabled = !hostInfo || busyAction ? 'disabled' : ''
  const long = hostInfo?.settings?.party.partyLength === 'hour'
  const latestTitle = latest
    ? latest.label ||
      (latest.mode.kind === 'party'
        ? (GAME_TITLES[latest.game ?? ''] ?? 'Serata')
        : (GAME_TITLES[latest.mode.game] ?? 'Partita'))
    : ''
  const savedSummary = latest
    ? saved.length === 1
      ? `${latestTitle} · ${formatPlayerCount(latest.playerCount)} · ${formatSavedTime(latest.updatedAtMs)}`
      : `${saved.length} partite · Ultima: ${latestTitle} · ${formatSavedTime(latest.updatedAtMs)}`
    : ''
  return `${head('Come giochiamo?', hostInfo ? soundButton() : 'In attesa del PC')}
    <main class="home-modes">
      <div class="modes">
        <button class="tile" data-action="start-party" ${disabled}>
          <div class="art"><span class="glaze"></span>${HERO_PARTY_SVG}</div>
          <strong>Serata</strong><small>${long ? 'Tre blocchi' : 'Giro breve'} · una classifica</small>
        </button>
        <button class="tile" data-action="open-piazza" ${disabled}>
          <div class="art"><span class="glaze"></span>${HERO_SINGLE_SVG}</div>
          <strong>Un gioco solo</strong><small>Scegli dalla Piazza</small>
        </button>
      </div>
      ${
        latest
          ? `<button class="btn resume" data-action="open-saved" ${disabled}>
        ${ICON_HISTORY_SVG} Partite salvate <small>${escapeHtml(savedSummary)}</small></button>`
          : ''
      }
    </main>
    <footer class="dock">${hostInfo ? `<button class="btn" data-action="open-settings">${symbol('settings')}Impostazioni</button>` : ''}
    <span role="status">${escapeHtml(uiError ?? '')}</span><button class="btn" data-action="open-guide">${symbol('help')}Come si gioca?</button></footer>`
}

function renderSavedSessions(): string {
  const saved = hostInfo?.savedSessions ?? (hostInfo?.resumableParty ? [hostInfo.resumableParty] : [])
  const disabled = busyAction ? 'disabled' : ''
  const countLabel = saved.length === 1 ? '1 partita' : `${saved.length} partite`

  const rowsHtml = saved
    .map((s) => {
      const isParty = s.mode.kind === 'party'
      const gameName = GAME_TITLES[s.game ?? (s.mode.kind === 'single' ? s.mode.game : '')] ?? 'Serata'
      const defaultTitle = isParty ? `Serata · ${gameName}` : gameName
      const title = s.label || defaultTitle
      const phaseLabel =
        s.phase === 'lobby'
          ? 'In sala d’attesa'
          : s.paused
            ? `In pausa · ${gameName}`
            : `In corso · ${gameName}`
      const isEditing = editingSavedId === s.sessionId
      const isConfirmingDel = confirmDeleteSavedId === s.sessionId

      return `
        <article class="saved-row ${isEditing ? 'is-editing' : ''}">
          <div class="saved-info">
            <div class="saved-badges">
              <span class="saved-mode-pill ${isParty ? 'is-party' : 'is-single'}">${isParty ? 'Serata' : 'Gioco singolo'}</span>
              <span class="saved-phase-pill ${s.phase === 'lobby' ? 'is-lobby' : 'is-live'}">${escapeHtml(phaseLabel)}</span>
            </div>
            ${
              isEditing
                ? `<div class="saved-rename-bar">
                    <input type="text" class="saved-rename-input" data-saved-rename-input="1" maxlength="36" placeholder="Nome torneo (es. Capodanno)" value="${escapeHtml(editingSavedDraft)}" />
                  </div>`
                : `<strong class="saved-title">${escapeHtml(title)}</strong>`
            }
            <div class="saved-meta">${escapeHtml(formatPlayerCount(s.playerCount))} · Salvata ${escapeHtml(formatSavedTime(s.updatedAtMs))}</div>
          </div>
          <div class="saved-actions">
            ${
              isEditing
                ? `<button class="btn btn-primary saved-btn-sm" data-action="save-rename-session" data-session-id="${escapeHtml(s.sessionId)}" ${disabled}>Salva</button>
                   <button class="btn saved-btn-sm" data-action="cancel-rename-session" ${disabled}>Annulla</button>`
                : isConfirmingDel
                  ? `<button class="btn btn-danger saved-btn-sm" data-action="confirm-delete-session" data-session-id="${escapeHtml(s.sessionId)}" ${disabled}>Elimina</button>
                     <button class="btn saved-btn-sm" data-action="cancel-delete-session" ${disabled}>Annulla</button>`
                  : `<button class="btn btn-primary saved-btn-sm" data-action="resume-party" data-session-id="${escapeHtml(s.sessionId)}" ${disabled}>Riprendi</button>
                     <button class="btn saved-btn-sm" data-action="start-rename-session" data-session-id="${escapeHtml(s.sessionId)}" data-current-label="${escapeHtml(s.label ?? '')}" ${disabled}>Rinomina</button>
                     <button class="btn btn-ghost-danger saved-btn-sm" data-action="ask-delete-session" data-session-id="${escapeHtml(s.sessionId)}" ${disabled}>Elimina</button>`
            }
          </div>
        </article>
      `
    })
    .join('')

  return `${head('Partite salvate', countLabel)}
    <main class="guide-sheet saved-sheet">
      ${
        saved.length > 0
          ? `<div class="saved-list">${rowsHtml}</div>`
          : `<div class="saved-empty">
              ${ICON_HISTORY_SVG}
              <strong>Nessuna partita salvata</strong>
              <span>Le serate e le sale con giocatori vengono salvate automaticamente qui.</span>
            </div>`
      }
    </main>
    <footer class="dock">
      <button class="btn" data-action="back-home">${symbol('back')} Indietro</button>
      <span role="status">${escapeHtml(uiError ?? 'Puoi tenere più tornei separati e riprenderli quando vuoi.')}</span>
      ${
        saved.length > 0
          ? confirmClearSaved
            ? `<div class="saved-clear-confirm">
                <button class="btn btn-danger" data-action="confirm-clear-saved" ${disabled}>Sì, svuota tutto</button>
                <button class="btn" data-action="cancel-clear-saved" ${disabled}>Annulla</button>
              </div>`
            : `<button class="btn btn-ghost-danger" data-action="ask-clear-saved" ${disabled}>Svuota tutto</button>`
          : ''
      }
    </footer>`
}

function renderPiazza(): string {
  const games = (hostInfo?.availableGames ?? []).filter(g => g.id !== 'cups')
  const inGrid = [3, 5, 7, 11].includes(games.length)
  const dice = games.length < 2 ? '' : `<button class="${inGrid ? 'tile' : 'btn'} lucky" data-action="lucky" ${busyAction ? 'disabled' : ''}>
    <div class="art"><i aria-hidden="true"></i></div><strong>A caso</strong>${inGrid ? '<small>Un gioco a sorpresa</small>' : ''}</button>`
  return `${head('La Piazza', soundButton())}
    <div class="shelf" data-count="${games.length + Number(inGrid)}">
      ${
        games
          .map(
            (
              g,
            ) => `<button class="tile" data-action="start-single" data-game="${escapeHtml(g.id)}" ${busyAction ? 'disabled' : ''}>
        <div class="art"><span class="glaze"></span><img src="${escapeHtml(g.iconPath)}" alt=""></div>
        <strong>${escapeHtml(GAME_TITLES[g.id] ?? g.title)}</strong><small>Da ${g.minimumPlayers} giocatori</small>
      </button>`,
          )
          .join('') || '<p>Nessun gioco disponibile.</p>'
      }
      ${inGrid ? dice : ''}
    </div>
    ${games.length >= 5 && games.length <= 7 ? '<div class="spectators" aria-hidden="true"><i></i><i></i></div>' : ''}
    <footer class="dock"><button class="btn" data-action="back-home">${symbol('back')} Indietro</button>
    ${!inGrid && dice && !uiError ? dice : `<span>${escapeHtml(uiError ?? (games.length ? 'Scegli un gioco per aprire la sala.' : 'Controlla i contenuti in Impostazioni.'))}</span>`}
    <button class="btn" data-action="open-settings">${symbol('settings')}Impostazioni</button></footer>`
}

// The menu exists before players join. These two bystanders are decorative.
let nextCheer = 0
function greetSelection(event: Event) {
  const tile = event.target instanceof Element ? event.target.closest('.shelf .tile') : null
  if (
    !tile ||
    (event instanceof MouseEvent && event.relatedTarget instanceof Node && tile.contains(event.relatedTarget))
  )
    return
  const audience = uiLayer.querySelector('.spectators')
  if (
    !audience ||
    uiLayer.closest<HTMLElement>('.tv-frame')?.dataset.motion !== 'normal' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  const now = performance.now()
  if (now < nextCheer) return
  const rect = tile.getBoundingClientRect()
  const bounds = uiLayer.getBoundingClientRect()
  const target = audience.children[rect.left + rect.width / 2 <= bounds.left + bounds.width / 2 ? 0 : 1]
  if (
    !target ||
    target
      .getAnimations()
      .some(
        (a) => a instanceof CSSAnimation && a.animationName === 'plaza-stride' && a.playState === 'running',
      )
  )
    return
  nextCheer = now + 3200
  target.animate([{ backgroundPositionX: 'calc(1800% / 31)' }, { backgroundPositionX: '100%' }], {
    duration: 860,
    easing: 'steps(14, jump-none)',
  })
}
uiLayer.addEventListener('pointerover', greetSelection)
uiLayer.addEventListener('focusin', greetSelection)

let previousMenu = ''
let previousGuests = new Set<string>()
function renderLobby(snap: TvSnapshot): string {
  const mode = snap.mode.kind === 'party' ? 'Serata' : (GAME_TITLES[snap.mode.game] ?? 'Un gioco solo')
  const count = snap.players.length
  const missing = Math.max(0, snap.minimumPlayers - snap.players.filter((p) => !p.spectator).length)
  const status =
    missing === 0
      ? 'Avvia la partita dalla Regia.'
      : missing === 1
        ? 'Manca una persona per iniziare.'
        : `Mancano ${missing} persone per iniziare.`
  const chips = snap.players
    .map((p) => {
      const statusKind = !p.connected ? 'offline' : p.spectator ? 'paused' : ''
      const statusLabel = statusKind === 'offline' ? 'Offline' : statusKind === 'paused' ? 'In pausa' : ''
      return `<div class="guest ${p.name.length > 15 ? 'long-name' : ''} ${previousGuests.has(p.playerId) ? '' : 'arrived'} ${statusKind ? 'away' : ''}">
      <div class="figurine">${renderAvatarVisual(p, 'var(--face)', 'calc(var(--face)*.65)')}</div>
      <span class="guest-name" style="color:${playerInk(p)}" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</span>${statusKind ? `<small class="guest-status status-${statusKind}">${statusLabel}</small>` : ''}</div>`
    })
    .join('')
  previousGuests = new Set(snap.players.map((p) => p.playerId))
  const badge =
    snap.mode.kind === 'single'
      ? hostInfo?.availableGames?.find((g) => snap.mode.kind === 'single' && g.id === snap.mode.game)
          ?.iconPath
      : null
  return `${head('Sala d’attesa', (badge ? `<img class="room-game" src="${escapeHtml(badge)}" alt="">` : '') + escapeHtml(mode))}
    <main class="waiting">
      <section class="guide-sheet join"><strong>Entra dal telefono</strong>
        <div class="scan">${snap.qrSvg || 'Usa il link'}</div>
        <b>${escapeHtml(snap.lanUrl)}</b><span>Usa lo stesso Wi-Fi del PC.</span>
      </section>
      <section class="guide-sheet friends">
        <div class="guest-title"><strong>In sala · ${count}</strong><span>Minimo ${snap.minimumPlayers}</span></div>
        ${
          count
            ? `<div class="guests" style="--cols:${count <= 6 ? 3 : count <= 12 ? 4 : count <= 15 ? 5 : 6};--rows:${count <= 6 ? 2 : count <= 18 ? 3 : 4}">${chips}</div>`
            : `<div class="empty-seats">${symbol('phone')} Inquadra il QR e scegli il tuo nome.</div>`
        }
      </section>
    </main>
    <footer class="dock">${hostInfo ? `<button class="btn" data-action="leave-to-home">${symbol('back')}Home</button>` : ''}
    <span>${escapeHtml(uiError ?? status)}</span><b>${missing ? 'In attesa' : 'Pronti!'}</b></footer>`
}

let qrOverride: boolean | undefined
let qrState = ''
function qrVisible(snap: TvSnapshot) {
  return qrOverride ?? snap.showQr
}
function renderQrOverlay(snap: TvSnapshot): string {
  if (!qrVisible(snap) || snap.phase === 'lobby' || !snap.qrSvg) return ''
  return `
    <div class="tv-qr-overlay">
      <div style="font-size:1.05cqw; font-weight:900; color:#006e90;">Inquadra per rientrare</div>
      ${snap.qrSvg}
      <div style="font-size:0.95cqw; font-weight:800; word-break:break-all;">${escapeHtml(snap.lanUrl)}</div>
    </div>
  `
}

// Use the step clock, so a quiet room still turns pages and a pause freezes the album.
let albumClock: { key: string; total: number; left: number } | undefined
const studioDuration: Record<string,number> = { roll:9000, sketch:11000, takes:12000, herd:8000, hues:8000, song:7000, year:7000, frames:8000, age:8000, cups:6000 }
function syncStudioCue(snap: TvSnapshot) {
  const cue = uiLayer.querySelector<HTMLElement>('.studio-tutorial')
  if (!cue) return
  const left = snap.paused ? snap.remainingMs ?? 0 : (snap.closesAtMs ?? 0) - clock.now()
  const duration = studioDuration[snap.game ?? ''] ?? 0
  const beat = left > duration - 1050 ? 'intro' : left <= 850 ? 'start' : left <= 1750 ? 'ready' : 'demo'
  if (cue.dataset.beat !== beat) cue.dataset.beat = beat
}

function syncAlbum(snap: TvSnapshot) {
  const pages = uiLayer.querySelectorAll<HTMLElement>('.album-page')
  if (pages.length < 2) return
  const key = [snap.sessionId, snap.roundId, snap.stepId, snap.phase].join('/')
  const left = snap.paused ? snap.remainingMs ?? 0 : Math.max(0, (snap.closesAtMs ?? 0) - clock.now())
  if (albumClock?.key !== key) albumClock = {key, total: left, left}
  if (left > albumClock.left + 500) albumClock.total += left - albumClock.left
  albumClock.left = left
  const interval = snap.phase === 'reveal' ? albumClock.total / pages.length : 5000
  const index = Math.floor(Math.max(0,albumClock.total-left) / Math.max(1,interval)) % pages.length
  pages.forEach((p,i) => { if (p.hidden !== (i !== index)) p.hidden = i !== index })
}

function renderGame(snap: TvSnapshot): string {
  const secs = clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs)
  const urgent = secs !== null && secs <= 5 && snap.phase === 'open' && !snap.paused
  const { stageHtml, promptText, counterText, isDemo } = renderGameStage(snap)
  const title =
    snap.phase === 'draw'
      ? 'Estrazione'
      : snap.phase === 'awards'
        ? 'Pagelle'
        : snap.phase === 'finale'
          ? 'Gran Finale'
          : snap.phase === 'break'
            ? 'Pausa'
            : (GAME_TITLES[snap.game ?? 'price'] ?? 'BOTTO!')
  const isSlot = snap.game === 'cards' && (snap.board as { variant?: string } | null)?.variant === 'bandSlot'
  const heading = title === 'Intermezzo' ? (isSlot ? 'La slot delle bande' : 'Le tre casse') : title
  const showQuestionCounter =
    snap.game !== 'cards' &&
    snap.phase !== 'awards' &&
    snap.phase !== 'finale' &&
    snap.phase !== 'break' &&
    snap.phase !== 'draw'

  return `
    ${renderQrOverlay(snap)}
    <header class="tv-header">
      <div style="display:flex; align-items:center; gap:1cqw;">
        <div class="brand-mark tv-brand">BOTTO!</div>
        ${snap.paused ? `<span class="pill tv-pill pill-paused" role="status">IN PAUSA</span>` : isDemo ? `<span class="pill tv-pill pill-demo">DEMO LOCALE</span>` : ''}
      </div>
      <div class="game-name">${snap.game==='cards' && ['open','reveal'].includes(snap.phase)?`<img src="/assets/icons/party/${isSlot?'cherry':'chest'}.webp" alt="">`:''}${(snap.game === 'higher' || studioDuration[snap.game ?? '']) && ['open','locked','reveal'].includes(snap.phase) ? `<img src="/assets/icons/${snap.game}.svg" alt="">` : ''}${escapeHtml(heading)}${showQuestionCounter ? `<small>${snap.questionIndex} / ${snap.questionTotal}</small>` : ''}</div>
      <div class="tv-timer-ring tabular ${urgent ? 'urgent' : ''} ${snap.paused ? 'paused' : ''}">
        ${secs !== null ? secs : '–'}
      </div>
    </header>

    <div class="live-set" aria-hidden="true"><i></i><i></i></div>
    <section class="tv-center" style="padding-top:0; padding-bottom:0;">
      <div class="tv-game-stage">
        ${stageHtml}
      </div>
    </section>

    <footer class="tv-footer" style="height:8.2cqw;">
      <div class="tv-bottom-pill">
        <p class="tv-question-text" data-length="${promptText.length > 50 ? 'xl' : promptText.length > 35 ? 'long' : 'short'}">${escapeHtml(promptText)}</p>
        <div class="tv-counter-badge tabular">${escapeHtml(counterText)}</div>
      </div>
    </footer>
  `
}

let priorOrder:string[]=[]
let sourceOrder:string[]=[]
let previousRanks = new Map<string, number>()
let gains = new Map<string, number>()
let lastTable = '',
  lastSession = ''
function rankings(s: TvSnapshot, end: boolean) {
  const key = [s.sessionId, s.roundId, s.stepId, s.phase].join('/')
  if (lastSession !== s.sessionId) {
    previousRanks.clear()
    priorOrder=[]
    lastSession = s.sessionId
  }
  const rows = [...s.players].sort((a, b) => a.rank - b.rank)
  if (key !== lastTable) {
    gains = new Map(rows.map((p) => [p.playerId, (previousRanks.get(p.playerId) ?? p.rank) - p.rank]))
    sourceOrder = priorOrder
    priorOrder = rows.map(p=>p.playerId)
    lastTable = key
  }
  previousRanks = new Map(rows.map((p) => [p.playerId, p.rank]))
  const top = rows.filter((p) => p.rank <= 3)
  const champions = rows.filter((p) => p.rank === 1)
  // The biggest positive movement gets the single reaction. Ties follow the displayed order.
  const fastest = rows.reduce<(typeof rows)[number] | undefined>((best, p) => {
    const climb = gains.get(p.playerId) ?? 0
    return climb > (best ? (gains.get(best.playerId) ?? 0) : 0) ? p : best
  }, undefined)
  function reaction(p: TvSnapshot['players'][number]) {
    if (end && p.rank === 1) return 'champion'
    if (!end && p === fastest) return 'climb'
    return ''
  }
  function change(p: TvSnapshot['players'][number]) {
    if (end) return ''
    const gain = gains.get(p.playerId) ?? 0
    return `<em>${gain > 0 ? '▲ ' + gain : ''}</em><small>${p.lastDelta > 0 ? '+' + p.lastDelta : p.lastDelta || ''}${p.lastDelta ? ' pt' : ''}</small>`
  }

  // Classifica finale: valorizza sempre il vincitore o TUTTI gli ex aequo (anche se > 3!) prima della lista completa.
  const useFinalTieHero = end && (champions.length >= 2 || top.length > 3 || rows.length===1)
  const usePodium = end && !useFinalTieHero && top.length <= 3 && top.length > 0
  const rest = useFinalTieHero ? rows.filter(p=>p.rank!==1) : usePodium ? rows.slice(top.length) : rows

  let heroHtml = ''
  if (useFinalTieHero && champions.length > 0) {
    const faceSize = champions.length <= 3 ? '5.1cqw' : champions.length <= 6 ? '4.1cqw' : '3.2cqw'
    const fontSize = champions.length <= 3 ? '2.6cqw' : champions.length <= 6 ? '2.1cqw' : '1.7cqw'
    heroHtml = `<div class="final-champions-banner ${champions.length > 4 ? 'is-many' : ''}">
      <div class="final-champions-head">
        <img src="/assets/icons/party/crown.webp" alt="">
        <span>${champions.length > 1 ? `Vincitori a pari merito (${champions.length})` : 'Campione della serata!'}</span>
        <strong class="tabular">${champions[0]!.points} pt</strong>
      </div>
      <div class="final-champions-row" data-many="${champions.length>6}">
        ${champions
          .map(
            (c) => `<div class="final-champion-card">
              <div class="final-champion-face">${renderAvatarVisual(c, faceSize, fontSize)}</div>
              <b>${escapeHtml(c.name)}</b>
            </div>`,
          )
          .join('')}
      </div>
    </div>`
  }

  const podium = usePodium
    ? [top[1], top[0], top[2]]
        .map((p) =>
          p
            ? `<article data-place="${p.rank}" data-reaction="${reaction(p)}">
    <div class="portrait">${renderAvatarVisual(p, '6cqw', '3cqw')}</div>
    <div class="podium-name"><b>${escapeHtml(p.name)}</b><strong>${p.points} pt</strong></div>
    <i>${p.rank}°</i><div class="movers">${change(p)}</div></article>`
            : '',
        )
        .join('')
    : ''

  const ladderCols = rest.length > 6 ? 2 : 1
  return `<div class="chart ${end ? 'final-chart' : ''} ${useFinalTieHero ? 'has-tie-hero' : ''}">
    ${!end && fastest ? `<div class="leap" role="status">${renderAvatarVisual(fastest, '2.65cqw', '1.65cqw')}<b>${escapeHtml(fastest.name)}</b><span>▲ ${gains.get(fastest.playerId)} ${gains.get(fastest.playerId) === 1 ? 'posizione' : 'posizioni'}</span></div>` : ''}
    ${heroHtml}
    ${podium ? `<div class="rostrum">${podium}</div>` : ''}
    ${
      rest.length > 0
        ? `<div class="ladder" data-cols="${ladderCols}" style="--lines:${Math.max(1, Math.ceil(rest.length / ladderCols))}">
    ${rest.map((p, index) => `<div class="entry" data-from="${sourceOrder.indexOf(p.playerId)}" data-total="${p.points}" data-delta="${p.lastDelta}" style="--arrival:${(index % Math.ceil(rest.length / ladderCols)) * 55}ms" data-place="${p.rank}" data-reaction="${reaction(p)}"><i>${p.rank}°</i>${renderAvatarVisual(p, end ? '2.18cqw' : ladderCols === 1 ? '4.4cqw' : '3.55cqw', '1.9cqw')}<b style="color:${playerInk(p)}" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</b>${change(p)}<strong>${p.points} pt</strong></div>`).join('')}</div>`
        : ''
    }
    </div>`
}

function celebration() {
  return `<div class="streamers" aria-hidden="true">${Array.from({ length: 42 }, (_, i) => `<i style="left:${i % 2 === 0 ? i % 9 : 91 + (i % 9)}%;--drift:${((i % 7) - 3) * 1.1}cqw;--delay:${((i * 7) % 41) * 0.043}s;--paper:${['#ffe346', '#fb5967', '#83f7ff', '#fefeff', '#43edaa'][i % 5]}"></i>`).join('')}</div>`
}

function renderStandingsOrEnd(snap: TvSnapshot): string {
  const isEnd = snap.phase === 'end'
  const isSingle = snap.mode.kind === 'single'
  const secs = clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs)

  return `
    ${renderQrOverlay(snap)}
    <header class="tv-header">
      <div style="display:flex; align-items:center; gap:1cqw;">
        <div class="brand-mark tv-brand">BOTTO!</div>
        ${snap.paused ? `<span class="pill tv-pill pill-paused" role="status">IN PAUSA</span>` : ''}
      </div>
      <div class="game-name">${isEnd ? 'Classifica finale' : 'Classifica'}</div>
      ${
        !isEnd && secs !== null
          ? `<div class="tv-timer-ring tabular">${secs}</div>`
          : `<span class="pill tv-pill">${isSingle ? 'Un gioco solo' : 'Serata'}</span>`
      }
    </header>

    <section class="tv-center">
      ${isEnd ? celebration() : ''}${rankings(snap, isEnd)}
      ${
        isEnd && hostInfo
          ? `
        <div class="tv-row" style="margin-top:0.8cqw;">
          ${
            isSingle
              ? `
            <button class="btn btn-primary tv-btn" data-action="rematch" data-session-id="${escapeHtml(snap.sessionId)}" ${busyAction ? 'disabled' : ''}>
              Rivincita (punti azzerati)
            </button>
            <button class="btn tv-btn" data-action="end-to-piazza" data-session-id="${escapeHtml(snap.sessionId)}" ${busyAction ? 'disabled' : ''}>
              Torna alla Piazza
            </button>
          `
              : `
            <button class="btn tv-btn" data-action="end-to-piazza" data-session-id="${escapeHtml(snap.sessionId)}" ${busyAction?'disabled':''}>Torna alla Piazza</button>
            <button class="btn btn-primary tv-btn" data-action="end-to-home" data-session-id="${escapeHtml(snap.sessionId)}" ${busyAction ? 'disabled' : ''}>
              Fine · Torna alla Home
            </button>
          `
          }
        </div>
      `
          : ''
      }
    </section>

    <footer class="tv-footer">
      <div class="tv-subtitle">
        ${isEnd ? escapeHtml(uiError ?? '★  Applausi al podio!  ★') : '▲ Posizioni guadagnate · + Punti della manche'}
      </div>
      <span class="pill tv-pill">${snap.players.length} giocatori</span>
    </footer>
  `
}

function renderDevBar(): void {
  if (!isDevMode) {
    devSlot.innerHTML = ''
    return
  }
  const phases = ['live', 'lobby', 'draw', 'intro', 'open', 'locked', 'reveal', 'standings', 'end']
  const current = devOverrideSnapshot?.phase ?? 'live'
  devSlot.innerHTML = `
    <div class="tv-dev-bar">
      <strong>DEV T02/Codex:</strong>
      ${phases
        .map((p) => `<button data-dev-phase="${p}" class="${current === p ? 'active' : ''}">${p}</button>`)
        .join('')}
      <button data-dev-toggle-scene="1">${sceneEnabled ? 'Disattiva TvScene (fallback)' : 'Attiva TvScene'}</button>
      <span style="margin-left:auto; opacity:0.85;">${escapeHtml(sceneHost?.statusText ?? '')}</span>
    </div>
  `
}

// Warm only on the host. Vite resolves the backdrops to the same URLs as show.css.
let warm = false
function prepareShow() {
  if (warm) return
  warm = true
  const files = [
    new URL('../../assets/icons/party/host.webp', import.meta.url).href,
    new URL('../../assets/icons/party/beach.webp', import.meta.url).href,
    new URL('../../assets/icons/party/bay.webp', import.meta.url).href,
    new URL('../../assets/icons/party/carnival.webp', import.meta.url).href,
    new URL('../../assets/icons/party/farm.webp', import.meta.url).href,
    new URL('../../assets/icons/party/theatre.webp', import.meta.url).href,
    new URL('../../assets/icons/party/disco.webp', import.meta.url).href,
    new URL('../../assets/icons/party/diner.webp', import.meta.url).href,
    new URL('../../assets/icons/party/atelier.webp', import.meta.url).href,
    ...['star', 'trophy', 'crown', 'chest', 'cherry', 'watermelon', 'lemon'].map(
      (name) => '/assets/icons/party/' + name + '.webp',
    ),
  ]
  for (const src of files) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = src
  }
}

let lastScoreMarkup = ''
let lastStageMarkup = ''
function cueAward(snap: TvSnapshot) {
  const stage = uiLayer.querySelector<HTMLElement>('.curtain-call')
  if (!stage) return
  const rows = [...stage.querySelectorAll<HTMLElement>('.honour')]
  if (!rows.length) return
  const left = snap.paused ? snap.remainingMs ?? 0 : (snap.closesAtMs ?? 0) - clock.now()
  const durations = rows.map(r=>Number(r.dataset.ms))
  const scene = awardScene(durations,left)
  const champion = rows[scene]!.dataset.title === 'true'
  if (stage.dataset.scene !== String(scene)) {
    const elapsed = durations.slice(scene).reduce((a,b)=>a+b,0)-left
    if (!snap.paused && elapsed >= 0 && elapsed < 400 && (stage.dataset.scene !== undefined || elapsed < 200))
      tvAudio.music?.play(champion ? 'win' : 'choose')
    stage.dataset.scene = String(scene)
    rows.forEach((card,i)=>{card.hidden = i!==scene})
  }
  const msg=uiLayer.querySelector('.tv-question-text')
  const label=champion?'Il trofeo della serata':`Pagella ${scene+1} di ${rows.filter(r=>r.dataset.title!=='true').length}`
  if(msg && msg.textContent!==label)msg.textContent=label
}
function syncHigherLesson(demo: HTMLElement, elapsed: number) {
  const beat = elapsed < 1350 ? 'intro' : elapsed < 4100 ? 'one' : elapsed < 6250 ? 'two'
    : elapsed < 8350 ? 'tap' : elapsed < 10200 ? 'answer' : elapsed < 11700 ? 'ready' : 'start'
  if (demo.dataset.beat !== beat) demo.dataset.beat = beat
}

function exampleTime(s: TvSnapshot) {
  const left = s.paused ? s.remainingMs : s.closesAtMs === null ? null : s.closesAtMs - clock.now()
  const duration = s.game === 'higher' ? HIGHER_INTRO_DURATION_MS : PRICE_EXAMPLE_MS
  return Math.max(0, duration - (left ?? duration))
}

function render(): void {
  const snap = activeSnapshot()
  const key = snap ? [snap.sessionId, snap.phase, snap.roundId, snap.paused, snap.showQr].join('/') : ''
  if (key !== qrState) {
    qrState = key
    qrOverride = undefined
  }
  uiLayer.dataset.qr = snap && snap.phase !== 'lobby' && snap.qrSvg && qrVisible(snap) ? 'on' : 'off'
  const origin = uiLayer.dataset.surface
  const emblem =
    snap?.phase === 'intro' && origin !== 'tutorial'
      ? uiLayer.querySelector('.room-game,.roulette img:last-child')?.getBoundingClientRect()
      : undefined
  prepareShow()
  const frame = canvasEl.closest<HTMLElement>('.tv-frame')!
  frame.dataset.motion =
    (settingsDraft?.screen.reducedMotion ?? hostInfo?.settings?.screen.reducedMotion) ? 'still' : 'normal'
  frame.dataset.quality = hostInfo?.settings?.screen.quality ?? 'auto'
  const example = snap?.phase === 'intro' && snap.game === 'price' && snap.introVariant === 'first'
  if (sceneHost) {
    sceneHost.sync(snap?.game === 'price' && (snap.phase === 'draw' || (snap.phase === 'intro' && (!example || exampleTime(snap) < 9000))) ? null : snap)
  }
  syncMix()
  tvAudio.syncSongAudio(snap, socket, hostInfo?.settings?.audio?.quiz ?? 80)

  if (origin === 'settings' && (snap || localScreen !== 'settings')) tvAudio.stopTests()
  if (snap) previousMenu = ''
  const tutorial =
    snap?.phase === 'intro' && snap.game && snap.game !== 'cards' ? snap.game : null
  const scene =
    snap?.phase === 'standings' || snap?.phase === 'end'
      ? 'scores'
      : snap?.phase === 'draw' || snap?.phase === 'awards' || snap?.phase === 'finale'
        ? snap.phase
        : (snap?.game ?? '')
  const previousSet = uiLayer.dataset.show
  const freshDraw = uiLayer.dataset.phase !== 'draw' && snap?.phase === 'draw'
  if (scene !== 'scores') lastScoreMarkup = ''
  uiLayer.dataset.show = snap?.phase === 'break' ? 'break' : scene
  uiLayer.dataset.freeze = snap?.paused ? 'yes' : 'no'
  uiLayer.dataset.step = snap?.stepName ?? ''
  uiLayer.dataset.phase = snap?.phase ?? ''

  uiLayer.dataset.surface = !snap
    ? localScreen
    : snap.phase === 'lobby'
      ? 'lobby'
      : tutorial
        ? 'tutorial'
        : 'play'
  uiLayer.classList.toggle('botto-type', uiLayer.dataset.surface !== 'play')
  if (snap?.phase !== 'lobby') previousGuests.clear()
  const handled = !tutorial && snap?.phase !== 'draw' && snap?.phase !== 'finale' && priceView(
    uiLayer,
    snap,
    snap ? clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs) : null,
    snap?.game === 'price' ? renderQrOverlay(snap) : '',
  )
  if (handled) {
    uiLayer.querySelector(':scope > .tv-qr-overlay')?.remove()
    const badge = uiLayer.querySelector('.pr-overlay .tv-qr-overlay')
    if (badge) uiLayer.append(badge)
    renderDevBar()
    syncCupsAnimation(snap, uiLayer, clock)
    return
  }
  const focus = document.activeElement as HTMLElement | null
  const keep = focus && uiLayer.contains(focus) ? focus.dataset : null
  if (!snap) {
    const html =
      localScreen === 'guide'
        ? guide(selectedLesson)
        : localScreen === 'settings'
          ? renderSettings()
          : localScreen === 'saved'
            ? renderSavedSessions()
            : localScreen === 'piazza'
              ? renderPiazza()
              : renderHome()
    if (!uiLayer.childElementCount || previousMenu !== html) uiLayer.innerHTML = html
    previousMenu = html
  } else if (snap.phase === 'lobby') {
    uiLayer.innerHTML = renderLobby(snap)
  } else if (tutorial) {
    const secs = clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs)
    if (tutorial === 'cups') warmCups()
    const recall = snap.introVariant === 'recall'
    const id = [snap.sessionId, snap.roundId, tutorial, snap.introVariant].join('/')
    if (uiLayer.querySelector<HTMLElement>('.tutorial')?.dataset.lesson !== id) {
      uiLayer.innerHTML = `${head(recall ? 'Promemoria' : 'Come si gioca', GAME_TITLES[tutorial]!)}
        <div class="guide-sheet tutorial" data-lesson="${escapeHtml(id)}">${example ? '' : lessonBody(tutorial, recall)}</div>
        <footer class="dock"><span class="time-track" aria-hidden="true"><i></i></span><b>Si parte fra <span class="tv-timer-ring"></span> s</b></footer><div class="lesson-overlay"></div>`
    }
    const timeTrack = uiLayer.querySelector<HTMLElement>('.time-track')!
    const remaining = snap.paused
      ? (snap.remainingMs ?? 0)
      : Math.max(0, (snap.closesAtMs ?? clock.now()) - clock.now())
    if (!recall && studioDuration[tutorial]) {
      const body = uiLayer.querySelector<HTMLElement>('.tutorial')!
      if (!body.querySelector('.studio-tutorial')) {
        const studio = document.createElement('div')
        studio.className = 'studio-tutorial'
        studio.append(...body.childNodes)
        studio.insertAdjacentHTML('beforeend', '<div class="lesson-cue" role="status"><span>Come si gioca?</span><span>Ora iniziamo il gioco</span><strong>Inizio gioco</strong></div>')
        body.append(studio)
      }
      syncStudioCue(snap)
      const elapsed=Math.max(0,studioDuration[tutorial]! - remaining)
      for (const animation of body.getAnimations({subtree:true})) {
        if (animation instanceof CSSAnimation && animation.animationName.startsWith('tuto-')) {
          animation.currentTime=elapsed
          if(snap.paused) animation.pause()
          else animation.play()
        }
      }
    }
    if (example) priceExample(uiLayer.querySelector<HTMLElement>('.tutorial')!, exampleTime(snap), snap.paused, '')
    if (tutorial === 'higher' && !recall) {
      const elapsed = exampleTime(snap)
      const demo = uiLayer.querySelector<HTMLElement>('.tuto-higher')!
      syncHigherLesson(demo, elapsed)
      for (const animation of demo.getAnimations({subtree: true})) {
        if (animation instanceof CSSAnimation && animation.animationName.startsWith('lessonBay')) {
          animation.currentTime = elapsed
          if (snap.paused) animation.pause()
          else animation.play()
        }
      }
    }
    const total = example ? PRICE_EXAMPLE_MS : tutorial === 'higher' && !recall ? HIGHER_INTRO_DURATION_MS : !recall && studioDuration[tutorial] ? studioDuration[tutorial]! : Math.max(Number(timeTrack.dataset.total ?? 0), remaining, 1)
    timeTrack.dataset.total = String(total)
    timeTrack.style.setProperty('--time-left', String(remaining / total))
    uiLayer.querySelector('.tv-timer-ring')!.textContent = String(secs ?? '–')
    uiLayer.querySelector('.lesson-overlay')!.innerHTML =
      (snap.paused ? '<div class="tv-pause-banner" role="status">IN PAUSA</div>' : '') + renderQrOverlay(snap)
    uiLayer.classList.toggle('lesson-paused', snap.paused)
  } else if (snap.phase === 'standings' || snap.phase === 'end') {
    const scores = renderStandingsOrEnd(snap)
    const stamp = [snap.sessionId, snap.roundId, snap.phase].join('/')
    const replay = uiLayer.querySelector<HTMLElement>('.chart')?.dataset.stamp === stamp
    // Clock and presence updates must not replay entrances or cancel a celebration.
    const scoreBody = scores.replace(/(tv-timer-ring tabular">)[^<]*/, '$1')
    if (!replay || scoreBody !== lastScoreMarkup) {
      uiLayer.innerHTML = scores
      lastScoreMarkup = scoreBody
      const chart = uiLayer.querySelector<HTMLElement>('.chart')!
      chart.dataset.stamp = stamp
      if (!replay && snap.phase==='standings' && !snap.paused &&
        frame.dataset.motion==='normal' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const entries=Array.from(chart.querySelectorAll<HTMLElement>('.entry'))
        const positions=entries.map(e=>[e.offsetLeft,e.offsetTop] as const)
        const reorder=entries.length===sourceOrder.length && entries.every(e=>Number(e.dataset.from)>=0)
        const start=performance.now()
        const count=(now:number)=>{
          if (!chart.isConnected) return
          const t=Math.max(0,Math.min(1,(now-start-140)/700))
          entries.forEach(e=>{
            const total=Number(e.dataset.total)
            const label=e.querySelector('strong')
            if(label) label.textContent=String(total-Math.round(Number(e.dataset.delta)*(1-t)**2))+' pt'
          })
          if(t<1) requestAnimationFrame(count)
        }
        requestAnimationFrame(count)
        if(reorder) entries.forEach((e,i)=>{
          const a=positions[Number(e.dataset.from)]!, b=positions[i]!
          if(a===b)return
          e.animate([{transform:'translate('+(a[0]-b[0])+'px,'+(a[1]-b[1])+'px)'},{transform:'none'}],
            {delay:850,duration:620,fill:'backwards',easing:'cubic-bezier(.22,.8,.25,1)'})
        })
      }
      if (replay) {
        chart.classList.add('still-chart')
        uiLayer.querySelector('.streamers')?.remove()
      }
    }
  } else {
    const stable = [
      snap.sessionId,
      snap.roundId,
      snap.stepId,
      snap.phase,
      snap.stepName,
      snap.questionIndex,
    ].join('/')
    const old = uiLayer.querySelector<HTMLElement>('.tv-game-stage')
    const next = document.createElement('template')
    next.innerHTML = renderGame(snap)
    const stage = next.content.querySelector<HTMLElement>('.tv-game-stage')!
    stage.dataset.key = stable
    // Compare the template, not the live markup modified by animations and WebGL.
    const markup = stage.innerHTML
    const sameSet = old && previousSet === uiLayer.dataset.show
    const keepStage =
      sameSet &&
      old.dataset.key === stable &&
      (markup === lastStageMarkup ||
        snap.phase === 'draw' ||
        (snap.phase === 'open' && snap.game === 'cups') ||
        (snap.phase === 'open' && snap.game === 'cards' && snap.stepName === 'spin'))
    if (sameSet) {
      if (!keepStage) old.replaceWith(stage)
      // Do not detach the active animation on peer messages or clock updates.
      for (const selector of ['.tv-header', '.tv-footer']) {
        uiLayer.querySelector(selector)?.replaceWith(next.content.querySelector(selector)!)
      }
      uiLayer.querySelectorAll('.tv-pause-banner,.tv-qr-overlay').forEach((el) => el.remove())
      uiLayer.prepend(...next.content.querySelectorAll('.tv-pause-banner,.tv-qr-overlay'))
    } else {
      uiLayer.replaceChildren(next.content)
    }
    if (snap.game === 'roll') syncAlbum(snap)
    if (!keepStage) {
      if (snap.game === 'sketch' && !snap.paused && old?.dataset.key !== stable) {
        const line = stage.querySelector<SVGPolylineElement>('.sketch-board-svg polyline:last-child')
        if (line && (snap.stepName === 'draw' || snap.stepName === 'discuss') && snap.phase === 'open')
          line.classList.add('trace-ink')
      }
      // Only animate on phase entry. Rejoining players and the QR toggle must not replay the verdict.
      if (snap.game === 'higher' && !snap.paused && old?.dataset.key !== stable)
        stage.classList.add('bay-enter')
      lastStageMarkup = markup
      if (freshDraw && !snap.paused) {
        const ms = (snap.closesAtMs ?? clock.now()) - clock.now()
        if (ms > 1900) stage.classList.add('cue-draw')
      }
    }
  }
  if (snap?.phase === 'awards') cueAward(snap)
  if (origin !== uiLayer.dataset.surface) navigate(uiLayer, origin, emblem)
  if (keep && !focus?.isConnected) {
    const key = JSON.stringify(keep)
    const replacement = [...uiLayer.querySelectorAll<HTMLElement>('button,input,select')].find(
      (el) => JSON.stringify(el.dataset) === key,
    )
    replacement?.focus({ preventScroll: true })
  }
  renderDevBar()
  syncCupsAnimation(snap, uiLayer, clock)
}

uiLayer.addEventListener('click', (ev) => {
  const target = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!target) return
  const action = target.dataset.action
  const unlocked = tvAudio.unlocked
  tvAudio.unlock()
  if (action === 'music') {
    menuMuted = unlocked && !menuMuted && volumes().music > 0
    if (!menuMuted && !volumes().music) {
      settingsReturnScreen = localScreen === 'piazza' ? 'piazza' : 'home'
      settingsDraft = structuredClone(hostInfo?.settings ?? defaultSettingsFallback())
      settingsTab = 'audio'
      localScreen = 'settings'
    }
    render()
    uiLayer.querySelector<HTMLElement>('[data-action=music]')?.focus()
    return
  }
  syncMix()
  if (action !== 'test-audio')
    tvAudio.music?.play(
      ['back-home', 'settings-cancel', 'leave-to-home'].includes(action ?? '') ? 'back' : 'choose',
    )
  if (target.matches('.tile')) rememberTile(target)
  if (action === 'open-guide') {
    localScreen = 'guide'
    render()
    uiLayer.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
  } else if (action === 'lesson') {
    selectedLesson = target.dataset.id as LessonId
    render()
    uiLayer.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
  } else if (action === 'start-party') {
    const s = hostInfo?.settings ?? defaultSettingsFallback()
    const availableIds = new Set((hostInfo?.availableGames ?? []).map((g) => g.id))
    const enabledSet = new Set(s.party.enabledGames ?? ALL_PARTY_GAMES)
    const partyGames = ALL_PARTY_GAMES.filter(
      (id) => enabledSet.has(id) && (!hostInfo || availableIds.has(id)),
    )
    if (!partyGames.some(g => g !== 'cups')) {
      uiError = 'Seleziona almeno un gioco in Impostazioni.'
      render()
      return
    }
    void sendSessionRequest({
      action: 'start',
      mode: { kind: 'party' },
      partyGames,
      partyLength: s.party.partyLength ?? 'short',
      intermezzo: s.party.intermezzo,
      comebackBonus: s.party.comebackBonus,
      enableFinale: true,
      questionCount: s.party.questionsPerRound ?? 4,
    })
  } else if (action === 'test-audio') {
    tvAudio.playTestChime(settingsDraft?.audio.quiz ?? hostInfo?.settings?.audio?.quiz ?? 80, render)
  } else if (action === 'open-settings') {
    settingsReturnScreen = localScreen === 'piazza' ? 'piazza' : 'home'
    settingsDraft = structuredClone(hostInfo?.settings ?? defaultSettingsFallback())
    settingsTab = 'audio'
    localScreen = 'settings'
    render()
    uiLayer.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
  } else if (action === 'settings-tab') {
    tvAudio.stopTests()
    settingsTab = (target.dataset.tab as SettingsTab) ?? 'audio'
    render()
    uiLayer.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
  } else if (action === 'settings-reset') {
    previousMenu = ''
    const current = settingsDraft
    settingsDraft = defaultSettingsFallback()
    if (current) {
      settingsDraft.party.jokes = current.party.jokes
    }
    render()
  } else if (action === 'settings-cancel') {
    settingsDraft = null
    localScreen = settingsReturnScreen
    uiError = null
    render()
    uiLayer.querySelector<HTMLElement>('[data-action="open-settings"]')?.focus()
  } else if (action === 'settings-apply') {
    void saveSettingsDraft()
  } else if (action === 'toggle-fullscreen') {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.()
    else void document.exitFullscreen?.()
  } else if (action === 'open-piazza') {
    localScreen = 'piazza'
    render()
    uiLayer.querySelector<HTMLElement>('[data-action="start-single"]')?.focus()
  } else if (action === 'open-saved') {
    editingSavedId = null
    confirmDeleteSavedId = null
    confirmClearSaved = false
    uiError = null
    localScreen = 'saved'
    void fetchHostInfo()
  } else if (action === 'start-rename-session') {
    editingSavedId = target.dataset.sessionId ?? null
    editingSavedDraft = target.dataset.currentLabel ?? ''
    confirmDeleteSavedId = null
    confirmClearSaved = false
    render()
    const input = uiLayer.querySelector<HTMLInputElement>('[data-saved-rename-input]')
    input?.focus()
    input?.select()
  } else if (action === 'cancel-rename-session') {
    editingSavedId = null
    editingSavedDraft = ''
    render()
  } else if (action === 'save-rename-session') {
    const sessionId = target.dataset.sessionId
    if (sessionId) {
      const label = editingSavedDraft.trim()
      editingSavedId = null
      editingSavedDraft = ''
      void sendSessionRequest({ action: 'renameSession', sessionId, label })
    }
  } else if (action === 'ask-delete-session') {
    confirmDeleteSavedId = target.dataset.sessionId ?? null
    editingSavedId = null
    confirmClearSaved = false
    render()
  } else if (action === 'cancel-delete-session') {
    confirmDeleteSavedId = null
    render()
  } else if (action === 'confirm-delete-session') {
    const sessionId = target.dataset.sessionId
    confirmDeleteSavedId = null
    if (sessionId) void sendSessionRequest({ action: 'deleteSession', sessionId })
  } else if (action === 'ask-clear-saved') {
    confirmClearSaved = true
    confirmDeleteSavedId = null
    editingSavedId = null
    render()
  } else if (action === 'cancel-clear-saved') {
    confirmClearSaved = false
    render()
  } else if (action === 'confirm-clear-saved') {
    confirmClearSaved = false
    void sendSessionRequest({ action: 'clearSavedSessions' })
  } else if (action === 'back-home') {
    const origin =
      localScreen === 'guide' ? 'open-guide' : localScreen === 'saved' ? 'open-saved' : 'open-piazza'
    editingSavedId = null
    confirmDeleteSavedId = null
    confirmClearSaved = false
    localScreen = 'home'
    render()
    uiLayer.querySelector<HTMLElement>(`[data-action="${origin}"]`)?.focus()
  } else if (action === 'lucky') {
    if (busyAction || localScreen !== 'piazza') return
    const pool = (hostInfo?.availableGames ?? []).filter(g => g.id !== 'cups')
    const game = pool[Math.floor(Math.random() * pool.length)]
    if (game && pool.length > 1) void sendSessionRequest({ action: 'start', mode: { kind: 'single', game: game.id }, questionCount: 1 })
  } else if (action === 'start-single') {
    const game = target.dataset.game ?? 'price'
    void sendSessionRequest({ action: 'start', mode: { kind: 'single', game }, questionCount: 1 })
  } else if (action === 'resume-party') {
    const sessionId = target.dataset.sessionId
    if (sessionId) void sendSessionRequest({ action: 'resumeSession', sessionId })
  } else if (action === 'rematch') {
    const sessionId = target.dataset.sessionId
    if (sessionId) void sendSessionRequest({ action: 'rematch', sessionId })
  } else if (action === 'end-to-piazza') {
    const sessionId = target.dataset.sessionId
    if (!sessionId || !confirm('Tornare alla Piazza? Le foto della partita conclusa verranno eliminate.')) return
    void sendSessionRequest({ action:'returnToLobby',sessionId }).then(ok=>{
      if(!ok)return
      localScreen='piazza'
      liveSnapshot=null
      render()
    })
  } else if (action === 'end-to-home' || action === 'leave-to-home') {
    if (
      !confirm(
        action === 'end-to-home'
          ? 'Tornare alla Home ed eliminare le foto della partita?'
          : 'Chiudere la sala e tornare alla Home?',
      )
    )
      return
    const sessionId = target.dataset.sessionId ?? liveSnapshot?.sessionId
    if (sessionId) {
      void sendSessionRequest({
        action: 'returnToLobby',
        sessionId,
        purgeMedia: action === 'end-to-home',
      }).then((ok) => {
        if (!ok) return
        localScreen = 'home'
        liveSnapshot = null
        render()
      })
    } else {
      localScreen = 'home'
      liveSnapshot = null
      render()
    }
  }
})

uiLayer.addEventListener('input', (ev) => {
  previousMenu = ''
  const target = ev.target as HTMLInputElement | HTMLSelectElement
  if (target.dataset.savedRenameInput) {
    editingSavedDraft = target.value
    return
  }
  if (target.dataset.toggleGame && settingsDraft) {
    const gid = target.dataset.toggleGame as PlayableId
    const current = new Set<PlayableId>(settingsDraft.party.enabledGames ?? ALL_PARTY_GAMES)
    const checked = (target as HTMLInputElement).checked
    if (checked) current.add(gid)
    else if (current.size > 1) current.delete(gid)
    settingsDraft.party.enabledGames = ALL_PARTY_GAMES.filter((id) => current.has(id))
    ;(target as HTMLInputElement).checked = current.has(gid)
    target.closest('label')?.classList.toggle('on', current.has(gid))
    return
  }
  const key = target.dataset.set
  if (!key || !settingsDraft) return
  const [group, field] = key.split('.')
  if (group === 'audio' && field) {
    ;(settingsDraft.audio as Record<string, number>)[field] = Number(target.value)
    syncMix()
    if (field === 'quiz') tvAudio.stopTests()
    const value = target.nextElementSibling
    if (value) value.textContent = target.value + '%'
  } else if (group === 'screen' && field === 'quality') {
    settingsDraft.screen.quality = target.value as BottoSettingsDto['screen']['quality']
  } else if (group === 'screen' && field === 'reducedMotion') {
    settingsDraft.screen.reducedMotion = (target as HTMLInputElement).checked
    canvasEl.closest<HTMLElement>('.tv-frame')!.dataset.motion = settingsDraft.screen.reducedMotion
      ? 'still'
      : 'normal'
  } else if (group === 'party' && field === 'intermezzo') {
    settingsDraft.party.intermezzo = target.value as BottoSettingsDto['party']['intermezzo']
  } else if (group === 'party' && field === 'comebackBonus') {
    settingsDraft.party.comebackBonus = (target as HTMLInputElement).checked
  } else if (group === 'party' && field === 'questionsPerRound') {
    settingsDraft.party.questionsPerRound = Number(target.value)
  } else if (group === 'party' && field === 'partyLength') {
    settingsDraft.party.partyLength = target.value as 'short' | 'hour'
  }
})

document.addEventListener('keydown', (ev) => {
  if (
    ev.key.toLowerCase() === 'q' &&
    !ev.repeat &&
    !ev.ctrlKey &&
    !ev.altKey &&
    !ev.metaKey &&
    !document.activeElement?.matches('input,textarea,select,[contenteditable]')
  ) {
    const snap = activeSnapshot()
    if (snap && snap.phase !== 'lobby' && snap.qrSvg) {
      qrOverride = !qrVisible(snap)
      render()
    }
    return
  }
  if (ev.key === 'Enter' && document.activeElement?.matches('[data-saved-rename-input]')) {
    ev.preventDefault()
    uiLayer.querySelector<HTMLButtonElement>('[data-action="save-rename-session"]')?.click()
    return
  }
  if (ev.key === 'Escape' && !activeSnapshot()) {
    if (editingSavedId) {
      editingSavedId = null
      editingSavedDraft = ''
      render()
      return
    }
    const back = localScreen === 'settings' ? 'settings-cancel' : 'back-home'
    uiLayer.querySelector<HTMLButtonElement>(`[data-action="${back}"]`)?.click()
    return
  }
  const active = document.activeElement
  if (!ev.key.startsWith('Arrow') || active?.matches('select,input[type=range],input[type=text]')) return
  const controls = [
    ...uiLayer.querySelectorAll<HTMLElement>('button:enabled,input:enabled,select:enabled'),
  ].filter((el) => el.offsetWidth)
  if (!controls.length) return
  ev.preventDefault()
  const rect = (el: Element) => {
    const r = el.getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2] as const
  }
  if (!active || !controls.includes(active as HTMLElement)) {
    controls[0]?.focus()
    return
  }
  const [x, y] = rect(active)
  const hor = ['ArrowLeft', 'ArrowRight'].includes(ev.key)
  const dir = ['ArrowLeft', 'ArrowUp'].includes(ev.key) ? -1 : 1
  let best = Infinity,
    next: HTMLElement | undefined
  for (const el of controls) {
    const [a, b] = rect(el)
    const step = dir * (hor ? a - x : b - y)
    const cost = step + Math.abs(hor ? b - y : a - x) * 2.5
    if (step > 3 && cost < best) {
      best = cost
      next = el
    }
  }
  next?.focus()
})

devSlot.addEventListener('click', (ev) => {
  const target = (ev.target as HTMLElement).closest<HTMLElement>('button')
  if (!target) return
  if (target.dataset.devPhase) {
    const phase = target.dataset.devPhase
    window.__BOTTO_TV_DEV__?.jumpToPhase(phase === 'live' ? null : phase)
  } else if (target.dataset.devToggleScene) {
    window.__BOTTO_TV_DEV__?.setSceneEnabled(!sceneEnabled)
  }
})

window.__BOTTO_TV_DEV__ = {
  async mountScene(scene: TvScene | null): Promise<void> {
    if (!sceneHost) return
    sceneEnabled = scene !== null
    await sceneHost.mount(scene)
    renderDevBar()
  },
  setSceneEnabled(enabled: boolean): void {
    sceneEnabled = enabled
    sceneHost?.setEnabled(enabled, createPriceScene)
    renderDevBar()
  },
  getFixtures(): Record<string, TvSnapshot> {
    return createPriceDevFixtures(hostInfo?.lanUrl ?? window.location.origin)
  },
  jumpToPhase(phase: string | null): void {
    if (!phase) {
      devOverrideSnapshot = null
    } else {
      const fixtures = createPriceDevFixtures(hostInfo?.lanUrl ?? window.location.origin)
      devOverrideSnapshot = fixtures[phase] ?? null
    }
    render()
  },
  getCurrentSnapshot(): TvSnapshot | null {
    return activeSnapshot()
  },
}

uiLayer.addEventListener('change', (ev) => {
  if ((ev.target as HTMLElement).dataset.set === 'audio.fx') tvAudio.music?.play('score')
})
// A TV refreshed mid-session needs a gesture even when the screen contains no buttons.
function wake() {
  if (!activeSnapshot()) return
  tvAudio.unlock()
  syncMix()
}
document.addEventListener('pointerdown', wake)
document.addEventListener('keydown', wake)
socket.on('disconnect', () => tvAudio.disconnect())
socket.on('connect', () => {
  tvAudio.reconnect()
  socket.emit('tv:subscribe')
  void fetchHostInfo()
})

socket.on('snapshot', (snap: TvSnapshot | null) => {
  if (snap) clock.update(snap.serverNowMs)
  if (!snap && liveSnapshot) localScreen = 'home'
  liveSnapshot = snap
  if (!snap) void fetchHostInfo()
  render()
})

socket.on('session:changed', () => {
  socket.emit('resync', { role: 'tv' })
  void fetchHostInfo()
})

socket.on('tv:testAudio', () => {
  tvAudio.playTestChime(hostInfo?.settings?.audio?.quiz ?? 80, render)
})

setInterval(() => {
  const snap = activeSnapshot()
  if (snap && !snap.paused && snap.closesAtMs !== null) {
    if (snap.phase === 'intro' && snap.game === 'price' && snap.introVariant === 'first') {
      const elapsed = exampleTime(snap)
      updateExample(uiLayer, elapsed)
      // Warm up the real set behind the final caption, after the voice has finished.
      if (elapsed >= 9000 && canvasEl.style.display === 'none') sceneHost?.sync(snap)
    }
    if (snap.phase === 'intro' && studioDuration[snap.game ?? '']) syncStudioCue(snap)
    if (snap.game === 'roll') syncAlbum(snap)
    if (snap.phase === 'awards') cueAward(snap)
    const demo = uiLayer.querySelector<HTMLElement>('.tutorial .tuto-higher')
    if (demo) {
      const elapsed = exampleTime(snap)
      syncHigherLesson(demo, elapsed)
    }
    const ring = uiLayer.querySelector('.tv-timer-ring')
    if (ring) {
      const secs = clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs)
      if (snap.phase === 'intro') {
        const bar = uiLayer.querySelector<HTMLElement>('.time-track')
        if (bar)
          bar.style.setProperty(
            '--time-left',
            String(Math.max(0, snap.closesAtMs - clock.now()) / Number(bar.dataset.total || 1)),
          )
      }
      ring.textContent = secs !== null ? String(secs) : '–'
      ring.classList.toggle('urgent', secs !== null && secs <= 5 && snap.phase === 'open')
    }
  }
}, 250)

void fetchHostInfo()
render()
