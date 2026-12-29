import '../shared/styles/handset.css'
import type { HostInfoResponse, PairErrorResponse, PairResponse, PlayableId } from '../../shared/contracts.js'
import {
  createRegiaLiveState,
  handleRegiaLiveClick,
  renderRegiaLivePanels,
  type AdminSnapshot,
} from '../shared/regia-ui.js'
import { createClientSocket, escapeHtml, makeCommandId, ServerClockSync } from '../shared/socket.js'

const STORAGE_ADMIN_TOKEN_KEY = 'botto.admin.token.v1'

const appRoot = document.getElementById('app')!
const socket = createClientSocket()
const clock = new ServerClockSync()
const regiaState = createRegiaLiveState()

let adminToken: string | null = sessionStorage.getItem(STORAGE_ADMIN_TOKEN_KEY)
let adminSnapshot: AdminSnapshot | null = null
let hostInfo: HostInfoResponse | null = null
let pairCode = ''
let pairError: string | null = null
let awaitingSnapshot = false
let pairingInFlight = false
let selectedSingleGame: PlayableId = 'price'
let connected = false

async function refreshHostInfo(): Promise<void> {
  if (!adminToken) return
  try {
    const res = await fetch('/api/host-info', {
      headers: { 'x-admin-token': adminToken },
    })
    if (res.ok) {
      hostInfo = (await res.json()) as HostInfoResponse
      const avail = hostInfo.availableGames
      if (avail.length > 0 && !avail.some((g) => g.id === selectedSingleGame)) {
        selectedSingleGame = avail[0]!.id
      }
      render()
    }
  } catch {
    // Ignora errori rete temporanei
  }
}

async function sendSessionCommand(body: Record<string, unknown>): Promise<void> {
  if (!adminToken || regiaState.busy) return
  regiaState.busy = true
  regiaState.feedback = null
  render()
  try {
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-token': adminToken,
      },
      body: JSON.stringify({ commandId: makeCommandId('adm-sess'), ...body }),
    })
    const data = (await res.json()) as { ok: boolean; message?: string }
    regiaState.feedback = data.ok ? 'Sessione aggiornata.' : (data.message ?? 'Operazione non riuscita.')
    socket.emit('resync', { role: 'admin' })
    await refreshHostInfo()
  } catch {
    regiaState.feedback = 'Errore di rete verso il server locale.'
  } finally {
    regiaState.busy = false
    render()
  }
}

function pairWith(code: string, token?: string): void {
  if (pairingInFlight) return
  pairingInFlight = true
  pairError = null
  const btn = appRoot.querySelector<HTMLButtonElement>('#admin-pair-btn')
  if (btn) btn.disabled = true
  socket.emit('pair', { code, adminToken: token }, (res: PairResponse | PairErrorResponse) => {
    pairingInFlight = false
    if (res.ok) {
      adminToken = res.adminToken
      sessionStorage.setItem(STORAGE_ADMIN_TOKEN_KEY, res.adminToken)
      pairCode = ''
      awaitingSnapshot = adminSnapshot === null
      socket.emit('resync', { role: 'admin' })
      void refreshHostInfo()
    } else {
      adminToken = null
      awaitingSnapshot = false
      sessionStorage.removeItem(STORAGE_ADMIN_TOKEN_KEY)
      pairError = res.message
    }
    render()
  })
}

function render(): void {
  const paired = Boolean(adminToken)
  if (!paired) {
    const existingInput = appRoot.querySelector<HTMLInputElement>('#admin-code-input')
    const existingBtn = appRoot.querySelector<HTMLButtonElement>('#admin-pair-btn')
    if (existingInput && existingBtn && !pairError && !appRoot.querySelector('.status-error')) {
      // Aggiorna lo stato del pulsante in-place senza distruggere il DOM durante la connessione socket
      existingBtn.disabled = !connected || pairingInFlight
      return
    }
    appRoot.innerHTML = `
      <div class="admin-wrap">
        <div class="phone-header">
          <div class="brand-mark" style="font-size:28px;">BOTTO!</div>
          <span class="pill">Regia privata</span>
        </div>

        <div class="phone-card">
          <h1 style="margin:0; font-size:24px;">Abbina la regia</h1>
          <p style="margin:0; color:var(--ink-muted); font-size:15px;">
            Inserisci il codice a 6 cifre mostrato nella console del PC. Non compare mai sulla TV pubblica.
          </p>
          ${pairError ? `<div class="status-banner status-error">${escapeHtml(pairError)}</div>` : ''}
          <input id="admin-code-input" class="text-input tabular" type="text" inputmode="numeric" maxlength="6" aria-label="Codice regia" placeholder="Codice a 6 cifre" value="${escapeHtml(pairCode)}" />
          <button id="admin-pair-btn" class="btn btn-primary" ${!connected || pairingInFlight ? 'disabled' : ''}>Abbina</button>
        </div>
      </div>
    `
    return
  }

  const snap = adminSnapshot
  const secs = snap ? clock.remainingSeconds(snap.closesAtMs, snap.paused, snap.remainingMs) : null
  const availableGames = hostInfo?.availableGames ?? [
    { id: 'price' as PlayableId, title: 'Il prezzo giusto', subtitle: '', minimumPlayers: 2, iconPath: '' },
  ]

  appRoot.innerHTML = `
    <div class="admin-wrap">
      <div class="phone-header">
        <div class="brand-mark" style="font-size:28px;">BOTTO!</div>
        <span class="pill">Regia attiva</span>
      </div>

      ${regiaState.feedback ? `<div class="status-banner status-ok">${escapeHtml(regiaState.feedback)}</div>` : ''}

      ${
        !snap && awaitingSnapshot
          ? `
        <div class="phone-card">
          <h2 style="margin:0; font-size:22px;">Sincronizzazione regia…</h2>
          <p style="margin:0; color:var(--ink-muted);">Collegamento allo stato della sala in corso.</p>
        </div>
      `
          : !snap
          ? `
        <div class="phone-card">
          <h2 style="margin:0; font-size:22px;">Nessuna sala aperta</h2>
          <p style="margin:0; color:var(--ink-muted);">Avvia una modalità da qui (rispetta le Impostazioni salvate sul PC).</p>
          <button class="btn btn-primary" data-sess-action="start-party" ${regiaState.busy ? 'disabled' : ''}>Apri Serata</button>
          <div style="display:flex; gap:8px; align-items:center;">
            <select id="admin-single-game" class="text-input" style="flex:1; min-height:46px; font-size:15px;">
              ${availableGames
                .map(
                  (g) =>
                    `<option value="${escapeHtml(g.id)}" ${g.id === selectedSingleGame ? 'selected' : ''}>${escapeHtml(g.title)} (min ${g.minimumPlayers})</option>`,
                )
                .join('')}
            </select>
            <button class="btn btn-secondary" data-sess-action="start-single" ${regiaState.busy ? 'disabled' : ''}>Apri</button>
          </div>
          ${
            hostInfo?.resumableParty
              ? `<button class="btn btn-accent" data-sess-action="resume-party" data-session-id="${escapeHtml(hostInfo.resumableParty.sessionId)}" ${regiaState.busy ? 'disabled' : ''}>Riprendi Serata salvata</button>`
              : ''
          }
          <button class="btn btn-ghost" data-admin-test-audio="1" ${regiaState.busy ? 'disabled' : ''}>Prova audio TV</button>
        </div>
      `
          : renderRegiaLivePanels(snap, {
              expanded: regiaState.expanded,
              busy: regiaState.busy,
              remainingSeconds: secs,
              selectedMergeGroups: regiaState.selectedMergeGroups,
              issuedRebindInfo: regiaState.issuedRebindInfo,
              showSessionLifecycleButtons: true,
            })
      }
    </div>
  `
}

appRoot.addEventListener('input', (ev) => {
  const target = ev.target as HTMLElement
  if (target.id === 'admin-code-input') {
    pairCode = (target as HTMLInputElement).value
  } else if (target.id === 'admin-single-game') {
    selectedSingleGame = (target as HTMLSelectElement).value as PlayableId
  }
})

appRoot.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement
  if (target.closest('#admin-pair-btn')) {
    const liveCode = appRoot.querySelector<HTMLInputElement>('#admin-code-input')?.value ?? pairCode
    pairCode = liveCode
    pairWith(liveCode.trim())
    return
  }

  if (handleRegiaLiveClick(target, socket, adminSnapshot, regiaState, render)) {
    return
  }

  const sess = target.closest<HTMLElement>('[data-sess-action]')
  if (sess?.dataset.sessAction) {
    const act = sess.dataset.sessAction
    const sessionId = sess.dataset.sessionId
    if (act === 'start-party') {
      if (
        hostInfo?.resumableParty &&
        !confirm('Iniziare una nuova serata invece di riprendere la precedente?')
      )
        return
      const partySettings = hostInfo?.settings?.party
      const availableIds = new Set((hostInfo?.availableGames ?? []).map((g) => g.id))
      const enabled = partySettings?.enabledGames ?? [
        'higher',
        'price',
        'takes',
        'herd',
        'hues',
        'song',
        'cups',
      ]
      const partyGames = enabled.filter((id) => availableIds.size === 0 || availableIds.has(id))
      void sendSessionCommand({
        action: 'start',
        mode: { kind: 'party' },
        partyGames: partyGames.length > 0 ? partyGames : ['higher', 'price', 'takes', 'herd'],
        partyLength: partySettings?.partyLength ?? 'short',
        intermezzo: partySettings?.intermezzo ?? 'bandSlot',
        comebackBonus: partySettings?.comebackBonus ?? true,
        enableFinale: true,
        questionCount: partySettings?.questionsPerRound ?? 4,
      })
    } else if (act === 'start-single') {
      const qCount = hostInfo?.settings?.party?.questionsPerRound ?? 1
      void sendSessionCommand({
        action: 'start',
        mode: { kind: 'single', game: selectedSingleGame },
        questionCount: Math.max(1, Math.min(6, qCount)),
      })
    } else if (act === 'resume-party' && sessionId) {
      void sendSessionCommand({ action: 'resumeSession', sessionId })
    } else if (act === 'rematch' && sessionId) {
      void sendSessionCommand({ action: 'rematch', sessionId })
    } else if (act === 'return-home' && sessionId) {
      if (!confirm('Chiudere la sala e tornare alla Home?')) return
      void sendSessionCommand({ action: 'returnToLobby', sessionId })
    }
  }
})

socket.on('connect', () => {
  connected = true
  if (adminToken) {
    pairWith('', adminToken)
  } else {
    render()
  }
})

socket.on('disconnect', () => {
  connected = false
  render()
})

socket.on('snapshot', (snap: AdminSnapshot | null) => {
  if (snap) clock.update(snap.serverNowMs)
  adminSnapshot = snap
  awaitingSnapshot = false
  render()
})

socket.on('session:changed', () => {
  if (adminToken) {
    socket.emit('resync', { role: 'admin' })
    void refreshHostInfo()
  }
})

render()

setInterval(() => {
  const t = appRoot.querySelector('[data-admin-time]'),
    s = adminSnapshot
  if (t && s) t.textContent = (clock.remainingSeconds(s.closesAtMs, s.paused, s.remainingMs) ?? '–') + ' s'
}, 250)
