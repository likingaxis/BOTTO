import './touch.css'
import './belvedere.css'
import '../shared/styles/handset.css'
import { sameInteraction } from './interaction.js'
import { GAME_ICONS } from '../tv/copy.js'
import { estimate, priceHint, priceMessage } from './price.js'
import type {
  ClaimErrorResponse,
  GameId,
  JoinErrorResponse,
  JoinResponse,
  OutcomePeerInfo,
  PairErrorResponse,
  PairResponse,
  PlayerPersonalOutcome,
  Receipt,
  RoomProfileInfo,
  RoomProfilesResponse,
  Snapshot,
} from '../../shared/contracts.js'
import { formatCentsEur, parseEuroInputToCents } from '../../games/price/public.js'
const chestBlue = new URL('../tv/scenery/chest-1.webp',import.meta.url).href
const chestRed = new URL('../tv/scenery/chest-2.webp',import.meta.url).href
const chestGreen = new URL('../tv/scenery/chest-3.webp',import.meta.url).href
import { BAND_META } from '../../games/intermezzo/public.js'
import { HUES_COL_LABELS, HUES_ROW_LABELS } from '../../games/hues/public.js'
import { face, getAvatar, PROVISIONAL_AVATARS } from '../shared/avatars.js'
import { colors, playerInk } from '../../shared/controller.js'
import './controller.css'
import { createRegiaLiveState, handleRegiaLiveClick, renderRegiaLivePanels } from '../shared/regia-ui.js'
import { createClientSocket, escapeHtml, makeCommandId, ServerClockSync } from '../shared/socket.js'

type PlayerSnapshot = Extract<Snapshot, { role: 'player' }>
type AdminSnapshot = Extract<Snapshot, { role: 'admin' }>

const STORAGE_PROFILE_KEY = 'botto.phone.profile.v1'
const STORAGE_ADMIN_TOKEN_KEY = 'botto.admin.token.v1'
const STORAGE_DRAFT_KEY = 'botto.phone.draft.v1'

interface StoredProfile {
  name: string
  avatarId: string
  selfieUrl: string | null
  resumeToken: string
  playerId: string
  sessionId: string
}

const appRoot = document.getElementById('app')!
const socket = createClientSocket()
const clock = new ServerClockSync()

let storedProfile: StoredProfile | null = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY)
    return raw ? (JSON.parse(raw) as StoredProfile) : null
  } catch {
    return null
  }
})()

let adminToken: string | null = sessionStorage.getItem(STORAGE_ADMIN_TOKEN_KEY)
let playerSnapshot: PlayerSnapshot | null = null
let adminSnapshot: AdminSnapshot | null = null
let connected = false
let joining = false
let pendingSessionRejoin = false
let joinError: string | null = null
let selectedColor = Number(localStorage.getItem('botto-ink') ?? 0)
if (!Number.isInteger(selectedColor) || !colors[selectedColor]) selectedColor = 0

function palette(active: number) {
  return `<div class="ink-select" role="group" aria-label="Il tuo colore">${colors.map(([name, ink], i) =>
    `<button type="button" aria-label="${name}" title="${name}" aria-pressed="${i === active}" data-ink="${i}" style="--ink:${ink}"></button>`
  ).join('')}</div>`
}
let selectedAvatar = storedProfile?.avatarId ?? PROVISIONAL_AVATARS[0]!.id
let selfieUrl: string | null = storedProfile?.selfieUrl ?? null
let selfieUploading = false
let selfieError: string | null = null
let checkInName = storedProfile?.name ?? ''
let rebindCodeInput = ''
let guestTakeDraft = ''
let guestTakeSentMsg: string | null = null
let roomProfiles: RoomProfileInfo[] = []
let showNewPlayerForm = false
let pendingTakeoverId: string | null = null
let takenOverNotice: string | null = null

let draftInput = sessionStorage.getItem(STORAGE_DRAFT_KEY) ?? ''
let percentDraft = 50
let rollPreviewUrl: string | null = null
let rollUploading = false
let rollUploadError: string | null = null
let sketchDraftPoints: { x: number; y: number }[] = []
let sketchDrawingPointerId: number | null = null
let waitingForClue = false
let selectedAgeBand: number | null = null
let pendingStepKey: string | null = null
let pendingCommandId: string | null = null
let sendingAnswer = false
let bayPick: { key: string; player: string; label: string } | null = null
let answerError: string | null = null

let drawerOpen = false
let confirmExitOpen = false
let pairCodeInput = ''
let pairError: string | null = null
const drawerRegiaState = createRegiaLiveState()

appRoot.innerHTML = `
  <div class="phone-wrap">
    <div id="phone-main"></div>
  </div>
  <div id="regia-drawer" class="drawer-backdrop hidden" role="dialog" aria-modal="true" aria-label="Regia privata"></div>
`

const phoneMain = document.getElementById('phone-main')!
const regiaDrawer = document.getElementById('regia-drawer')!

function saveProfile(profile: StoredProfile): void {
  storedProfile = profile
  try {
    localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // Ignora
  }
}

function clearSavedProfileAndLeave(): void {
  const finalizeLocalReset = () => {
    storedProfile = null
    playerSnapshot = null
    confirmExitOpen = false
    joining = false
    joinError = null
    checkInName = ''
    selfieUrl = null
    selfieError = null
    selectedAvatar = PROVISIONAL_AVATARS[0]!.id
    saveDraft('')
    pendingStepKey = null
    pendingCommandId = null
    sendingAnswer = false
    answerError = null
    guestTakeDraft = ''
    guestTakeSentMsg = null
    showNewPlayerForm = false
    pendingTakeoverId = null
    takenOverNotice = null
    try {
      localStorage.removeItem(STORAGE_PROFILE_KEY)
      sessionStorage.removeItem(STORAGE_DRAFT_KEY)
      sessionStorage.removeItem('botto.draft.step')
    } catch {
      // Ignora
    }
    void fetchRoomProfiles()
    renderMain()
  }

  if (connected && playerSnapshot) {
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        finalizeLocalReset()
      }
    }, 1500)
    socket.emit('player:leave', () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      finalizeLocalReset()
    })
  } else {
    finalizeLocalReset()
  }
}

function saveDraft(val: string): void {
  draftInput = val
  try {
    sessionStorage.setItem(STORAGE_DRAFT_KEY, val)
    if (playerSnapshot) sessionStorage.setItem('botto.draft.step', stepKeyFor(playerSnapshot))
  } catch {
    // Ignora
  }
}

function stepKeyFor(snap: PlayerSnapshot): string {
  return `${snap.sessionId}:${snap.roundId ?? ''}:${snap.stepId ?? ''}`
}

async function uploadRollPhoto(file: File): Promise<void> {
  rollUploading = true
  rollUploadError = null
  renderMain()
  try {
    const bitmap = await createImageBitmap(file)
    const maxSide = 960
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
    const res = await fetch('/api/roll/photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    })
    const json = (await res.json()) as { ok: boolean; url?: string; message?: string }
    if (json.ok && json.url) {
      rollPreviewUrl = json.url
    } else {
      rollUploadError = json.message ?? 'Caricamento foto non riuscito.'
    }
  } catch {
    rollUploadError = 'Impossibile leggere questa immagine. Riprova con un’altra foto.'
  } finally {
    rollUploading = false
    renderMain()
  }
}

function submitYearAnswer(): void {
  const snap = playerSnapshot
  if (!snap || snap.prompt.kind !== 'year') return
  const parsed = Number.parseInt(draftInput.trim(), 10)
  if (!Number.isInteger(parsed) || parsed < snap.prompt.minYear || parsed > snap.prompt.maxYear) {
    answerError = `Inserisci un anno valido tra ${snap.prompt.minYear} e ${snap.prompt.maxYear}.`
    renderMain()
    return
  }
  emitAnswerPayload('year', { year: parsed })
}

function submitFramesAnswer(): void {
  const snap = playerSnapshot
  if (!snap || snap.prompt.kind !== 'framesGuess') return
  const clean = draftInput.trim()
  if (!clean) {
    answerError = 'Scrivi un titolo prima di inviare.'
    renderMain()
    return
  }
  emitAnswerPayload('frames', { title: clean, step: snap.prompt.stepName }, true)
}

async function cropAndUploadSelfie(file: File): Promise<void> {
  selfieUploading = true
  selfieError = null
  renderMain()
  try {
    const bitmap = await createImageBitmap(file)
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    const minSide = Math.min(bitmap.width, bitmap.height)
    const sx = (bitmap.width - minSide) / 2
    const sy = (bitmap.height - minSide) / 2
    ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size)
    bitmap.close()

    // Ricodifica pulita JPEG 512x512 (rimuove metadati EXIF e resta ampiamente sotto 1 MB)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
    const res = await fetch('/api/selfie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    })
    const json = (await res.json()) as { ok: boolean; url?: string; message?: string }
    if (json.ok && json.url) {
      selfieUrl = json.url
    } else {
      selfieError = json.message ?? 'Upload selfie non riuscito, useremo la faccina.'
    }
  } catch {
    selfieError = 'Impossibile elaborare la foto: puoi usare una faccina qui sotto.'
  } finally {
    selfieUploading = false
    renderMain()
  }
}

async function submitGuestTake(): Promise<void> {
  const clean = guestTakeDraft.trim()
  if (clean.length < 6) {
    guestTakeSentMsg = 'Scrivi almeno 6 caratteri.'
    renderMain()
    return
  }
  try {
    const res = await fetch('/api/takes/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statement: clean }),
    })
    const json = (await res.json()) as { ok: boolean; message?: string }
    if (json.ok) {
      guestTakeDraft = ''
      guestTakeSentMsg = 'Hot Take anonimo inviato!'
    } else {
      guestTakeSentMsg = json.message ?? 'Invio non riuscito.'
    }
  } catch {
    guestTakeSentMsg = 'Errore di rete.'
  }
  renderMain()
}

async function fetchRoomProfiles(): Promise<void> {
  try {
    const res = await fetch('/api/room-profiles', { cache: 'no-store' })
    if (!res.ok) return
    const data = (await res.json()) as RoomProfilesResponse
    roomProfiles = data.active && Array.isArray(data.players) ? data.players : []
    if (pendingTakeoverId && !roomProfiles.some((p) => p.playerId === pendingTakeoverId)) {
      pendingTakeoverId = null
    }
    if (!playerSnapshot) renderMain()
  } catch {
    // Rete temporaneamente non raggiungibile
  }
}

function attemptClaim(playerId: string, confirmTakeover = false): void {
  if (joining || !connected) return
  joining = true
  joinError = null
  takenOverNotice = null
  renderMain()

  socket.emit(
    'claim',
    { playerId, confirmTakeover },
    (res: JoinResponse | ClaimErrorResponse) => {
      joining = false
      if (res.ok) {
        saveProfile({
          name: res.name,
          avatarId: res.avatarId,
          selfieUrl: res.selfieUrl,
          resumeToken: res.resumeToken,
          playerId: res.playerId,
          sessionId: res.sessionId,
        })
        checkInName = res.name
        selectedAvatar = res.avatarId
        selfieUrl = res.selfieUrl
        pendingTakeoverId = null
        showNewPlayerForm = false
        joinError = null
        if (adminToken) {
          socket.emit('pair', { code: '', adminToken }, () => {
            socket.emit('resync', { role: 'admin' })
          })
        }
      } else if (res.code === 'already_online') {
        pendingTakeoverId = playerId
        joinError = null
        void fetchRoomProfiles()
      } else {
        pendingTakeoverId = null
        joinError = res.message
        void fetchRoomProfiles()
      }
      renderMain()
    },
  )
}

function attemptRebind(code: string): void {
  if (joining || !code.trim()) return
  joining = true
  joinError = null
  renderMain()

  socket.emit('rebind', { code: code.trim() }, (res: JoinResponse | JoinErrorResponse) => {
    joining = false
    if (res.ok) {
      saveProfile({
        name: res.name,
        avatarId: res.avatarId,
        selfieUrl: res.selfieUrl,
        resumeToken: res.resumeToken,
        playerId: res.playerId,
        sessionId: res.sessionId,
      })
      checkInName = res.name
      selectedAvatar = res.avatarId
      selfieUrl = res.selfieUrl
      rebindCodeInput = ''
      joinError = null
    } else {
      joinError = res.message
    }
    renderMain()
  })
}

function toggleSpectator(nextSpectator: boolean): void {
  socket.emit('player:spectator', { spectator: nextSpectator }, () => {
    socket.emit('resync', { role: 'player' })
  })
}

function attemptJoin(name: string, avatarId: string, resumeToken?: string): void {
  if (joining) {
    pendingSessionRejoin = true
    return
  }
  joining = true
  pendingSessionRejoin = false
  joinError = null
  renderMain()

  socket.emit('join', { name, avatarId, selfieUrl, resumeToken, color: selectedColor }, (res: JoinResponse | JoinErrorResponse) => {
    joining = false
    if (res.ok) {
      saveProfile({
        name: res.name,
        avatarId: res.avatarId,
        selfieUrl: res.selfieUrl,
        resumeToken: res.resumeToken,
        playerId: res.playerId,
        sessionId: res.sessionId,
      })
      checkInName = res.name
      selectedAvatar = res.avatarId
      selfieUrl = res.selfieUrl
      joinError = null
      if (adminToken) {
        socket.emit('pair', { code: '', adminToken }, () => {
          socket.emit('resync', { role: 'admin' })
        })
      }
    } else {
      joinError = res.message
    }
    renderMain()
    if (pendingSessionRejoin && storedProfile) {
      pendingSessionRejoin = false
      attemptJoin(storedProfile.name, storedProfile.avatarId, storedProfile.resumeToken)
    }
  })
}

function emitAnswerPayload(game: GameId, payload: Record<string, unknown>, freshCommand = false): void {
  const snap = playerSnapshot
  if (!snap || snap.phase !== 'open' || snap.paused || sendingAnswer) return
  if (!snap.roundId || !snap.stepId) return

  const key = stepKeyFor(snap)
  if (freshCommand || pendingStepKey !== key || !pendingCommandId) {
    pendingStepKey = key
    pendingCommandId = makeCommandId('ans')
  }

  sendingAnswer = true
  answerError = null
  renderMain()

  let settled = false
  const timeout = setTimeout(() => {
    if (!settled && playerSnapshot && stepKeyFor(playerSnapshot) === key) {
      settled = true
      sendingAnswer = false
      answerError = 'Conferma non ricevuta. Premi Riprova (stesso invio, nessun duplicato).'
      renderMain()
    }
  }, 4500)

  socket.emit(
    'answer',
    {
      kind: 'answer',
      game,
      sessionId: snap.sessionId,
      roundId: snap.roundId,
      stepId: snap.stepId,
      commandId: pendingCommandId,
      payload,
    },
    (receipt: Receipt) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      if (!playerSnapshot || stepKeyFor(playerSnapshot) !== key) return
      sendingAnswer = false
      if (receipt.ok) {
        answerError = null
        saveDraft('')
        if (game === 'song' && receipt.triesLeft !== undefined && receipt.triesLeft > 0) {
          // Tentativo errato in Indovina la canzone: permette nuovo tentativo con nuovo commandId
          pendingCommandId = null
          answerError = `Non è quello! Tentativi rimasti: ${receipt.triesLeft}.`
        }
      } else {
        const messages: Record<string, string> = {
          paused: 'Partita in pausa. Attendi la ripresa e riprova.',
          closed: 'Tempo scaduto: invio chiuso.',
          already_answered: 'Hai già inviato la risposta per questo passo.',
          invalid: 'Valore non valido o invio troppo ravvicinato.',
          stale: 'Domanda aggiornata, sincronizzo…',
          forbidden: 'Non abilitato a questa azione.',
        }
        answerError = messages[receipt.code] ?? 'Invio respinto.'
        if (receipt.code === 'stale') {
          socket.emit('resync', { role: 'player' })
        }
      }
      renderMain()
    },
  )
}

function submitEstimate(): void {
  const cents = parseEuroInputToCents(draftInput)
  if (cents === null) {
    answerError = 'Inserisci un importo valido in euro (es. 39,90 oppure 50).'
    renderMain()
    return
  }
  emitAnswerPayload('price', { cents })
}

function submitTextAnswer(): void {
  const snap = playerSnapshot
  if (!snap || !snap.game) return
  const clean = draftInput.trim()
  if (!clean) {
    answerError = 'Scrivi una risposta prima di confermare.'
    renderMain()
    return
  }
  if (snap.game === 'herd') {
    emitAnswerPayload('herd', { word: clean })
  } else if (snap.game === 'song') {
    emitAnswerPayload('song', { title: clean }, true)
  }
}

function submitButtonChoice(choiceId: string): void {
  const snap = playerSnapshot
  if (!snap || !snap.game) return
  if (snap.game === 'higher') {
    if (!sendingAnswer && snap.prompt.kind === 'buttons') {
      const choice = snap.prompt.choices.find(c => c.id === choiceId)
      if (choice) bayPick = { key: stepKeyFor(snap), player: snap.playerId, label: choice.label }
    }
    emitAnswerPayload('higher', { pick: choiceId })
  } else if (snap.game === 'takes') {
    emitAnswerPayload('takes', { vote: choiceId === 'yes' })
  } else if (snap.game === 'song') {
    if (choiceId === 'sing' || choiceId === 'pass') {
      emitAnswerPayload('song', { sing: choiceId === 'sing' })
    } else if (choiceId === 'finished') {
      emitAnswerPayload('song', { finished: true })
    } else if (choiceId === 'yes' || choiceId === 'no') {
      emitAnswerPayload('song', { good: choiceId === 'yes' })
    }
  } else if (snap.game === 'cups') {
    const slot = Number.parseInt(choiceId, 10)
    if (Number.isInteger(slot)) {
      emitAnswerPayload('cups', { slot })
    }
  }
}

function renderCheckIn(): string {
  const showWhoPicker = roomProfiles.length > 0 && !showNewPlayerForm
  const takeoverProfile = pendingTakeoverId
    ? roomProfiles.find((p) => p.playerId === pendingTakeoverId) ?? null
    : null

  const renderProfileAvatar = (p: RoomProfileInfo): string => {
    const av = getAvatar(p.avatarId)
    if (p.selfieUrl) {
      return `<img class="avatar-photo who-avatar" src="${escapeHtml(p.selfieUrl)}" alt="${escapeHtml(p.name)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge who-avatar" style="display:none;background:${av.bg}">${face(av)}</span>`
    }
    return `<span class="avatar-badge who-avatar" style="background:${av.bg}">${face(av)}</span>`
  }

  return `
    <div class="phone-header">
      <div class="brand-mark" style="font-size:26px;">BOTTO!</div>
      <button class="btn btn-ghost" data-open-drawer="1">Regia</button>
    </div>

    ${!connected ? `<div class="status-banner status-warn">Connessione al server locale…</div>` : ''}
    ${takenOverNotice ? `<div class="status-banner status-warn">${escapeHtml(takenOverNotice)}</div>` : ''}
    ${joinError ? `<div class="status-banner status-error">${escapeHtml(joinError)}</div>` : ''}

    ${
      showWhoPicker
        ? `
      <section class="piazza-phone-shell" data-theme="higher">
        <div class="piazza-hero-banner" style="--hero-img:url('/assets/icons/party/bay.webp')">
          <div class="higher-game-pill">
            <span>Chi gioca?</span>
          </div>
        </div>
        <div class="phone-card higher-card who-sheet">
          <div class="who-head">
            <h1>Chi gioca?</h1>
            <p>Rientra con un tocco oppure entra come nuovo giocatore.</p>
          </div>

          <button type="button" class="btn btn-primary who-new-btn" data-open-new-player="1" ${joining || !connected ? 'disabled' : ''}>
            + Nuovo giocatore
          </button>

          ${
            takeoverProfile
              ? `
            <div class="who-takeover-box" role="alertdialog" aria-label="Conferma spostamento profilo">
              <div class="who-takeover-title">«${escapeHtml(takeoverProfile.name)}» è già attivo su un altro telefono.</div>
              <div class="who-takeover-desc">Conferma per spostarlo qui: punti e selfie restano intatti.</div>
              <div class="who-takeover-actions">
                <button type="button" class="btn btn-ghost" data-cancel-takeover="1">Annulla</button>
                <button type="button" class="btn btn-primary" data-confirm-takeover="${escapeHtml(takeoverProfile.playerId)}" ${joining || !connected ? 'disabled' : ''}>
                  ${joining ? 'Spostamento…' : 'Sposta qui'}
                </button>
              </div>
            </div>
          `
              : ''
          }

          <div class="who-section-label">Oppure rientra con il tuo profilo</div>
          <div class="who-grid">
            ${roomProfiles
              .map(
                (p) => `
              <button
                type="button"
                class="who-profile-btn ${p.connected ? 'is-online' : 'is-offline'} ${pendingTakeoverId === p.playerId ? 'is-selected' : ''}"
                data-claim-profile="${escapeHtml(p.playerId)}"
                data-online="${p.connected ? '1' : '0'}"
                ${joining || !connected ? 'disabled' : ''}
              >
                ${renderProfileAvatar(p)}
                <span class="who-profile-name">${escapeHtml(p.name)}</span>
                <span class="who-profile-pts tabular">${p.points} pt</span>
                <span class="who-status-pill ${p.connected ? 'is-online' : 'is-offline'}">${p.connected ? 'Già online' : 'Offline · 1 tap'}</span>
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
      </section>
    `
        : `
      <div class="phone-card join-sheet">
        ${
          roomProfiles.length > 0
            ? `<button type="button" class="btn btn-ghost who-back-btn" data-back-who="1">← Torna a «Chi gioca?»</button>`
            : ''
        }
        <h1 style="margin:0; font-size:24px;">Entra nella sala</h1>

        <div>
          <label class="field-label" for="player-name-input">Il tuo nome</label>
          <input
            id="player-name-input"
            class="text-input"
            type="text"
            maxlength="28"
            placeholder="Es. Luca"
            value="${escapeHtml(checkInName)}"
            autocomplete="nickname"
          />
        </div>

        <div><span class="field-label">Il tuo colore</span>${palette(selectedColor)}</div>
        <div class="selfie-slot">
          <div style="display:flex; align-items:center; gap:10px;">
            ${selfieUrl ? `<img class="avatar-photo" src="${escapeHtml(selfieUrl)}" alt="Anteprima selfie" style="width:46px;height:46px;" />` : ''}
            <div>
              <div style="font-weight:900; font-size:15px;">Usa un selfie</div>
              <div style="font-size:12px; color:var(--ink-muted);">${selfieUploading ? 'Caricamento…' : selfieUrl ? 'Selfie pronto!' : 'Scatta o scegli una foto · facoltativo'}</div>
            </div>
          </div>
          <label class="btn btn-primary" style="min-height:40px; padding:8px 14px; font-size:14px;">
            ${selfieUrl ? 'Cambia' : 'Foto'}
            <input id="selfie-file-input" type="file" accept="image/*" capture="user" style="display:none;" />
          </label>
        </div>
        ${selfieError ? `<div class="status-banner status-warn">${escapeHtml(selfieError)}</div>` : ''}

        <div>
          <span class="field-label">Scegli una faccina</span>
          <div class="avatar-grid">
            ${PROVISIONAL_AVATARS.map(
              (av) => `
                <button
                  type="button"
                  class="avatar-btn ${selectedAvatar === av.id ? 'selected' : ''}"
                  aria-pressed="${selectedAvatar === av.id}" data-select-avatar="${av.id}"
                >
                  <span class="avatar-badge" style="background:${av.bg}">${face(av)}</span>
                  <span>${escapeHtml(av.label)}</span>
                </button>
              `,
            ).join('')}
          </div>
        </div>

        <button id="join-submit-btn" class="btn btn-primary" ${joining || !connected ? 'disabled' : ''}>
          ${joining ? 'Ingresso…' : 'Entra'}
        </button>
      </div>
    `
    }

    <details class="phone-card recovery"><summary>Hai un codice recupero a 4 cifre?</summary>
      <div style="font-size:13px; color:var(--ink-muted);">Chiedi alla Regia il codice recupero per riprendere i tuoi punti da un altro telefono.</div>
      <div style="display:flex; gap:8px;">
        <input id="rebind-code-input" class="text-input tabular" type="text" inputmode="numeric" maxlength="6" placeholder="Codice 4 cifre" value="${escapeHtml(rebindCodeInput)}" style="flex:1;" />
        <button id="rebind-submit-btn" class="btn btn-secondary" ${joining || !connected ? 'disabled' : ''}>Ricollega</button>
      </div>
    </details>
  `
}

const HIGHER_ARROW_UP_SVG = `<svg class="higher-arrow-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 23 12H16V22H8V12H1Z" fill="currentColor"/></svg>`
const HIGHER_ARROW_DOWN_SVG = `<svg class="higher-arrow-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 23 1 12H8V2H16V12H23Z" fill="currentColor"/></svg>`
const HIGHER_CHECK_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#18b97c"/><path d="M14.5 24.5 21 31l12.5-13" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const HIGHER_WRONG_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#f05a4f"/><path d="M16.5 16.5 31.5 31.5M31.5 16.5 16.5 31.5" fill="none" stroke="#ffffff" stroke-width="4.8" stroke-linecap="round"/></svg>`
const HIGHER_CLOCK_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="17" fill="#ffffff" stroke="#0d7fa1" stroke-width="3.6"/><rect x="19" y="5" width="10" height="4.5" rx="2.2" fill="#ffaf12" stroke="#0d7fa1" stroke-width="2"/><path d="M24 26V16.5M24 26l7 4" fill="none" stroke="#ef5948" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="26" r="2.4" fill="#0d7fa1"/></svg>`
const HIGHER_TV_WAIT_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="13" width="34" height="24" rx="7" fill="#00b4d8" stroke="#ffffff" stroke-width="2.5"/><rect x="11" y="17" width="26" height="16" rx="4" fill="#133452"/><path d="M18 8 24 13 30 8" fill="none" stroke="#52758a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="25" r="2.2" fill="#9bf2ff"/><circle cx="28" cy="25" r="2.2" fill="#9bf2ff"/></svg>`

function renderPeerAvatarHtml(peer: OutcomePeerInfo): string {
  const av = getAvatar(peer.avatarId)
  if (peer.selfieUrl) {
    return `<span class="higher-peer-avatar"><img class="avatar-photo" src="${escapeHtml(peer.selfieUrl)}" alt="${escapeHtml(peer.name)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge" style="display:none;background:${av.bg}">${face(av)}</span></span>`
  }
  return `<span class="higher-peer-avatar"><span class="avatar-badge" style="background:${av.bg}">${face(av)}</span></span>`
}

function isStudioGame(game: PlayerSnapshot['game']) {
  return ['roll','sketch','takes','herd','hues','song','year','frames','age','cups'].includes(game ?? '')
}

function renderHigherShell(
  snap: PlayerSnapshot,
  cardHtml: string,
  footerLeft: string,
): string {
  const channel = snap.game && (snap.game === 'price' || isStudioGame(snap.game)) ? snap.game : 'higher'
  const theme = PHONE_GAME_THEMES[channel]
  const stepBadge =
    snap.questionIndex && snap.questionTotal
      ? `<span class="higher-step-pill tabular">${snap.questionIndex} / ${snap.questionTotal}</span>`
      : ''
  return `
    <section class="higher-phone-shell" data-theme="${channel}">
      <div class="higher-bay-hero">
        <div class="higher-game-pill">
          <img src="${theme.icon}" alt="" />
          <span>${theme.title}</span>${stepBadge}
        </div>
      </div>
      <div class="phone-card higher-card">
        ${cardHtml}
      </div>
      ${footerLeft ? `<div class="higher-phone-footer"><span>${escapeHtml(footerLeft)}</span></div>` : ''}
    </section>
  `
}

function renderHigherOpenCard(snap: PlayerSnapshot, secs: number | null): string {
  const prompt = snap.prompt
  if (prompt.kind !== 'buttons') return ''
  const rawLines = (prompt.title ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const hasStructured = rawLines.length >= 3
  const metricKicker = hasStructured ? rawLines[0]! : 'Confronto'
  const subjectTitle = hasStructured ? rawLines[1]! : (rawLines[0] ?? 'Più alto o più basso?')
  const refQuestion = hasStructured ? rawLines[2]! : (rawLines[1] ?? 'Scegli la tua risposta')

  const highlightedRef = escapeHtml(refQuestion)
    .replace(/^Più alto o più basso di /i, 'Rispetto a ')
    .replace(/\?$/, '')
    .replace(/^(Rispetto a )(.+?)( \(.+\))$/, '$1<strong class="higher-ref-highlight">$2</strong>$3')

  const upChoice = prompt.choices.find((c) => c.id === 'higher') ?? prompt.choices[0]
  const downChoice = prompt.choices.find((c) => c.id === 'lower') ?? prompt.choices[1]

  const cardHtml = `
    <div class="higher-card-top">
      <span class="higher-metric-kicker">${escapeHtml(metricKicker)}</span>
      <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
    </div>
    <div class="higher-prompt-head">
      <h2 class="higher-subject-title">${escapeHtml(subjectTitle)}</h2>
      <p class="higher-ref-question">${highlightedRef}</p>
    </div>
    ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
    <div class="higher-choices">
      ${
        upChoice
          ? `<button type="button" class="btn higher-choice-btn is-up" data-choice-id="${escapeHtml(upChoice.id)}" ${sendingAnswer ? 'disabled' : ''}>
              ${HIGHER_ARROW_UP_SVG}
              <span>${escapeHtml(upChoice.label)}</span>
            </button>`
          : ''
      }
      ${
        downChoice
          ? `<button type="button" class="btn higher-choice-btn is-down" data-choice-id="${escapeHtml(downChoice.id)}" ${sendingAnswer ? 'disabled' : ''}>
              ${HIGHER_ARROW_DOWN_SVG}
              <span>${escapeHtml(downChoice.label)}</span>
            </button>`
          : ''
      }
    </div>
  `
  return renderHigherShell(snap, cardHtml, '')
}

function renderHigherOutcomeCard(snap: PlayerSnapshot, out: PlayerPersonalOutcome): string {
  const won = out.status === 'correct' || out.pointsDelta > 0
  const title = out.status === 'spectator' ? 'Guarda la TV' : !out.answered ? 'Tempo scaduto' : won ? 'Ci hai preso!' : 'Peccato!'
  const { correct, total } = out.groupResult ?? {}
  return renderHigherShell(snap, `<div class="higher-outcome-head bay-score" role="status">
    <div class="higher-outcome-badge ${won ? 'is-correct' : 'is-missed'}">${won ? '<img src="/assets/icons/party/star.webp" alt="">' : out.answered ? HIGHER_WRONG_SVG : HIGHER_CLOCK_SVG}</div>
    <h2 class="higher-outcome-title">${title}</h2>
    ${out.status === 'spectator' ? '' : `<div class="higher-points-pill tabular ${won ? 'is-win' : 'is-zero'}">${out.pointsDelta > 0 ? '+' : ''}${out.pointsDelta} punti</div>`}
    ${total ? `<p>${correct} su ${total} a segno</p>` : ''}
  </div>`, '')
}

const PHONE_GAME_THEMES: Record<
  GameId,
  { title: string; icon: string; hero: string }
> = {
  higher: { title: 'Alto o basso', icon: '/assets/icons/higher.svg', hero: '/assets/icons/party/bay.webp' },
  price: { title: 'Il prezzo giusto', icon: '/assets/icons/prezzo.svg', hero: new URL('../tv/scenery/store.webp', import.meta.url).href },
  takes: { title: 'Hot Take', icon: '/assets/icons/takes.svg', hero: '/assets/icons/party/diner.webp' },
  herd: { title: 'Mente alveare', icon: '/assets/icons/herd.svg', hero: '/assets/icons/party/farm.webp' },
  cups: { title: 'Bicchieri matti', icon: '/assets/icons/cups.svg', hero: '/assets/icons/party/beach.webp' },
  hues: { title: 'Sfumature', icon: '/assets/icons/hues.svg', hero: '/assets/icons/party/atelier.webp' },
  song: { title: 'Indovina la canzone', icon: '/assets/icons/song.svg', hero: '/assets/icons/party/disco.webp' },
  year: { title: 'Indovina l’anno', icon: '/assets/icons/year.svg', hero: '/assets/icons/party/bay.webp' },
  roll: { title: 'Sfida Rullino', icon: '/assets/icons/roll.svg', hero: '/assets/icons/party/diner.webp' },
  sketch: { title: 'Un tratto di troppo', icon: '/assets/icons/sketch.svg', hero: '/assets/icons/party/atelier.webp' },
  age: { title: 'Indovina l’età', icon: '/assets/icons/age.svg', hero: '/assets/icons/party/theatre.webp' },
  frames: { title: 'Fotogrammi', icon: '/assets/icons/frames.svg', hero: '/assets/icons/party/theatre.webp' },
  cards: { title: 'Intermezzo', icon: '/assets/icons/party/chest.webp', hero: '/assets/icons/party/carnival.webp' },
}

function stripLeadingEmoji(raw: string): string {
  return raw.replace(/^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s]+/u, '').trim()
}

function renderPiazzaGameShell(
  snap: PlayerSnapshot,
  cardHtml: string,
  footerLeft: string,
  override?: { title?: string; icon?: string; hero?: string; hideStep?: boolean },
): string {
  if (!override && isStudioGame(snap.game)) return renderHigherShell(snap,cardHtml,footerLeft)
  const theme = PHONE_GAME_THEMES[snap.game ?? 'higher']
  const title = override?.title ?? theme.title
  const icon = override?.icon ?? theme.icon
  const hero = override?.hero ?? theme.hero
  const showStep = !override?.hideStep && snap.game !== 'cards' && Boolean(snap.questionIndex && snap.questionTotal)
  const stepBadge = showStep
    ? `<span class="higher-step-pill tabular">${snap.questionIndex} / ${snap.questionTotal}</span>`
    : ''
  return `
    <section class="higher-phone-shell piazza-phone-shell" data-theme="${escapeHtml(snap.game ?? 'higher')}">
      <div class="higher-bay-hero piazza-hero-banner" style="--hero-img:url('${escapeHtml(hero)}')">
        <div class="higher-game-pill">
          <img src="${escapeHtml(icon)}" alt="" />
          <span>${escapeHtml(title)}</span>
        </div>
      </div>
      <div class="phone-card higher-card">
        ${cardHtml}
      </div>
      <div class="higher-phone-footer">
        <span>${escapeHtml(footerLeft)}</span>
        ${stepBadge}
      </div>
    </section>
  `
}

function renderPeersBlockHtml(
  peers: OutcomePeerInfo[],
  peersTotalCount: number,
  verbSingle: string,
  verbPlural: string,
): string {
  if (peers.length === 0) return ''
  const total = Math.max(peers.length, peersTotalCount)
  const shown = peers.slice(0, 2)
  const extra = Math.max(0, total - shown.length)
  const verb = total === 1 ? verbSingle : verbPlural
  let caption: string
  if (shown.length === 1 && extra === 0) {
    caption = `Anche <strong>${escapeHtml(shown[0]!.name)}</strong> ${verb}`
  } else if (shown.length === 2 && extra === 0) {
    caption = `Anche <strong>${escapeHtml(shown[0]!.name)}</strong> e <strong>${escapeHtml(shown[1]!.name)}</strong> ${verb}`
  } else {
    const lead = shown.map((p) => `<strong>${escapeHtml(p.name)}</strong>`).join(', ')
    caption =
      extra === 1
        ? `Anche ${lead} e <strong>1 altro</strong> ${verb}`
        : `Anche ${lead} e altri <strong>${extra}</strong> ${verb}`
  }
  return `
    <div class="higher-peers-block">
      <div class="higher-peers-avatars">
        ${shown.map(renderPeerAvatarHtml).join('')}
        ${extra > 0 ? `<span class="higher-peers-more tabular">+${extra}</span>` : ''}
      </div>
      <p class="higher-peers-caption">${caption}</p>
    </div>
  `
}

function renderGenericOutcomeCard(snap: PlayerSnapshot, out: PlayerPersonalOutcome): string {
  const status =
    out.status ??
    (!out.answered
      ? 'missed'
      : out.pointsDelta > 0
        ? out.fraction !== null && out.fraction < 0.8
          ? 'partial'
          : 'correct'
        : 'wrong')

  let badgeHtml: string
  let titleText: string
  let pointsHtml = ''

  if (status === 'correct') {
    badgeHtml = `<div class="higher-outcome-badge is-correct"><img src="/assets/icons/party/star.webp" alt="" /></div>`
    titleText = out.game === 'cards' ? 'Bonus conquistato!' : 'Ci hai preso!'
    pointsHtml = `<div class="higher-points-pill is-win tabular">+${out.pointsDelta} ${out.pointsDelta === 1 ? 'punto' : 'punti'}</div>`
  } else if (status === 'partial') {
    badgeHtml = `<div class="higher-outcome-badge is-correct"><img src="/assets/icons/party/star.webp" alt="" /></div>`
    titleText = 'Ottima mossa!'
    pointsHtml = `<div class="higher-points-pill is-win tabular">+${out.pointsDelta} ${out.pointsDelta === 1 ? 'punto' : 'punti'}</div>`
  } else if (status === 'wrong') {
    badgeHtml = `<div class="higher-outcome-badge is-wrong">${HIGHER_WRONG_SVG}</div>`
    titleText = out.game === 'cups' ? 'Bicchiere vuoto' : out.game === 'cards' ? 'Stavolta niente' : 'Stavolta no!'
    pointsHtml = `<div class="higher-points-pill is-zero tabular">0 punti</div>`
  } else if (status === 'missed') {
    badgeHtml = `<div class="higher-outcome-badge is-missed">${HIGHER_CLOCK_SVG}</div>`
    titleText = 'Tempo scaduto'
    pointsHtml = `<div class="higher-points-pill is-zero tabular">0 punti</div>`
  } else {
    badgeHtml = `<div class="higher-outcome-badge is-spectator">${HIGHER_TV_WAIT_SVG}</div>`
    titleText = snap.spectator ? 'Sei in pausa' : 'Turno già aperto'
  }

  const cleanSummary = stripLeadingEmoji(out.summary)
  const rows: { label: string; value: string; accent?: boolean }[] = []
  if (out.choiceLabel) rows.push({ label: 'La tua scelta', value: out.choiceLabel })
  if (out.solutionLabel) rows.push({ label: 'Verdetto', value: out.solutionLabel, accent: true })

  const detailHtml =
    rows.length > 0
      ? `<div class="higher-compare-box">
          ${rows
            .map(
              (r) => `<div class="higher-compare-row ${r.accent ? 'is-target is-up' : ''}">
                <span class="higher-compare-term">${escapeHtml(r.label)}</span>
                <strong class="higher-compare-val">${escapeHtml(r.value)}</strong>
              </div>`,
            )
            .join('')}
        </div>`
      : cleanSummary
        ? `<p class="higher-choice-recap">${escapeHtml(cleanSummary)}</p>`
        : ''

  // Privacy assoluta su Hot Take: mai compagni sul voto anonimo.
  const peersHtml =
    out.game !== 'takes' && (status === 'correct' || status === 'partial' || status === 'wrong')
      ? renderPeersBlockHtml(
          out.peers ?? [],
          out.peersTotalCount ?? 0,
          status === 'wrong' ? 'ha scelto così.' : 'ha fatto la stessa scelta.',
          status === 'wrong' ? 'hanno scelto così.' : 'hanno fatto la stessa scelta.',
        )
      : ''

  const footerText = snap.phase === 'standings' ? 'Classifica sulla TV' : 'Guarda la TV per il prossimo turno'
  const cardHtml = `
    ${snap.paused ? `<div class="status-banner status-warn" style="padding:8px 12px; font-size:13px; text-align:center;">Partita in pausa</div>` : ''}
    <div class="higher-outcome-head">
      ${badgeHtml}
      <h2 class="higher-outcome-title">${escapeHtml(titleText)}</h2>
      ${pointsHtml}
    </div>
    ${detailHtml}
    ${peersHtml}
  `
  return renderPiazzaGameShell(snap, cardHtml, footerText)
}

function renderFinalPodiumPhoneCard(snap: PlayerSnapshot): string {
  const av = getAvatar(snap.avatarId)
  const mySelfie = snap.selfieUrl ?? storedProfile?.selfieUrl ?? null
  const totalPlayers = snap.playerCount ?? 1
  const isWinner = snap.rank === 1
  const showTied = snap.tied && totalPlayers > 1
  const heading = isWinner
    ? showTied
      ? 'Primo posto a pari merito!'
      : 'Hai vinto la serata!'
    : `Classifica finale`

  const cardHtml = `
    <div class="final-phone-hero">
      <img class="final-phone-trophy" src="/assets/icons/party/${isWinner ? 'trophy' : 'star'}.webp" alt="" />
      <div class="final-phone-portrait">
        ${
          mySelfie
            ? `<img class="avatar-photo" src="${escapeHtml(mySelfie)}" alt="${escapeHtml(snap.playerName)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge" style="display:none;background:${av.bg}">${face(av)}</span>`
            : `<span class="avatar-badge" style="background:${av.bg}">${face(av)}</span>`
        }
      </div>
      <h2 class="higher-outcome-title">${escapeHtml(heading)}</h2>
      <div class="higher-points-pill ${isWinner ? 'is-win' : 'is-zero'} tabular">
        ${snap.rank}° posto${showTied ? ' (pari merito)' : ''} · ${snap.points} pt
      </div>
    </div>
  `
  return renderPiazzaGameShell(snap, cardHtml, 'Classifica completa sulla TV', {
    title: 'Classifica finale',
    icon: '/assets/icons/party/trophy.webp',
    hero: '/assets/icons/party/theatre.webp',
    hideStep: true,
  })
}

function renderActivePrompt(snap: PlayerSnapshot, secs: number | null): string {
  const prompt = snap.prompt

  if (prompt.kind === 'money') {
    return renderHigherShell(snap, estimate(draftInput, secs, answerError, sendingAnswer, Boolean(answerError && pendingCommandId)), '')
  }

  if (snap.game === 'higher' && prompt.kind === 'buttons') {
    return renderHigherOpenCard(snap, secs)
  }

  if (prompt.kind === 'buttons') {
    const isTakes = snap.game === 'takes'
    const isCups = snap.game === 'cups'
    const kicker = isTakes ? 'Voto anonimo' : isCups ? 'Tocca un numero' : 'Scegli'
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">${escapeHtml(kicker)}</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      ${prompt.title ? `<h2 class="higher-subject-title">${escapeHtml(prompt.title)}</h2>` : ''}
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <div class="${isCups ? 'cups-phone-grid' : 'higher-choices'}">
        ${prompt.choices
          .map(
            (c, idx) => `
          <button
            type="button"
            class="btn ${isCups ? 'btn-primary cups-choice-btn' : idx === 0 ? 'higher-choice-btn is-up' : 'higher-choice-btn is-down'}"
            data-choice-id="${escapeHtml(c.id)}"
            ${sendingAnswer ? 'disabled' : ''}
          >
            ${isCups ? `<i aria-hidden="true"></i><b aria-label="Bicchiere ${idx+1}">${idx+1}</b>` : isTakes ? `<i class="choice-disc" aria-hidden="true">${idx===0?'✓':'×'}</i>${idx===0?'Sì':'No'}` : escapeHtml(c.label)}
          </button>
        `,
          )
          .join('')}
      </div>
    `
    return renderPiazzaGameShell(
      snap,
      cardHtml,
      isTakes ? 'Il tuo voto resta segreto' : isCups ? 'Stesso ordine della TV' : 'Guarda la TV',
    )
  }

  if (prompt.kind === 'percent') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Passo 2 · Previsione</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">Che percentuale ha detto sì?</h2>
      <div class="percent-readout-big tabular" id="percent-readout">${percentDraft}%</div>
      <input aria-label="Percentuale di sì" id="percent-slider" style="--fill:${percentDraft}%" class="percent-slider" type="range" min="0" max="100" step="1" value="${percentDraft}" />
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <button type="button" class="btn higher-choice-btn is-up" id="percent-submit-btn" ${sendingAnswer ? 'disabled' : ''}>
        ${sendingAnswer ? 'Invio…' : 'Conferma previsione'}
      </button>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Trascina il cursore e conferma')
  }

  if (prompt.kind === 'text') {
    const kicker = snap.game === 'song' ? 'Scrivi il titolo' : prompt.title?.startsWith('Gemello') ? 'Forma una coppia' : 'La risposta più comune'
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">${escapeHtml(kicker)}</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">${escapeHtml((prompt.title ?? 'Scrivi la tua risposta').replace(/^(Gregge|Gemello \(coppia esatta\)) · /, ''))}</h2>
      <input aria-label="La tua risposta" enterkeyhint="send" id="text-answer-input" class="text-input" type="text" maxlength="${prompt.maxLength}" placeholder="${escapeHtml(prompt.placeholder ?? '')}" value="${escapeHtml(draftInput)}" autocomplete="off" />
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <button type="button" class="btn higher-choice-btn is-up" id="text-submit-btn" ${sendingAnswer ? 'disabled' : ''}>
        ${sendingAnswer ? 'Invio…' : 'Invia'}
      </button>
    `
    return renderPiazzaGameShell(
      snap,
      cardHtml,
      snap.game === 'song' ? 'Vince chi indovina per primo!' : 'Senza dirla ad alta voce',
    )
  }

  if (prompt.kind === 'cards') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Scegli una cassa</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">Quale cassa apri?</h2>
      <div class="chest-grid">
        ${[0, 1, 2]
          .map(
            (slot) => `
          <button type="button" class="chest-btn" data-chest-slot="${slot}" ${sendingAnswer ? 'disabled' : ''}>
            <img class="chest-icon-img" src="${[chestBlue,chestRed,chestGreen][slot]}" alt="" />
            <span aria-label="Cassa ${slot+1}">${slot+1}</span>
          </button>
        `,
          )
          .join('')}
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Ascolta i consigli della sala!', {
      title: 'Le tre casse',
      hero: '/assets/icons/party/beach.webp',
      icon: '/assets/icons/party/chest.webp',
      hideStep: true,
    })
  }

  if (prompt.kind === 'bandScratch') {
    const meta = BAND_META[prompt.symbol]
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Il tuo biglietto</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">${prompt.revealed ? 'Ecco la tua banda!' : 'Per chi farai il tifo?'}</h2>
      <div class="scratch-ticket ${prompt.revealed ? 'revealed' : ''}">
        ${
          prompt.revealed
            ? `
          <img src="/assets/icons/party/${prompt.symbol}.webp" class="my-fruit" alt="">
          <div style="font-size:24px; font-weight:900;">${escapeHtml(meta.label)}</div>
          <div style="font-size:14px; color:var(--ink-muted);">Tifa per ${prompt.symbol === 'lemon' ? 'i' : 'le'} ${escapeHtml(meta.plural.toLowerCase())}!</div>
        `
            : `
          <div class="foil" aria-hidden="true"><img src="/assets/icons/party/${prompt.symbol}.webp" alt=""><div class="scratch-panel"><b>?</b></div></div>
          <div style="font-weight:800;">Strofina qui o tocca Scopri</div>
          <button type="button" class="btn btn-primary" data-band-action="reveal" ${sendingAnswer ? 'disabled' : ''}>Scopri</button>
        `
        }
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Guarda le squadre sulla TV', {
      title: 'La slot delle bande',
      icon: prompt.revealed ? `/assets/icons/party/${prompt.symbol}.webp` : '/assets/icons/party/star.webp',
      hideStep: true,
    })
  }

  if (prompt.kind === 'bandSpin') {
    const meta = BAND_META[prompt.symbol]
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">${prompt.canSpin ? 'Tocca a te!' : snap.stepName==='spin' ? 'Rulli in movimento' : 'La tua banda'}</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <img src="/assets/icons/party/${prompt.symbol}.webp" class="my-fruit" alt="">
      <h2 class="higher-subject-title">Tifa per ${prompt.symbol === 'lemon' ? 'i' : 'le'} ${escapeHtml(meta.plural.toLowerCase())}!</h2>
      ${
        prompt.canSpin
          ? `<button type="button" class="btn btn-accent" data-band-action="spin" ${sendingAnswer ? 'disabled' : ''}>↓ Trascina o tocca per girare</button>`
          : `<p class="higher-choice-recap">Guarda i rulli sulla TV!</p>`
      }
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Due uguali +5 pt · Tris +10 pt', {
      title: 'La slot delle bande',
      icon: `/assets/icons/party/${prompt.symbol}.webp`,
      hideStep: true,
    })
  }

  if (prompt.kind === 'clue') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Sei il suggeritore!</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">Dai un indizio a voce</h2>
      <div class="hues-clue-swatch" style="background:${escapeHtml(prompt.swatch)};"></div>
      <p class="higher-choice-recap">Usa una o due parole, senza dire il colore.</p>
      <button type="button" class="btn higher-choice-btn is-up" data-hues-clue-ready="1" ${sendingAnswer ? 'disabled' : ''}>
        ${sendingAnswer ? 'Invio…' : 'Indizio dato!'}
      </button>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Solo tu vedi il colore segreto')
  }

  if (prompt.kind === 'grid') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Tocca una casella</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <div class="hues-grid" style="margin:0 auto;">
        <div></div>
        ${HUES_COL_LABELS.map((c) => `<div class="hues-axis">${c}</div>`).join('')}
        ${prompt.swatches
          .map(
            (rowArr, rIdx) => `
          <div class="hues-axis">${HUES_ROW_LABELS[rIdx]}</div>
          ${rowArr
            .map(
              (hex, cIdx) => `
            <button
              type="button"
              class="hues-cell"
              style="background:${hex};"
              data-hue-row="${rIdx}"
              data-hue-col="${cIdx}"
              aria-label="Casella ${HUES_COL_LABELS[cIdx]}${HUES_ROW_LABELS[rIdx]}"
              ${sendingAnswer ? 'disabled' : ''}
            ></button>
          `,
            )
            .join('')}
        `,
          )
          .join('')}
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Ascolta l’indizio e tocca il colore')
  }

  if (prompt.kind === 'year') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Stima l’anno</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">${escapeHtml(prompt.title ?? 'In che anno è successo?')}</h2>
      <div class="year-input-box">
        <input
          id="year-answer-input"
          class="text-input tabular year-digits-input"
          type="text"
          inputmode="numeric"
          enterkeyhint="done"
          maxlength="4"
          placeholder="Es. 2012"
          value="${escapeHtml(draftInput)}"
          autocomplete="off"
        />
      </div>
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <button type="button" class="btn higher-choice-btn is-up" id="year-submit-btn" ${sendingAnswer ? 'disabled' : ''}>
        ${sendingAnswer ? 'Invio…' : 'Conferma anno'}
      </button>
    `
    return renderPiazzaGameShell(snap, cardHtml, `Valido tra ${prompt.minYear} e ${prompt.maxYear}`)
  }

  if (prompt.kind === 'rollUpload') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Scegli una foto</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">«${escapeHtml(prompt.prompt)}»</h2>
      ${
        rollPreviewUrl
          ? `<div class="roll-preview-wrap">
              <img class="roll-preview-img" src="${escapeHtml(rollPreviewUrl)}" alt="Anteprima privata della foto" />
              <span class="roll-preview-note">Anteprima privata · nessuno la vede finché non confermi</span>
            </div>`
          : `<label class="roll-upload-drop">
              <img src="/assets/icons/roll.svg" alt="" />
              <strong>${rollUploading ? 'Caricamento foto…' : 'Tocca per scegliere dalla galleria'}</strong>
              <input id="roll-file-input" type="file" accept="image/*" style="display:none;" ${rollUploading || sendingAnswer ? 'disabled' : ''} />
            </label>`
      }
      ${rollUploadError ? `<div class="status-banner status-warn">${escapeHtml(rollUploadError)}</div>` : ''}
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <div class="roll-upload-actions">
        ${
          rollPreviewUrl
            ? `<button type="button" class="btn higher-choice-btn is-up" id="roll-confirm-btn" ${sendingAnswer || rollUploading ? 'disabled' : ''}>
                ${sendingAnswer ? 'Invio…' : 'Conferma foto'}
              </button>
              <label class="btn btn-secondary">
                Cambia foto
                <input id="roll-file-input" type="file" accept="image/*" style="display:none;" ${rollUploading || sendingAnswer ? 'disabled' : ''} />
              </label>`
            : ''
        }
        ${
          prompt.allowPass
            ? `<button type="button" class="btn btn-ghost" id="roll-pass-btn" ${sendingAnswer || rollUploading ? 'disabled' : ''}>Passa questo turno</button>`
            : ''
        }
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'La galleria sarà anonima fino al verdetto')
  }

  if (prompt.kind === 'rollVote') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">Vota la migliore</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">Quale foto centra il tema?</h2>
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <div class="roll-vote-grid">
        ${prompt.choices
          .map(
            (ch) => `<button type="button" class="roll-vote-btn" data-roll-vote="${ch.photoNumber}" ${sendingAnswer ? 'disabled' : ''}>
              <span class="roll-vote-num tabular">${ch.photoNumber}</span>
              <img src="${escapeHtml(ch.url)}" alt="Foto numero ${ch.photoNumber}" />
            </button>`,
          )
          .join('')}
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Scegli una foto degli altri')
  }

  if (prompt.kind === 'sketchDraw') {
    const existingPolylines = prompt.strokes
      .map((s) => {
        const pts = s.points.map((p) => `${(p.x * 1000).toFixed(1)},${(p.y * 600).toFixed(1)}`).join(' ')
        return `<polyline points="${pts}" fill="none" stroke="${escapeHtml(s.color)}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" />`
      })
      .join('')
    const draftPts = sketchDraftPoints
      .map((p) => `${(p.x * 1000).toFixed(1)},${(p.y * 600).toFixed(1)}`)
      .join(' ')

    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">${escapeHtml(prompt.category)}</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <button type="button" class="secret-cover" aria-expanded="false">Tocca per vedere il ruolo</button>
      <div class="sketch-pad-wrap">
        <svg id="sketch-pad-svg" class="sketch-pad-svg" viewBox="0 0 1000 600" role="application" aria-label="Lavagna di disegno">
          ${existingPolylines}
          <g id="ink-lens" visibility="hidden" pointer-events="none">
            <path d="M0 0V-80" stroke="#154264" stroke-width="4" stroke-dasharray="7 7"/>
            <circle cy="-96" r="31" fill="${escapeHtml(prompt.color)}" stroke="white" stroke-width="9"/>
          </g>
          <polyline id="sketch-draft-line" points="${draftPts}" fill="none" stroke="${escapeHtml(prompt.color)}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <div class="sketch-pad-actions">
        <button type="button" class="btn btn-ghost" id="sketch-clear-btn" ${sendingAnswer || sketchDraftPoints.length === 0 ? 'disabled' : ''}>Rifai</button>
        <button type="button" class="btn higher-choice-btn is-up" id="sketch-submit-btn" ${sendingAnswer || sketchDraftPoints.length < 2 ? 'disabled' : ''}>
          ${sendingAnswer ? 'Invio…' : 'Conferma tratto'}
        </button>
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Traccia una linea senza alzare il dito')
  }

  if (prompt.kind === 'sketchVote') {
    const profileMap = new Map(roomProfiles.map((p) => [p.playerId, p]))
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">${prompt.isRunoff ? 'Ballottaggio!' : escapeHtml(prompt.category)}</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">${prompt.isRunoff ? 'Chi è l’infiltrato al ballottaggio?' : 'Chi è l’infiltrato?'}</h2>
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <div class="who-grid">
        ${prompt.candidates
          .map((pid) => {
            const prof = profileMap.get(pid)
            const av = getAvatar(prof?.avatarId ?? 'smile')
            const name = prof?.name ?? pid
            return `<button type="button" class="who-profile-btn sketch-vote-btn" data-sketch-accuse="${escapeHtml(pid)}" ${sendingAnswer ? 'disabled' : ''}>
              ${
                prof?.selfieUrl
                  ? `<img class="avatar-photo who-avatar" src="${escapeHtml(prof.selfieUrl)}" alt="${escapeHtml(name)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge who-avatar" style="display:none;background:${av.bg}">${face(av)}</span>`
                  : `<span class="avatar-badge who-avatar" style="background:${av.bg}">${face(av)}</span>`
              }
              <span class="who-profile-name">${escapeHtml(name)}</span>
            </button>`
          })
          .join('')}
      </div>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Vota chi ha disegnato senza conoscere la parola')
  }

  if (prompt.kind === 'ageDial') {
    if (waitingForClue && prompt.stepName === 'first') {
      return renderHigherShell(snap, `<div class="higher-outcome-head"><h2 class="higher-outcome-title">Aspetti l’indizio</h2>
        <p>Potrai ottenere fino al ${prompt.clueLimit}% dei punti.</p>
        <button type="button" class="btn btn-ghost" data-wait-clue>Ritorna alle fasce</button></div>`, '')
    }
    const selectedObj = selectedAgeBand !== null ? prompt.bands.find((b) => b.index === selectedAgeBand) : null
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker">${prompt.stepName === 'clue' ? `Passo 2 · max ${prompt.maxScorePercent}%` : `Passo 1 · ${prompt.maxScorePercent}%`}</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">${escapeHtml(prompt.title)}</h2>
      ${
        prompt.clueText
          ? `<div class="age-phone-clue"><strong>Indizio:</strong> ${escapeHtml(prompt.clueText)}</div>`
          : ''
      }
      <div class="age-dial-grid" role="group" aria-label="Fasce di età">
        ${prompt.bands
          .map(
            (b) => `<button
              type="button"
              class="age-band-btn tabular ${selectedAgeBand === b.index ? 'selected' : ''}"
              aria-pressed="${selectedAgeBand === b.index}"
              data-age-band="${b.index}"
              ${sendingAnswer ? 'disabled' : ''}
            >${escapeHtml(b.label)}</button>`,
          )
          .join('')}
      </div>
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      ${prompt.stepName === 'first' ? `<button type="button" class="btn btn-ghost" data-wait-clue ${sendingAnswer?'disabled':''}>Aspetta l’indizio · max ${prompt.clueLimit}%</button>` : ''}
      <button type="button" class="btn higher-choice-btn is-up" id="age-lock-btn" ${sendingAnswer || selectedAgeBand === null ? 'disabled' : ''}>
        ${sendingAnswer ? 'Blocco…' : selectedObj ? `Blocca fascia ${selectedObj.label}` : 'Seleziona una fascia'}
      </button>
    `
    return renderPiazzaGameShell(
      snap,
      cardHtml,
      '',
    )
  }

  if (prompt.kind === 'framesGuess') {
    const cardHtml = `
      <div class="higher-card-top">
        <span class="higher-metric-kicker tabular">Fotogramma ${prompt.frameIndex} / 3</span>
        <span data-countdown class="higher-phone-timer tabular ${secs !== null && secs <= 5 ? 'urgent' : ''}">${secs !== null ? `${secs} s` : '–'}</span>
      </div>
      <h2 class="higher-subject-title">Qual è il titolo?</h2><div class="frame-chances">${[100,67,33].map((rate,i)=>`<b class="${i+1===prompt.frameIndex?"active":""}">${rate}%</b>`).join("")}</div>
      <input
        aria-label="Titolo dell’opera"
        enterkeyhint="send"
        id="frames-title-input"
        class="text-input"
        type="text"
        maxlength="${prompt.maxLength}"
        placeholder="Scrivi il titolo…"
        value="${escapeHtml(draftInput)}"
        autocomplete="off"
      />
      ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
      <button type="button" class="btn higher-choice-btn is-up" id="frames-submit-btn" ${sendingAnswer ? 'disabled' : ''}>
        ${sendingAnswer ? 'Invio…' : 'Invia titolo'}
      </button>
    `
    return renderPiazzaGameShell(snap, cardHtml, 'Un tentativo per fotogramma')
  }

  return `
    <div class="phone-card">
      <h2 style="margin:0; font-size:20px;">${escapeHtml(prompt.kind === 'wait' ? prompt.message : 'Guarda la TV.')}</h2>
    </div>
  `
}

function headerFace(snap: PlayerSnapshot) {
  const avatar = getAvatar(snap.avatarId)
  return snap.selfieUrl ? `<img class="avatar-photo" src="${escapeHtml(snap.selfieUrl)}" alt="">`
    : `<span class="avatar-badge" style="background:${avatar.bg}">${face(avatar)}</span>`
}

function renderInSession(snap: PlayerSnapshot): string {
  const av = getAvatar(snap.avatarId)
  const secs = clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs)

  let bodyHtml = priceMessage(snap)
  if (!snap.paused && ['standings','awards'].includes(snap.phase)) {
    const table=snap.phase==='standings'
    bodyHtml=renderPiazzaGameShell(snap,`<div class="higher-outcome-head">
      <h2 class="higher-outcome-title">${table ? (snap.spectator ? 'Classifica' : snap.rank+'° posto'+(snap.tied?' a pari merito':'')) : 'Occhi al palco!'}</h2>
      ${table && !snap.spectator ? `<div class="higher-points-pill is-win">${snap.points} punti</div>` : ''}
      <p>${table ? 'Guarda la classifica sulla TV' : 'Prima le pagelle, poi il trofeo'}</p>
    </div>`,'',{title:table?'Classifica':'Pagelle',hero:'/assets/icons/party/theatre.webp',icon:'/assets/icons/party/trophy.webp',hideStep:true})
  } else if (bodyHtml) {
    bodyHtml = renderHigherShell(snap, bodyHtml, '')
  } else if (snap.phase === 'open' && !snap.paused && snap.prompt.kind !== 'wait') {
    bodyHtml = renderActivePrompt(snap, secs)
  } else if (snap.game==='cards' && !snap.paused && (snap.phase==='open' || snap.phase==='reveal')) {
    const slot=snap.roundId?.includes('bandSlot') ?? false
    const out=snap.phase==='reveal' && snap.lastOutcome?.game==='cards' ? snap.lastOutcome : null
    const message=snap.prompt.kind==='wait' ? snap.prompt.message : 'Guarda la TV'
    const win=out && out.pointsDelta>0
    bodyHtml=renderPiazzaGameShell(snap,`<div class="higher-outcome-head bonus-summary" role="status">
      <h2 class="higher-outcome-title">${escapeHtml(!out ? message : win ? 'Bonus conquistato!' :
        slot ? (out.choiceLabel ? 'Stavolta niente' : 'Giro concluso') : out.choiceLabel ? 'Cassa vuota' : 'Esito della sala')}</h2>
      ${win ? `<div class="higher-points-pill is-win">+${out.pointsDelta} punti</div>` : ''}
      ${slot && out?.choiceLabel ? `<p>La tua banda · ${escapeHtml(out.choiceLabel)}</p>` : ''}
      ${out?.solutionLabel ? `<strong>${escapeHtml(out.solutionLabel)}</strong>` : ''}
    </div>`,'Guarda la TV',{title:slot?'La slot delle bande':'Le tre casse',hideStep:true,
      icon:'/assets/icons/party/'+(slot?'star':'chest')+'.webp',hero:'/assets/icons/party/'+(slot?'carnival':'beach')+'.webp'})
  } else if (snap.phase === 'end') {
    bodyHtml = renderFinalPodiumPhoneCard(snap)
  } else if (isStudioGame(snap.game) && !snap.paused && !snap.spectator &&
    (snap.phase === 'intro' || (['open','locked'].includes(snap.phase) && snap.prompt.kind === 'wait'))) {
    const message = snap.phase === 'intro' ? 'Dimostrazione sulla TV' :
      snap.prompt.kind === 'wait' ? snap.prompt.message : 'Guarda la TV'
    bodyHtml = renderHigherShell(snap, `<div class="higher-outcome-head bay-sent" role="status">
      ${snap.answered ? '<div class="higher-outcome-badge is-correct">'+HIGHER_CHECK_SVG+'</div>' : ''}
      <h2 class="higher-outcome-title">${escapeHtml(message)}</h2>
      </div>`, '')
  } else if (snap.game === 'higher' && snap.answered && (snap.phase === 'open' || snap.phase === 'locked')) {
    const pick = bayPick?.key === stepKeyFor(snap) && bayPick.player === snap.playerId ? bayPick.label : ''
    bodyHtml = renderHigherShell(snap, `
      <div class="higher-outcome-head bay-sent" role="status">
        <div class="higher-outcome-badge">${HIGHER_CHECK_SVG}</div>
        <h2 class="higher-outcome-title">Risposta inviata</h2>
        ${pick ? `<p class="higher-choice-recap">Hai scelto <strong>${escapeHtml(pick)}</strong></p>` : ''}
      </div>`, snap.paused ? 'Partita in pausa' : 'Occhi alla TV!')
  } else if (snap.answered && (snap.phase === 'open' || snap.phase === 'locked')) {
    const cardHtml = `
      <div class="higher-outcome-head">
        <div class="higher-outcome-badge is-correct">${HIGHER_CHECK_SVG}</div>
        <h2 class="higher-outcome-title">Risposta inviata!</h2>
        <p class="higher-choice-recap">Guarda la TV per scoprire il verdetto.</p>
        ${secs !== null && snap.phase === 'open' ? `<span data-countdown class="higher-phone-timer tabular ${secs <= 5 ? 'urgent' : ''}">${secs} s</span>` : ''}
      </div>
    `
    bodyHtml = renderPiazzaGameShell(snap, cardHtml, 'In attesa degli altri')
  } else if (
    snap.lastOutcome &&
    snap.lastOutcome.game === 'higher' &&
    (snap.phase === 'reveal' || snap.phase === 'standings')
  ) {
    bodyHtml = renderHigherOutcomeCard(snap, snap.lastOutcome)
  } else if (
    snap.lastOutcome &&
    (snap.phase === 'reveal' || snap.phase === 'standings')
  ) {
    bodyHtml = renderGenericOutcomeCard(snap, snap.lastOutcome)
  } else if (snap.phase === 'draw' && !snap.paused && !snap.spectator) {
    bodyHtml = `<div class="phone-card channel-wait">
      <div class="channel-icons" aria-hidden="true">${['roll','hues','cups'].map(id => `<img alt="" src="${GAME_ICONS[id]}">`).join('')}</div>
      <h2>Estrazione in corso</h2>
      <p>Guarda la TV</p>
      <button type="button" class="btn btn-ghost" data-toggle-spectator="1">Faccio una pausa</button>
    </div>`
  } else if (snap.game === 'higher' && !snap.spectator && ['intro', 'locked', 'open'].includes(snap.phase)) {
    const waiting = snap.paused ? 'Partita in pausa' : snap.phase === 'intro' ? 'Dimostrazione sulla TV' :
      snap.phase === 'locked' ? 'Tempo scaduto' : 'Attendi il prossimo turno'
    bodyHtml = renderHigherShell(snap, `
      <div class="higher-outcome-head bay-wait">
        <div class="higher-outcome-badge">${snap.phase === 'intro' ? HIGHER_TV_WAIT_SVG : HIGHER_CLOCK_SVG}</div>
        <h2 class="higher-outcome-title">${waiting}</h2>
        ${snap.phase === 'intro' && !snap.paused ? '<p class="higher-choice-recap">I pulsanti appariranno qui.</p>' : ''}
      </div>
      <button type="button" class="btn btn-ghost" data-toggle-spectator="1">Faccio una pausa</button>`, '')
  } else if (snap.phase === 'lobby') {
    const ink = playerInk({name:snap.playerName, color:snap.color})
    bodyHtml = `<section class="phone-card sala">
      <div class="sala-sign">${headerFace(snap)}
        <h2 style="color:${ink}">${escapeHtml(snap.playerName)}</h2>
        <p>${snap.spectator ? 'Sei in pausa' : 'Sei in sala! Guarda la TV.'}</p>
      </div>
      ${palette(colors.findIndex(([, value]) => value === ink))}
      ${snap.allowsOpinion ? `<details><summary>Proponi un’opinione</summary>
        <p>Scrivi una frase che divida la sala. Gli altri voteranno sì o no, senza sapere chi l’ha scritta.</p>
        <label for="guest-take-input">Ad esempio «Il pandoro batte il panettone»</label>
        <input id="guest-take-input" class="text-input" type="text" maxlength="140" value="${escapeHtml(guestTakeDraft)}" />
        ${guestTakeSentMsg ? `<div role="status">${escapeHtml(guestTakeSentMsg)}</div>` : ''}
        <button type="button" class="btn btn-secondary" id="guest-take-btn">Invia in anonimo</button>
      </details>` : ''}
      <button type="button" class="btn btn-ghost" data-toggle-spectator="${snap.spectator ? '0' : '1'}">${snap.spectator ? 'Rientro in gioco' : 'Faccio una pausa'}</button>
    </section>`
  } else {
    const waitMessage = snap.prompt.kind === 'wait' ? snap.prompt.message : 'Guarda la TV.'
    const totalPlayers = snap.playerCount ?? 1
    bodyHtml = `
      <div class="phone-card">
        ${snap.paused ? `<div class="status-banner status-warn">Partita in pausa</div>` : ''}
        ${snap.spectator ? `<div class="status-banner status-warn">Sei in pausa (spettatore): profilo e punti sono salvi.</div>` : ''}
        <h2 style="margin:0; font-size:22px;">${escapeHtml(waitMessage)}</h2>
        <p style="margin:0; color:var(--ink-muted); font-size:15px;">
          Punti attuali: <strong class="tabular">${snap.points}</strong> · Posizione: <strong>${snap.rank}°${snap.tied && totalPlayers > 1 ? ' a pari merito' : ''}</strong>
        </p>
        <button type="button" class="btn ${snap.spectator ? 'btn-primary' : 'btn-ghost'}" data-toggle-spectator="${snap.spectator ? '0' : '1'}">
          ${snap.spectator ? 'Rientro in gioco dal prossimo quesito' : 'Faccio una pausa'}
        </button>
      </div>
    `
  }

  const headerSelfieUrl = snap.selfieUrl ?? storedProfile?.selfieUrl ?? null

  return `
    <div class="phone-header">
      <div style="display:flex; align-items:center; gap:9px; min-width:0; flex:1;">
        ${
          headerSelfieUrl
            ? `<img class="avatar-photo" src="${escapeHtml(headerSelfieUrl)}" alt="${escapeHtml(snap.playerName)}" style="width:38px;height:38px;flex:none;" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge" style="display:none;background:${av.bg};width:38px;height:38px;">${face(av)}</span>`
            : `<span class="avatar-badge" style="background:${av.bg};width:38px;height:38px;">${face(av)}</span>`
        }
        <div style="min-width:0;">
          <div data-player-name style="color:${playerInk({name:snap.playerName,color:snap.color})};font-weight:900; font-size:15px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(snap.playerName)}</div>
          <div style="font-size:12px; color:var(--ink-muted);" class="tabular" data-player-score>${snap.points} pt · ${snap.rank}° posto</div>
        </div>
      </div>
      <div class="phone-header-actions">
        <button type="button" class="btn btn-exit-wii" data-request-exit="1" aria-label="Esci dal profilo">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Esci</span>
        </button>
        <button type="button" class="btn btn-ghost" data-open-drawer="1">Regia</button>
      </div>
    </div>

    ${
      confirmExitOpen
        ? `
      <div class="phone-card exit-confirm-card" role="alertdialog" aria-label="Conferma uscita profilo">
        <div style="font-weight:900; font-size:16px;">Vuoi uscire da «${escapeHtml(snap.playerName)}»?</div>
        <div style="font-size:13px; color:var(--ink-muted);">
          I tuoi punti restano al sicuro in partita e potrai entrare con un altro nome da questo telefono.
        </div>
        <div class="exit-confirm-actions">
          <button type="button" class="btn btn-ghost" data-cancel-exit="1">Resta</button>
          <button type="button" class="btn btn-exit-confirm" data-confirm-exit="1">Sì, esci</button>
        </div>
      </div>
    `
        : ''
    }

    ${
      !connected
        ? `
      <div class="status-banner status-warn" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <span>Ti sto ricollegando…</span>
        <button class="btn btn-ghost" data-retry-connect="1">Riprova</button>
      </div>
    `
        : ''
    }

    <div class="personal" data-kind="${snap.prompt.kind}">
    ${snap.game && GAME_ICONS[snap.game] && snap.phase === 'intro' && snap.game !== 'price' && snap.game !== 'higher' && !isStudioGame(snap.game) ? `<img class="game-token" alt="" src="${GAME_ICONS[snap.game]}">` : ''}
    ${bodyHtml}
    </div>
  `
}

function renderMain(): void {
  const active = document.activeElement
  const editing =
    active instanceof HTMLInputElement && phoneMain.contains(active) && active.type === 'text' ? active : null
  const wasOpen = phoneMain.querySelector('details')?.open
  const start = editing?.selectionStart,
    end = editing?.selectionEnd
  phoneMain.innerHTML = playerSnapshot ? renderInSession(playerSnapshot) : renderCheckIn()
  const details = phoneMain.querySelector('details')
  if (details && wasOpen) details.open = true
  if (editing && !drawerOpen) {
    const next = document.getElementById(editing.id) as HTMLInputElement | null
    if (next && !sendingAnswer) {
      next.focus({ preventScroll: true })
      if (start != null && end != null) next.setSelectionRange(start, end)
    }
  }
}

function renderDrawer(): void {
  regiaDrawer.classList.toggle('hidden', !drawerOpen)
  phoneMain.inert = drawerOpen
  if (!drawerOpen) return
  const scroll = regiaDrawer.querySelector('.drawer-panel')?.scrollTop ?? 0
  if (!adminToken && regiaDrawer.querySelector('#drawer-pair-code:focus') && !pairError) return

  const isPaired = Boolean(adminToken && adminSnapshot)
  const secs = adminSnapshot
    ? clock.remainingSeconds(adminSnapshot.closesAtMs, adminSnapshot.paused, adminSnapshot.remainingMs)
    : null

  regiaDrawer.innerHTML = `
    <div class="drawer-panel">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h2 style="margin:0; font-size:20px;">Regia privata</h2>
        <button class="btn btn-ghost" data-close-drawer="1">Chiudi</button>
      </div>

      ${
        !isPaired
          ? `
        <p style="margin:0; font-size:14px; color:var(--ink-muted);">
          Inserisci il codice mostrato solo nel terminale del PC. La bozza sul tuo telefono resta intatta.
        </p>
        ${pairError ? `<div class="status-banner status-error">${escapeHtml(pairError)}</div>` : ''}
        <input id="drawer-pair-code" class="text-input tabular" type="text" inputmode="numeric" aria-label="Codice regia" maxlength="6" placeholder="Codice a 6 cifre" value="${escapeHtml(pairCodeInput)}" />
        <button class="btn btn-primary" id="drawer-pair-btn">Abbina regia</button>
      `
          : `
        ${drawerRegiaState.feedback ? `<div class="status-banner status-ok">${escapeHtml(drawerRegiaState.feedback)}</div>` : ''}
        ${renderRegiaLivePanels(adminSnapshot!, {
          expanded: drawerRegiaState.expanded,
          busy: drawerRegiaState.busy,
          remainingSeconds: secs,
          selectedMergeGroups: drawerRegiaState.selectedMergeGroups,
          issuedRebindInfo: drawerRegiaState.issuedRebindInfo,
          showSessionLifecycleButtons: false,
        })}
        <p style="margin:0; font-size:12px; color:var(--ink-muted);">
          Chiudere questo pannello non azzera la tua risposta in bozza.
        </p>
      `
      }
    </div>
  `
  regiaDrawer.querySelector('.drawer-panel')!.scrollTop = scroll
}

phoneMain.addEventListener('input', (ev) => {
  const target = ev.target as HTMLElement
  if (target.id === 'player-name-input') {
    checkInName = (target as HTMLInputElement).value
  } else if (target.id === 'price-money-input') {
    saveDraft((target as HTMLInputElement).value)
    answerError = null
    const hint = phoneMain.querySelector('#pr-hint')
    if (hint) {
      hint.textContent = priceHint(draftInput)
      hint.classList.remove('issue')
    }
  } else if (target.id === 'text-answer-input' || target.id === 'year-answer-input' || target.id === 'frames-title-input') {
    saveDraft((target as HTMLInputElement).value)
    answerError = null
  } else if (target.id === 'guest-take-input') {
    guestTakeDraft = (target as HTMLInputElement).value
  } else if (target.id === 'rebind-code-input') {
    rebindCodeInput = (target as HTMLInputElement).value
  } else if (target.id === 'percent-slider') {
    percentDraft = Number.parseInt((target as HTMLInputElement).value, 10) || 0
    target.style.setProperty('--fill', percentDraft + '%')
    const out = document.getElementById('percent-readout')
    if (out) out.textContent = `${percentDraft}%`
  }
})

phoneMain.addEventListener('change', (ev) => {
  const target = ev.target as HTMLInputElement
  if (target.id === 'selfie-file-input' && target.files?.[0]) {
    void cropAndUploadSelfie(target.files[0])
  } else if (target.id === 'roll-file-input' && target.files?.[0]) {
    void uploadRollPhoto(target.files[0])
  }
})

phoneMain.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && !ev.isComposing) {
    const target = ev.target as HTMLElement
    if (target.id === 'player-name-input') attemptJoin(checkInName, selectedAvatar)
    else if (target.id === 'price-money-input') submitEstimate()
    else if (target.id === 'text-answer-input') submitTextAnswer()
    else if (target.id === 'year-answer-input') submitYearAnswer()
    else if (target.id === 'frames-title-input') submitFramesAnswer()
  }
})

phoneMain.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement
  if (target.closest('[data-request-exit]')) {
    if (!playerSnapshot || playerSnapshot.phase === 'lobby' || playerSnapshot.phase === 'end') {
      clearSavedProfileAndLeave()
    } else {
      confirmExitOpen = !confirmExitOpen
      renderMain()
    }
    return
  }
  if (target.closest('[data-cancel-exit]')) {
    confirmExitOpen = false
    renderMain()
    return
  }
  if (target.closest('[data-confirm-exit]')) {
    clearSavedProfileAndLeave()
    return
  }

  if (target.closest('[data-open-drawer]')) {
    drawerOpen = true
    if (adminToken) {
      socket.emit('pair', { code: '', adminToken }, (res: PairResponse | PairErrorResponse) => {
        if (res.ok) socket.emit('resync', { role: 'admin' })
        renderDrawer()
      })
    }
    renderDrawer()
    regiaDrawer.querySelector<HTMLElement>('[data-close-drawer]')?.focus()
    return
  }

  if (target.closest('[data-open-new-player]')) {
    showNewPlayerForm = true
    pendingTakeoverId = null
    joinError = null
    renderMain()
    return
  }
  if (target.closest('[data-back-who]')) {
    showNewPlayerForm = false
    pendingTakeoverId = null
    joinError = null
    void fetchRoomProfiles()
    renderMain()
    return
  }
  if (target.closest('[data-cancel-takeover]')) {
    pendingTakeoverId = null
    renderMain()
    return
  }
  const confirmTakeoverBtn = target.closest<HTMLElement>('[data-confirm-takeover]')
  if (confirmTakeoverBtn?.dataset.confirmTakeover) {
    attemptClaim(confirmTakeoverBtn.dataset.confirmTakeover, true)
    return
  }
  const claimBtn = target.closest<HTMLElement>('[data-claim-profile]')
  if (claimBtn?.dataset.claimProfile) {
    const pid = claimBtn.dataset.claimProfile
    if (claimBtn.dataset.online === '1') {
      pendingTakeoverId = pid
      renderMain()
    } else {
      attemptClaim(pid, false)
    }
    return
  }

  const ink = target.closest<HTMLElement>('[data-ink]')
  if (ink) {
    selectedColor = Number(ink.dataset.ink)
    localStorage.setItem('botto-ink', String(selectedColor))
    if (playerSnapshot?.phase === 'lobby') socket.emit('player:color', selectedColor)
    else renderMain()
    return
  }
  const avatarBtn = target.closest<HTMLElement>('[data-select-avatar]')
  if (avatarBtn?.dataset.selectAvatar) {
    selectedAvatar = avatarBtn.dataset.selectAvatar
    renderMain()
    return
  }

  if (target.closest('#join-submit-btn')) {
    attemptJoin(checkInName, selectedAvatar)
    return
  }
  if (target.closest('#rebind-submit-btn')) {
    attemptRebind(rebindCodeInput)
    return
  }
  const specBtn = target.closest<HTMLElement>('[data-toggle-spectator]')
  if (specBtn?.dataset.toggleSpectator !== undefined) {
    toggleSpectator(specBtn.dataset.toggleSpectator === '1')
    return
  }
  if (target.closest('#price-clear-btn')) {
    saveDraft('')
    answerError = null
    renderMain()
    document.getElementById('price-money-input')?.focus()
    return
  }
  if (target.closest('#price-submit-btn')) {
    submitEstimate()
    return
  }
  if (target.closest('#text-submit-btn')) {
    submitTextAnswer()
    return
  }
  if (target.closest('#percent-submit-btn')) {
    emitAnswerPayload('takes', { percent: percentDraft })
    return
  }
  if (target.closest('#year-submit-btn')) {
    submitYearAnswer()
    return
  }
  if (target.closest('#frames-submit-btn')) {
    submitFramesAnswer()
    return
  }
  if (target.closest('#roll-confirm-btn')) {
    if (rollPreviewUrl) emitAnswerPayload('roll', { photoUrl: rollPreviewUrl })
    return
  }
  if (target.closest('#roll-pass-btn')) {
    emitAnswerPayload('roll', { pass: true })
    return
  }
  const rollVoteBtn = target.closest<HTMLElement>('[data-roll-vote]')
  if (rollVoteBtn?.dataset.rollVote) {
    const num = Number.parseInt(rollVoteBtn.dataset.rollVote, 10)
    if (Number.isInteger(num)) emitAnswerPayload('roll', { votePhotoNumber: num })
    return
  }
  const cover = target.closest<HTMLButtonElement>('.secret-cover')
  if (cover && playerSnapshot?.prompt.kind === 'sketchDraw') {
    const visible = cover.getAttribute('aria-expanded') === 'true'
    cover.setAttribute('aria-expanded', String(!visible))
    cover.textContent = visible ? 'Tocca per vedere il ruolo' :
      (playerSnapshot.prompt.secretWord ?? 'Sei l’infiltrato!') + ' · Nascondi'
    return
  }
  if (target.closest('#sketch-clear-btn')) {
    sketchDraftPoints = []
    answerError = null
    renderMain()
    return
  }
  if (target.closest('#sketch-submit-btn')) {
    if (sketchDraftPoints.length >= 2) {
      emitAnswerPayload('sketch', { points: sketchDraftPoints })
    }
    return
  }
  const sketchAccuseBtn = target.closest<HTMLElement>('[data-sketch-accuse]')
  if (sketchAccuseBtn?.dataset.sketchAccuse) {
    emitAnswerPayload('sketch', { accusePlayerId: sketchAccuseBtn.dataset.sketchAccuse })
    return
  }
  if (target.closest('[data-wait-clue]') && playerSnapshot?.prompt.kind === 'ageDial') {
    waitingForClue = !waitingForClue
    renderMain()
    return
  }
  const ageBandBtn = target.closest<HTMLElement>('[data-age-band]')
  if (ageBandBtn?.dataset.ageBand !== undefined) {
    const idx = Number.parseInt(ageBandBtn.dataset.ageBand, 10)
    if (Number.isInteger(idx)) {
      selectedAgeBand = idx
      answerError = null
      renderMain()
    }
    return
  }
  if (target.closest('#age-lock-btn')) {
    if (selectedAgeBand !== null && playerSnapshot?.prompt.kind === 'ageDial') {
      emitAnswerPayload('age', { bandIndex: selectedAgeBand, step: playerSnapshot.prompt.stepName })
    }
    return
  }
  if (target.closest('#guest-take-btn')) {
    void submitGuestTake()
    return
  }

  const choiceBtn = target.closest<HTMLElement>('[data-choice-id]')
  if (choiceBtn?.dataset.choiceId) {
    submitButtonChoice(choiceBtn.dataset.choiceId)
    return
  }

  const chestBtn = target.closest<HTMLElement>('[data-chest-slot]')
  if (chestBtn?.dataset.chestSlot !== undefined) {
    const slot = Number.parseInt(chestBtn.dataset.chestSlot, 10)
    if (slot === 0 || slot === 1 || slot === 2) {
      emitAnswerPayload('cards', { slot })
    }
    return
  }

  const bandBtn = target.closest<HTMLElement>('[data-band-action]')
  if (bandBtn?.dataset.bandAction === 'reveal' || bandBtn?.dataset.bandAction === 'spin') {
    emitAnswerPayload('cards', { bandAction: bandBtn.dataset.bandAction })
    return
  }

  if (target.closest('[data-hues-clue-ready]')) {
    emitAnswerPayload('hues', { clueReady: true })
    return
  }

  const hueBtn = target.closest<HTMLElement>('[data-hue-row]')
  if (hueBtn?.dataset.hueRow !== undefined && hueBtn.dataset.hueCol !== undefined) {
    const row = Number.parseInt(hueBtn.dataset.hueRow, 10)
    const col = Number.parseInt(hueBtn.dataset.hueCol, 10)
    if (Number.isInteger(row) && Number.isInteger(col)) {
      emitAnswerPayload('hues', { row, col })
    }
    return
  }

  if (target.closest('[data-retry-connect]')) {
    socket.connect()
  }
})

regiaDrawer.addEventListener('input', (ev) => {
  const target = ev.target as HTMLElement
  if (target.id === 'drawer-pair-code') {
    pairCodeInput = (target as HTMLInputElement).value
  }
})

regiaDrawer.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement
  if (target === regiaDrawer || target.closest('[data-close-drawer]')) {
    drawerOpen = false
    renderDrawer()
    phoneMain.querySelector<HTMLElement>('[data-open-drawer]')?.focus({ preventScroll: true })
    return
  }

  if (target.closest('#drawer-pair-btn')) {
    pairError = null
    socket.emit('pair', { code: pairCodeInput.trim() }, (res: PairResponse | PairErrorResponse) => {
      if (res.ok) {
        adminToken = res.adminToken
        sessionStorage.setItem(STORAGE_ADMIN_TOKEN_KEY, res.adminToken)
        pairCodeInput = ''
        socket.emit('resync', { role: 'admin' })
      } else {
        pairError = res.message
      }
      renderDrawer()
    })
    return
  }

  handleRegiaLiveClick(target, socket, adminSnapshot, drawerRegiaState, renderDrawer)
})

socket.on('connect', () => {
  connected = true
  if (storedProfile) {
    attemptJoin(storedProfile.name, storedProfile.avatarId, storedProfile.resumeToken)
  } else {
    void fetchRoomProfiles()
    renderMain()
  }
})

socket.on('profile:takenOver', (payload?: { message?: string }) => {
  storedProfile = null
  playerSnapshot = null
  confirmExitOpen = false
  pendingTakeoverId = null
  showNewPlayerForm = false
  takenOverNotice = payload?.message ?? 'Questo profilo è stato spostato su un altro telefono.'
  try {
    localStorage.removeItem(STORAGE_PROFILE_KEY)
  } catch {
    // Ignora
  }
  void fetchRoomProfiles()
  renderMain()
})

socket.on('disconnect', () => {
  connected = false
  renderMain()
})

socket.on('snapshot', (snap: PlayerSnapshot | null) => {
  if (!snap || !storedProfile) {
    playerSnapshot = null
    renderMain()
    return
  }
  if (
    playerSnapshot &&
    snap.revision < playerSnapshot.revision &&
    snap.sessionId === playerSnapshot.sessionId
  ) {
    return
  }
  clock.update(snap.serverNowMs)

  if (!playerSnapshot && sessionStorage.getItem('botto.draft.step') !== stepKeyFor(snap)) saveDraft('')
  const prevKey = playerSnapshot ? stepKeyFor(playerSnapshot) : null
  const nextKey = stepKeyFor(snap)
  if (prevKey && prevKey !== nextKey) {
    sendingAnswer = false
    pendingStepKey = null
    pendingCommandId = null
    answerError = null
    saveDraft('')
    percentDraft = 50
    rollPreviewUrl = null
    rollUploading = false
    rollUploadError = null
    sketchDraftPoints = []
    sketchDrawingPointerId = null
    if (!(playerSnapshot?.game === 'age' && playerSnapshot.roundId === snap.roundId &&
      snap.prompt.kind === 'ageDial' && snap.prompt.stepName === 'clue')) selectedAgeBand = null
    waitingForClue = false
  }
  if (snap.prompt.kind === 'sketchVote' && roomProfiles.length === 0) {
    void fetchRoomProfiles()
  }

  // Broadcasts from other phones must never detach the user's input or pointer.
  const keep =
    playerSnapshot &&
    connected &&
    !confirmExitOpen &&
    !phoneMain.querySelector('[data-retry-connect]') &&
    sameInteraction(playerSnapshot, snap)
  playerSnapshot = snap
  if (!keep) renderMain()
  else {
    const score = phoneMain.querySelector('[data-player-score]')
    if (score) score.textContent = snap.points + ' pt · ' + snap.rank + '° posto'
  }
})

socket.on('admin:snapshot', (snap: AdminSnapshot | null) => {
  const refresh =
    !adminSnapshot ||
    !snap ||
    snap.revision !== adminSnapshot.revision ||
    snap.sessionId !== adminSnapshot.sessionId
  adminSnapshot = snap
  if (drawerOpen && refresh) renderDrawer()
})

socket.on('session:changed', (payload?: { sessionId?: string | null }) => {
  if (payload && payload.sessionId === null) {
    playerSnapshot = null
    joinError = null
    roomProfiles = []
    renderMain()
    return
  }
  if (storedProfile) {
    attemptJoin(storedProfile.name, storedProfile.avatarId, storedProfile.resumeToken)
  } else {
    void fetchRoomProfiles()
  }
})

if (!storedProfile) {
  void fetchRoomProfiles()
}
renderMain()

setInterval(() => {
  const s = playerSnapshot
  if (drawerOpen && adminSnapshot) {
    const a = adminSnapshot
    const t = regiaDrawer.querySelector('[data-admin-time]')
    if (t) t.textContent = (clock.remainingSeconds(a.closesAtMs, a.paused, a.remainingMs) ?? '–') + ' s'
  }
  if (!s || s.phase !== 'open' || s.paused) return
  const timer = phoneMain.querySelector('.pr-control time,[data-countdown]')
  if (!timer) return
  const secs = clock.remainingSeconds(s.closesAtMs, s.paused, s.remainingMs)
  timer.textContent = (secs ?? '–') + ' s'
  timer.classList.toggle('urgent', secs !== null && secs <= 5)
}, 250)

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && drawerOpen)
    regiaDrawer.querySelector<HTMLButtonElement>('[data-close-drawer]')?.click()
})
// iOS and Android may resize the visual viewport without changing the layout viewport.
function fitKeyboard() {
  const view = window.visualViewport
  const compact = Boolean(view && view.height < 500 && view.height < window.innerHeight - 80)
  phoneMain.classList.toggle('keyboard', compact)
  if (!drawerOpen && document.activeElement?.matches('#price-money-input,#text-answer-input')) {
    requestAnimationFrame(() =>
      phoneMain.querySelector('#price-submit-btn,#text-submit-btn')?.scrollIntoView({ block: 'nearest' }),
    )
  }
}
window.visualViewport?.addEventListener('resize', fitKeyboard)

let drag: { el: HTMLElement; id: number; x: number; y: number; distance: number; spin: boolean } | undefined
document.addEventListener('pointerdown', (ev) => {
  const pad = (ev.target as HTMLElement).closest<SVGSVGElement>('#sketch-pad-svg')
  if (pad && ev.isPrimary && ev.button === 0 && !sendingAnswer && playerSnapshot?.prompt.kind === 'sketchDraw') {
    const rect = pad.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      const cover = phoneMain.querySelector<HTMLButtonElement>('.secret-cover')
      if (cover) {
        cover.setAttribute('aria-expanded','false')
        cover.textContent = 'Tocca per vedere il ruolo'
      }
      sketchDrawingPointerId = ev.pointerId
      const x = Math.max(0, Math.min(1, Number(((ev.clientX - rect.left) / rect.width).toFixed(4))))
      const y = Math.max(0, Math.min(1, Number(((ev.clientY - rect.top) / rect.height).toFixed(4))))
      sketchDraftPoints = [{ x, y }]
      pad.setPointerCapture(ev.pointerId)
      const line = pad.querySelector('#sketch-draft-line')
      if (line) line.setAttribute('points', `${(x * 1000).toFixed(1)},${(y * 600).toFixed(1)}`)
    }
    return
  }
  const el = (ev.target as HTMLElement).closest<HTMLElement>(
    '.scratch-ticket:not(.revealed),[data-band-action="spin"]',
  )
  if (!el || !ev.isPrimary || ev.button !== 0 || sendingAnswer) return
  const spin = el.dataset.bandAction === 'spin'
  if (!spin && (ev.target as HTMLElement).closest('button')) return
  drag = { el, id: ev.pointerId, x: ev.clientX, y: ev.clientY, distance: 0, spin }
  el.setPointerCapture(ev.pointerId)
})
document.addEventListener('pointermove', (ev) => {
  if (sketchDrawingPointerId === ev.pointerId && playerSnapshot?.prompt.kind === 'sketchDraw') {
    const pad = document.getElementById('sketch-pad-svg')
    if (!pad) return
    const rect = pad.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const maxPts = playerSnapshot.prompt.maxPoints
    // Retain both ends of a long gesture instead of discarding its tail.
    if (sketchDraftPoints.length >= maxPts)
      sketchDraftPoints = sketchDraftPoints.filter((_,i) => i % 2 === 0 || i === maxPts - 1)
    const x = Math.max(0, Math.min(1, Number(((ev.clientX - rect.left) / rect.width).toFixed(4))))
    const y = Math.max(0, Math.min(1, Number(((ev.clientY - rect.top) / rect.height).toFixed(4))))
    const last = sketchDraftPoints[sketchDraftPoints.length - 1]
    if (!last || Math.hypot(x - last.x, y - last.y) >= 0.012) {
      sketchDraftPoints.push({ x, y })
      const lens = pad.querySelector('#ink-lens')
      lens?.setAttribute('visibility','visible')
      lens?.setAttribute('transform', `translate(${x*1000} ${y*600}) scale(1 ${y < .23 ? -1 : 1})`)
      const line = pad.querySelector('#sketch-draft-line')
      if (line) {
        line.setAttribute(
          'points',
          sketchDraftPoints.map((p) => `${(p.x * 1000).toFixed(1)},${(p.y * 600).toFixed(1)}`).join(' '),
        )
      }
    }
    return
  }
  const d = drag
  if (!d || d.id !== ev.pointerId) return
  if (d.spin) d.distance = Math.max(0, ev.clientY - d.y)
  else {
    d.distance += Math.hypot(ev.clientX - d.x, ev.clientY - d.y)
    d.x = ev.clientX
    d.y = ev.clientY
  }
  d.el.style.setProperty('--progress', Math.min(1, d.distance / (d.spin ? 54 : 120)).toString())
})
function release(ev: PointerEvent) {
  if (sketchDrawingPointerId === ev.pointerId) {
    sketchDrawingPointerId = null
    renderMain()
    return
  }
  const d = drag
  if (!d || d.id !== ev.pointerId) return
  drag = undefined
  d.el.style.removeProperty('--progress')
  if (ev.type === 'pointerup' && d.el.isConnected && !sendingAnswer && d.distance >= (d.spin ? 54 : 120)) {
    if (d.spin) d.el.addEventListener('click', (e) => e.stopPropagation(), { once: true })
    emitAnswerPayload('cards', { bandAction: d.spin ? 'spin' : 'reveal' })
  }
}
document.addEventListener('pointerup', release)
document.addEventListener('pointercancel', release)
