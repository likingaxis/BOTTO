import './touch.css'
import '../shared/styles/handset.css'
import { sameInteraction } from './interaction.js'
import { GAME_ICONS } from '../tv/copy.js'
import { estimate, priceHint, priceMessage } from './price.js'
import type {
  GameId,
  JoinErrorResponse,
  JoinResponse,
  OutcomePeerInfo,
  PairErrorResponse,
  PairResponse,
  PlayerPersonalOutcome,
  Receipt,
  Snapshot,
} from '../../shared/contracts.js'
import { formatCentsEur, parseEuroInputToCents } from '../../games/price/public.js'
import { BAND_META } from '../../games/intermezzo/public.js'
import { HUES_COL_LABELS, HUES_ROW_LABELS } from '../../games/hues/public.js'
import { face, getAvatar, PROVISIONAL_AVATARS } from '../shared/avatars.js'
import { describeHigherMetric, formatHigherValueText } from '../shared/higher-format.js'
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
let selectedAvatar = storedProfile?.avatarId ?? PROVISIONAL_AVATARS[0]!.id
let selfieUrl: string | null = storedProfile?.selfieUrl ?? null
let selfieUploading = false
let selfieError: string | null = null
let checkInName = storedProfile?.name ?? ''
let rebindCodeInput = ''
let guestTakeDraft = ''
let guestTakeSentMsg: string | null = null

let draftInput = sessionStorage.getItem(STORAGE_DRAFT_KEY) ?? ''
let percentDraft = 50
let pendingStepKey: string | null = null
let pendingCommandId: string | null = null
let sendingAnswer = false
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
    try {
      localStorage.removeItem(STORAGE_PROFILE_KEY)
      sessionStorage.removeItem(STORAGE_DRAFT_KEY)
      sessionStorage.removeItem('botto.draft.step')
    } catch {
      // Ignora
    }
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

  socket.emit('join', { name, avatarId, selfieUrl, resumeToken }, (res: JoinResponse | JoinErrorResponse) => {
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
  return `
    <div class="phone-header">
      <div class="brand-mark" style="font-size:28px;">BOTTO!</div>
      <button class="btn btn-ghost" data-open-drawer="1">Regia</button>
    </div>

    ${!connected ? `<div class="status-banner status-warn">Connessione al server locale…</div>` : ''}
    ${joinError ? `<div class="status-banner status-error">${escapeHtml(joinError)}</div>` : ''}

    <div class="phone-card join-sheet">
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

    <details class="phone-card recovery"><summary>Hai cambiato telefono?</summary>
      <div style="font-size:13px; color:var(--ink-muted);">Chiedi alla Regia il codice recupero a 4 cifre per riprendere i tuoi punti senza duplicarti.</div>
      <div style="display:flex; gap:8px;">
        <input id="rebind-code-input" class="text-input tabular" type="text" inputmode="numeric" maxlength="6" placeholder="Codice 4 cifre" value="${escapeHtml(rebindCodeInput)}" style="flex:1;" />
        <button id="rebind-submit-btn" class="btn btn-secondary" ${joining || !connected ? 'disabled' : ''}>Ricollega</button>
      </div>
    </details>
  `
}

const HIGHER_ARROW_UP_SVG = `<svg class="higher-arrow-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 21 18.5a1.4 1.4 0 0 1-1.18 2.15H4.18A1.4 1.4 0 0 1 3 18.5Z" fill="currentColor"/></svg>`
const HIGHER_ARROW_DOWN_SVG = `<svg class="higher-arrow-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5 3 5.5a1.4 1.4 0 0 1 1.18-2.15h15.64A1.4 1.4 0 0 1 21 5.5Z" fill="currentColor"/></svg>`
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

function renderHigherShell(
  snap: PlayerSnapshot,
  cardHtml: string,
  footerLeft: string,
): string {
  const stepBadge =
    snap.questionIndex && snap.questionTotal
      ? `<span class="higher-step-pill tabular">${snap.questionIndex} / ${snap.questionTotal}</span>`
      : ''
  return `
    <section class="higher-phone-shell">
      <div class="higher-bay-hero">
        <div class="higher-game-pill">
          <img src="/assets/icons/higher.svg" alt="" />
          <span>Alto o basso</span>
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

  const highlightedRef = escapeHtml(refQuestion).replace(
    /((?:Anno\s+\d{4})|(?:\d+(?:[.,]\d+)?(?:\s*(?:mln\s*\$|mln\s*€|mln\s*km²|mln|mld|kcal|km\/h|km|kg\/anno|kg|PSI|g|%|episodi|denti|ossa|ore|muscoli|isole|piramidi|siti|pt|ab\.))))/i,
    '<strong class="higher-ref-highlight">$1</strong>',
  )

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
  return renderHigherShell(snap, cardHtml, 'Guarda i valori sulla TV')
}

function renderHigherOutcomeCard(snap: PlayerSnapshot, out: PlayerPersonalOutcome): string {
  const comp = out.comparison
  const status =
    out.status ??
    (!out.answered
      ? 'missed'
      : out.pointsDelta > 0
        ? 'correct'
        : 'wrong')

  let badgeHtml: string
  let titleText: string
  let sublineHtml = ''
  let pointsHtml = ''

  if (status === 'correct') {
    badgeHtml = `<div class="higher-outcome-badge is-correct"><img src="/assets/icons/party/star.webp" alt="" /></div>`
    titleText = 'Ci hai preso!'
    if (out.choiceLabel) {
      const isUp = comp?.playerPick === 'higher' || /alto/i.test(out.choiceLabel)
      sublineHtml = `<p class="higher-choice-recap">Hai scelto <strong class="${isUp ? 'is-up' : 'is-down'}">${isUp ? HIGHER_ARROW_UP_SVG : HIGHER_ARROW_DOWN_SVG} ${escapeHtml(out.choiceLabel)}</strong></p>`
    }
    pointsHtml = `<div class="higher-points-pill is-win tabular">+${out.pointsDelta} ${out.pointsDelta === 1 ? 'punto' : 'punti'}</div>`
  } else if (status === 'wrong') {
    badgeHtml = `<div class="higher-outcome-badge is-wrong">${HIGHER_WRONG_SVG}</div>`
    titleText =
      out.solutionLabel ??
      (comp ? (comp.correctPick === 'higher' ? 'Era più alto!' : 'Era più basso!') : 'Non ci hai preso')
    if (out.choiceLabel) {
      const isUp = comp?.playerPick === 'higher' || /alto/i.test(out.choiceLabel)
      sublineHtml = `<p class="higher-choice-recap">Hai scelto <strong class="${isUp ? 'is-up' : 'is-down'}">${isUp ? HIGHER_ARROW_UP_SVG : HIGHER_ARROW_DOWN_SVG} ${escapeHtml(out.choiceLabel)}</strong></p>`
    }
    pointsHtml = `<div class="higher-points-pill is-zero tabular">0 punti</div>`
  } else if (status === 'missed') {
    badgeHtml = `<div class="higher-outcome-badge is-missed">${HIGHER_CLOCK_SVG}</div>`
    titleText = 'Tempo scaduto'
    if (out.solutionLabel) {
      sublineHtml = `<p class="higher-choice-recap">${escapeHtml(out.solutionLabel)}</p>`
    }
    pointsHtml = `<div class="higher-points-pill is-zero tabular">0 punti</div>`
  } else {
    badgeHtml = `<div class="higher-outcome-badge is-spectator">${HIGHER_TV_WAIT_SVG}</div>`
    titleText = snap.spectator ? 'Sei in pausa' : 'Turno già aperto'
    sublineHtml = `<p class="higher-choice-recap">Giochi dal prossimo confronto.</p>`
  }

  let comparisonHtml = ''
  if (comp) {
    const metricInfo = describeHigherMetric(comp.metricLabel, comp.periodLabel)
    const valAText = formatHigherValueText(comp.valueA, comp.metricLabel)
    const valBText = formatHigherValueText(comp.valueB, comp.metricLabel)
    comparisonHtml = `
      <div class="higher-compare-box">
        <div class="higher-compare-row">
          <span class="higher-compare-term">${escapeHtml(comp.termA)}</span>
          <strong class="higher-compare-val tabular">${escapeHtml(valAText)}</strong>
        </div>
        <div class="higher-compare-row is-target ${comp.correctPick === 'higher' ? 'is-up' : 'is-down'}">
          <span class="higher-compare-term">${escapeHtml(comp.termB)}</span>
          <strong class="higher-compare-val tabular">${escapeHtml(valBText)}</strong>
        </div>
      </div>
      <div class="higher-compare-metric">${escapeHtml(metricInfo.shortMetric)}</div>
    `
  }

  let peersHtml = ''
  const allPeers = status === 'correct' || status === 'wrong' ? (out.peers ?? []) : []
  const peersTotal = Math.max(allPeers.length, out.peersTotalCount ?? allPeers.length)
  if ((status === 'correct' || status === 'wrong') && allPeers.length > 0) {
    const shownPeers = allPeers.slice(0, 2)
    const extraCount = Math.max(0, peersTotal - shownPeers.length)
    const verb =
      status === 'correct'
        ? peersTotal === 1
          ? 'ha indovinato.'
          : 'hanno indovinato.'
        : peersTotal === 1
          ? 'ha scelto così.'
          : 'hanno scelto così.'
    let namesSummary: string
    if (shownPeers.length === 1 && extraCount === 0) {
      namesSummary = `Anche <strong>${escapeHtml(shownPeers[0]!.name)}</strong> ${verb}`
    } else if (shownPeers.length === 2 && extraCount === 0) {
      namesSummary = `Anche <strong>${escapeHtml(shownPeers[0]!.name)}</strong> e <strong>${escapeHtml(shownPeers[1]!.name)}</strong> ${verb}`
    } else {
      const lead = shownPeers.map((p) => `<strong>${escapeHtml(p.name)}</strong>`).join(', ')
      namesSummary = `Anche ${lead} e altri <strong>${extraCount}</strong> ${verb}`
    }

    peersHtml = `
      <div class="higher-peers-block">
        <div class="higher-peers-avatars">
          ${shownPeers.map(renderPeerAvatarHtml).join('')}
          ${extraCount > 0 ? `<span class="higher-peers-more tabular">+${extraCount}</span>` : ''}
        </div>
        <p class="higher-peers-caption">${namesSummary}</p>
      </div>
    `
  }

  const footerText =
    snap.phase === 'standings'
      ? 'Classifica sulla TV'
      : snap.questionIndex && snap.questionTotal && snap.questionIndex >= snap.questionTotal
        ? 'Classifica in arrivo sulla TV'
        : 'Prossimo confronto sulla TV'

  const cardHtml = `
    ${snap.paused ? `<div class="status-banner status-warn" style="padding:8px 12px; font-size:13px; text-align:center;">Partita in pausa</div>` : ''}
    <div class="higher-outcome-head">
      ${badgeHtml}
      <h2 class="higher-outcome-title">${escapeHtml(titleText)}</h2>
      ${sublineHtml}
      ${pointsHtml}
    </div>
    ${comparisonHtml}
    ${peersHtml}
  `
  return renderHigherShell(snap, cardHtml, footerText)
}

function renderActivePrompt(snap: PlayerSnapshot, secs: number | null): string {
  const prompt = snap.prompt

  if (prompt.kind === 'money') {
    return estimate(draftInput, secs, answerError, sendingAnswer, Boolean(answerError && pendingCommandId))
  }

  if (snap.game === 'higher' && prompt.kind === 'buttons') {
    return renderHigherOpenCard(snap, secs)
  }

  if (prompt.kind === 'buttons') {
    return `
      <div class="phone-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">Scegli</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        ${prompt.title ? `<h2 style="margin:0; font-size:20px;">${escapeHtml(prompt.title)}</h2>` : ''}
        ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
        <div style="display:flex; flex-direction:column; gap:12px;">
          ${prompt.choices
            .map(
              (c, idx) => `
            <button type="button" class="btn ${snap.game==='cups'||idx === 0 ? 'btn-primary' : 'btn-accent'}" data-choice-id="${escapeHtml(c.id)}" ${sendingAnswer ? 'disabled' : ''}>
              ${escapeHtml(c.label)}
            </button>
          `,
            )
            .join('')}
        </div>
      </div>
    `
  }

  if (prompt.kind === 'percent') {
    return `
      <div class="phone-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">Hot Take · Passo 2</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <h2 style="margin:0; font-size:20px;">Quale percentuale ha votato sì?</h2>
        <div style="text-align:center; font-size:44px; font-weight:900; color:#006e90;" class="tabular" id="percent-readout">${percentDraft}%</div>
        <input aria-label="Percentuale di sì" id="percent-slider" style="--fill:${percentDraft}%" class="percent-slider" type="range" min="0" max="100" step="1" value="${percentDraft}" />
        ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
        <button type="button" class="btn btn-primary" id="percent-submit-btn" ${sendingAnswer ? 'disabled' : ''}>
          ${sendingAnswer ? 'Invio…' : 'Conferma percentuale'}
        </button>
      </div>
    `
  }

  if (prompt.kind === 'text') {
    return `
      <div class="phone-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">${snap.game === 'song' ? 'Indovina la canzone' : 'Mente alveare'}</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <h2 style="margin:0; font-size:20px;">${escapeHtml(prompt.title ?? 'Scrivi la tua risposta')}</h2>
        <input aria-label="La tua risposta" enterkeyhint="send" id="text-answer-input" class="text-input" type="text" maxlength="${prompt.maxLength}" placeholder="${escapeHtml(prompt.placeholder ?? '')}" value="${escapeHtml(draftInput)}" autocomplete="off" />
        ${answerError ? `<div class="status-banner status-error">${escapeHtml(answerError)}</div>` : ''}
        <button type="button" class="btn btn-primary" id="text-submit-btn" ${sendingAnswer ? 'disabled' : ''}>
          ${sendingAnswer ? 'Invio…' : 'Invia'}
        </button>
      </div>
    `
  }

  if (prompt.kind === 'cards') {
    return `
      <div class="phone-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">Intermezzo · Casse</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <h2 style="margin:0; font-size:20px;">Scegli una cassa!</h2>
        <div class="chest-grid">
          ${[0, 1, 2]
            .map(
              (slot) => `
            <button type="button" class="chest-btn" data-chest-slot="${slot}" ${sendingAnswer ? 'disabled' : ''}>
              <span style="font-size:28px;">📦</span>
              <span>Cassa ${slot + 1}</span>
            </button>
          `,
            )
            .join('')}
        </div>
      </div>
    `
  }

  if (prompt.kind === 'bandScratch') {
    const meta = BAND_META[prompt.symbol]
    return `
      <div class="phone-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">La slot delle bande</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <h2 style="margin:0; font-size:20px;">${prompt.revealed ? 'Ecco la tua banda!' : 'Per chi farai il tifo?'}</h2>
        <div class="scratch-ticket ${prompt.revealed ? 'revealed' : ''}">
          ${
            prompt.revealed
              ? `
            <img src="/assets/icons/party/${prompt.symbol}.webp" class="my-fruit" alt="">
            <div style="font-size:24px; font-weight:900;">${escapeHtml(meta.label)}</div>
            <div style="font-size:14px; color:var(--ink-muted);">Tifa per ${prompt.symbol === 'lemon' ? 'i' : 'le'} ${escapeHtml(meta.plural.toLowerCase())}!</div>
          `
              : `
            <div class="scratch-panel" aria-hidden="true"><b>?</b></div>
            <div style="font-weight:800;">Strofina qui o tocca Scopri</div>
            <button type="button" class="btn btn-primary" data-band-action="reveal" ${sendingAnswer ? 'disabled' : ''}>Scopri</button>
          `
          }
        </div>
      </div>
    `
  }

  if (prompt.kind === 'bandSpin') {
    const meta = BAND_META[prompt.symbol]
    return `
      <div class="phone-card" style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">La slot delle bande</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <img src="/assets/icons/party/${prompt.symbol}.webp" class="my-fruit" alt="">
        <h2 style="margin:0; font-size:22px;">Tifa per ${prompt.symbol === 'lemon' ? 'i' : 'le'} ${escapeHtml(meta.plural.toLowerCase())}!</h2>
        ${
          prompt.canSpin
            ? `<button type="button" class="btn btn-accent" data-band-action="spin" ${sendingAnswer ? 'disabled' : ''}>Trascina in giù o tocca per girare</button>`
            : `<p style="margin:0; color:var(--ink-muted);">Guarda i rulli sulla TV!</p>`
        }
      </div>
    `
  }

  if (prompt.kind === 'clue') {
    return `
      <div class="phone-card" style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="pill">Sfumature · Sei il suggeritore!</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <h2 style="margin:0; font-size:20px;">Di’ 1 o 2 parole a voce per questo colore:</h2>
        <div class="hues-clue-swatch" style="background:${escapeHtml(prompt.swatch)};"></div>
        <p style="margin:0; font-size:13px; color:var(--ink-muted);">Nessun altro vede questo riquadro. Premi quando hai detto l’indizio!</p>
        <button type="button" class="btn btn-primary" data-hues-clue-ready="1" ${sendingAnswer ? 'disabled' : ''}>
          ${sendingAnswer ? 'Invio…' : 'Indizio dato!'}
        </button>
      </div>
    `
  }

  if (prompt.kind === 'grid') {
    return `
      <div class="phone-card" style="align-items:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
          <span class="pill">Sfumature · Scegli la casella</span>
          <span data-countdown class="pill tabular">${secs !== null ? `${secs} s` : ''}</span>
        </div>
        <div class="hues-grid">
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
        <div style="font-size:12px; color:var(--ink-muted); text-align:center;">
          Gli schermi possono mostrare i colori in modo leggermente diverso.
        </div>
      </div>
    `
  }

  return `
    <div class="phone-card">
      <h2 style="margin:0; font-size:20px;">${escapeHtml(prompt.kind === 'wait' ? prompt.message : 'Guarda la TV.')}</h2>
    </div>
  `
}

function renderInSession(snap: PlayerSnapshot): string {
  const av = getAvatar(snap.avatarId)
  const secs = clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs)

  let bodyHtml = priceMessage(snap)
  if (bodyHtml) {
    // Price-specific receipt, introduction or personal difference.
  } else if (snap.phase === 'open' && !snap.paused && snap.prompt.kind !== 'wait') {
    bodyHtml = renderActivePrompt(snap, secs)
  } else if (snap.answered && (snap.phase === 'open' || snap.phase === 'locked')) {
    if (snap.game === 'higher') {
      const cardHtml = `
        <div class="higher-outcome-head">
          <div class="higher-outcome-badge is-correct">${HIGHER_CHECK_SVG}</div>
          <h2 class="higher-outcome-title">Scelta inviata!</h2>
          <p class="higher-choice-recap">Guarda la TV per scoprire il verdetto.</p>
          ${secs !== null && snap.phase === 'open' ? `<span data-countdown class="higher-phone-timer tabular ${secs <= 5 ? 'urgent' : ''}">${secs} s</span>` : ''}
        </div>
      `
      bodyHtml = renderHigherShell(snap, cardHtml, 'In attesa degli altri')
    } else {
      bodyHtml = `
        <div class="phone-card">
          <div class="status-banner status-ok">Ricevuta. Guarda la TV!</div>
          <p style="margin:0; color:var(--ink-muted); font-size:15px;">
            Risposta confermata.
          </p>
          ${secs !== null && snap.phase === 'open' ? `<div class="pill tabular" style="align-self:flex-start;">Tempo rimasto <span data-countdown>${secs} s</span></div>` : ''}
        </div>
      `
    }
  } else if (
    snap.lastOutcome &&
    snap.lastOutcome.game === 'higher' &&
    (snap.phase === 'reveal' || snap.phase === 'standings')
  ) {
    bodyHtml = renderHigherOutcomeCard(snap, snap.lastOutcome)
  } else if (
    snap.lastOutcome &&
    (snap.phase === 'reveal' || snap.phase === 'standings' || snap.phase === 'end')
  ) {
    const out = snap.lastOutcome
    const totalPlayers = out.playerCount ?? snap.playerCount ?? 1
    bodyHtml = `
      <div class="phone-card">
        ${snap.phase === 'end' ? `<span class="pill">Risultato finale</span>` : ''}
        <h2 style="margin:0; font-size:26px;" class="tabular">+${out.pointsDelta} punti</h2>
        <div style="font-size:15px; font-weight:700;">${escapeHtml(out.summary)}</div>
        <div style="font-size:15px; color:var(--ink-muted);">
          Totale: <strong class="tabular">${out.totalPoints} pt</strong> · Posizione: <strong>${out.rank}°${out.tied && totalPlayers > 1 ? ' (pari merito)' : ''}</strong>
        </div>
      </div>
    `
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
        ${
          snap.phase !== 'end'
            ? `<button type="button" class="btn ${snap.spectator ? 'btn-primary' : 'btn-ghost'}" data-toggle-spectator="${snap.spectator ? '0' : '1'}">
                ${snap.spectator ? 'Rientro in gioco dal prossimo quesito' : 'Faccio una pausa'}
              </button>`
            : ''
        }
      </div>
      ${
        snap.phase === 'lobby'
          ? `
        <div class="phone-card">
          <div style="font-weight:900; font-size:15px;">Lascia un Hot Take anonimo (facoltativo)</div>
          <input id="guest-take-input" class="text-input" type="text" maxlength="140" placeholder="Es. Il caffè decaffeinato è inutile…" value="${escapeHtml(guestTakeDraft)}" />
          ${guestTakeSentMsg ? `<div class="status-banner status-ok">${escapeHtml(guestTakeSentMsg)}</div>` : ''}
          <button type="button" class="btn btn-secondary" id="guest-take-btn">Invia in anonimo</button>
        </div>
      `
          : ''
      }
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
          <div data-player-name style="font-weight:900; font-size:15px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(snap.playerName)}</div>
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
    ${snap.game && GAME_ICONS[snap.game] && snap.game !== 'price' && snap.game !== 'cards' && snap.game !== 'higher' && ['intro', 'open'].includes(snap.phase) ? `<img class="game-token" alt="" src="${GAME_ICONS[snap.game]}">` : ''}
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
  } else if (target.id === 'text-answer-input') {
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
  }
})

phoneMain.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && !ev.isComposing) {
    const target = ev.target as HTMLElement
    if (target.id === 'player-name-input') attemptJoin(checkInName, selectedAvatar)
    else if (target.id === 'price-money-input') submitEstimate()
    else if (target.id === 'text-answer-input') submitTextAnswer()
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
    renderMain()
  }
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
    renderMain()
    return
  }
  if (storedProfile) {
    attemptJoin(storedProfile.name, storedProfile.avatarId, storedProfile.resumeToken)
  }
})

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
