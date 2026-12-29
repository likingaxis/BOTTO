import type { Socket } from 'socket.io-client'
import type { Receipt, Snapshot } from '../../shared/contracts.js'
import { face, getAvatar } from './avatars.js'
import { escapeHtml, makeCommandId } from './socket.js'

export type AdminSnapshot = Extract<Snapshot, { role: 'admin' }>

export interface RegiaLiveState {
  expanded?: string
  busy: boolean
  feedback: string | null
  selectedMergeGroups: Set<string>
  issuedRebindInfo: { playerName: string; code: string } | null
}

export function createRegiaLiveState(): RegiaLiveState {
  return {
    busy: false,
    feedback: null,
    selectedMergeGroups: new Set<string>(),
    issuedRebindInfo: null,
  }
}

export interface RegiaRenderOptions {
  expanded?: string
  busy: boolean
  remainingSeconds: number | null
  selectedMergeGroups: ReadonlySet<string>
  issuedRebindInfo: { playerName: string; code: string } | null
  showSessionLifecycleButtons: boolean
}

export function handleRegiaLiveClick(
  target: HTMLElement,
  socket: Socket,
  snap: AdminSnapshot | null,
  state: RegiaLiveState,
  onChange: () => void,
): boolean {
  const guest = target.closest<HTMLElement>('[data-player-actions]')?.dataset.playerActions
  if (guest) {
    state.expanded = state.expanded === guest ? undefined : guest
    onChange()
    return true
  }
  const mergeBox = target.closest<HTMLInputElement>('[data-merge-group]')
  if (mergeBox?.dataset.mergeGroup) {
    const id = mergeBox.dataset.mergeGroup
    if (mergeBox.checked) state.selectedMergeGroups.add(id)
    else state.selectedMergeGroups.delete(id)
    onChange()
    return true
  }

  if (target.closest('[data-admin-merge-btn]')) {
    if (!snap || state.busy || !snap.roundId || state.selectedMergeGroups.size < 2) return true
    state.busy = true
    state.feedback = null
    onChange()
    socket.emit(
      'admin',
      {
        kind: 'admin',
        sessionId: snap.sessionId,
        commandId: makeCommandId('ctrl-merge'),
        expectedRevision: snap.revision,
        action: 'merge',
        roundId: snap.roundId,
        groupIds: [...state.selectedMergeGroups],
      },
      (receipt: Receipt) => {
        state.busy = false
        state.selectedMergeGroups.clear()
        state.feedback = receipt.ok ? 'Gruppi sinonimi uniti.' : `Fusione respinta: ${receipt.code}.`
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  const ctrl = target.closest<HTMLElement>('[data-ctrl]')
  if (ctrl?.dataset.ctrl) {
    const action = ctrl.dataset.ctrl as
      | 'startRound'
      | 'pause'
      | 'resume'
      | 'skip'
      | 'extendReveal10'
      | 'finishAtBreak'
      | 'extend15'
    if (!snap || state.busy) return true
    if (action === 'finishAtBreak' && !window.confirm('Passare al finale alla prossima pausa?')) return true
    state.busy = true
    state.feedback = null
    onChange()
    socket.emit(
      'admin',
      {
        kind: 'admin',
        sessionId: snap.sessionId,
        commandId: makeCommandId(`ctrl-${action}`),
        expectedRevision: snap.revision,
        action,
      },
      (receipt: Receipt) => {
        state.busy = false
        state.feedback = receipt.ok
          ? {
              startRound: 'Si parte!',
              pause: 'Partita in pausa.',
              resume: 'Si riprende!',
              skip: snap.phase === 'reveal' || snap.phase === 'standings' ? 'Avanti!' : 'Fase saltata.',
              extendReveal10: '+10 secondi aggiunti!',
              finishAtBreak: 'Finale alla prossima pausa.',
              extend15: 'Blocco aggiunto.',
            }[action]
          : `Respinto: ${receipt.code}.`
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  const qrBtn = target.closest<HTMLElement>('[data-toggle-qr]')
  if (qrBtn?.dataset.toggleQr !== undefined) {
    if (!snap || state.busy) return true
    const nextValue = qrBtn.dataset.toggleQr === '1'
    state.busy = true
    onChange()
    socket.emit(
      'admin',
      {
        kind: 'admin',
        sessionId: snap.sessionId,
        commandId: makeCommandId('ctrl-qr'),
        expectedRevision: snap.revision,
        action: 'toggleQr',
        value: nextValue,
      },
      (receipt: Receipt) => {
        state.busy = false
        state.feedback = receipt.ok
          ? nextValue
            ? 'QR mostrato sulla TV.'
            : 'QR nascosto.'
          : `Respinto: ${receipt.code}.`
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  const rebindBtn = target.closest<HTMLElement>('[data-rebind-player]')
  if (rebindBtn?.dataset.rebindPlayer) {
    if (state.busy) return true
    state.busy = true
    onChange()
    socket.emit(
      'admin:rebindCode',
      { playerId: rebindBtn.dataset.rebindPlayer },
      (res: { ok: boolean; playerName?: string; code?: string; message?: string }) => {
        state.busy = false
        if (res.ok && res.code && res.playerName) {
          state.issuedRebindInfo = { playerName: res.playerName, code: res.code }
          state.feedback = `Codice recupero monouso generato per ${res.playerName}: ${res.code} (valido 5 min).`
        } else {
          state.feedback = res.message ?? 'Impossibile generare il codice.'
        }
        onChange()
      },
    )
    return true
  }

  const adjBtn = target.closest<HTMLElement>('[data-adj-player]')
  if (adjBtn?.dataset.adjPlayer && adjBtn.dataset.adjDelta) {
    if (state.busy) return true
    const delta = Number(adjBtn.dataset.adjDelta)
    const commandId = makeCommandId('live-adj')
    state.busy = true
    onChange()
    socket.emit(
      'admin:adjustPoints',
      { playerId: adjBtn.dataset.adjPlayer, delta, commandId },
      (res: {
        ok: boolean
        playerName?: string
        points?: number
        appliedDelta?: number
        message?: string
      }) => {
        state.busy = false
        const eff = res.appliedDelta ?? delta
        state.feedback = res.ok
          ? `Punteggio ${res.playerName}: ${eff > 0 ? `+${eff}` : eff} pt (totale ${res.points} pt).`
          : (res.message ?? 'Impossibile modificare i punti.')
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  const renameBtn = target.closest<HTMLElement>('[data-rename-player]')
  if (renameBtn?.dataset.renamePlayer) {
    if (state.busy) return true
    const currentName = renameBtn.dataset.playerName ?? ''
    const next = window.prompt(`Nuovo nome per "${currentName}":`, currentName)
    if (!next || next.trim() === currentName) return true
    const commandId = makeCommandId('live-ren')
    state.busy = true
    onChange()
    socket.emit(
      'admin:renamePlayer',
      { playerId: renameBtn.dataset.renamePlayer, name: next.trim(), commandId },
      (res: { ok: boolean; name?: string; message?: string }) => {
        state.busy = false
        state.feedback = res.ok
          ? `Giocatore rinominato in "${res.name}".`
          : (res.message ?? 'Errore rinomina.')
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  const removeBtn = target.closest<HTMLElement>('[data-remove-player]')
  if (removeBtn?.dataset.removePlayer) {
    if (state.busy) return true
    const name = removeBtn.dataset.playerName ?? ''
    if (!window.confirm(`Rimuovere "${name}" dalla sala (es. duplicato/fantasma)?`)) return true
    const commandId = makeCommandId('live-rem')
    state.busy = true
    onChange()
    socket.emit(
      'admin:removePlayer',
      { playerId: removeBtn.dataset.removePlayer, commandId },
      (res: { ok: boolean; playerName?: string; message?: string }) => {
        state.busy = false
        state.feedback = res.ok
          ? `"${res.playerName}" rimosso dalla sala.`
          : (res.message ?? 'Errore rimozione.')
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  const discardBtn = target.closest<HTMLElement>('[data-discard-take]')
  if (discardBtn?.dataset.discardTake) {
    if (state.busy) return true
    const commandId = makeCommandId('live-disc')
    state.busy = true
    onChange()
    socket.emit(
      'admin:discardGuestTake',
      { takeId: discardBtn.dataset.discardTake, commandId },
      (res: { ok: boolean; message?: string }) => {
        state.busy = false
        state.feedback = res.ok
          ? 'Hot Take anonimo scartato dalla coda.'
          : (res.message ?? 'Impossibile scartare.')
        socket.emit('resync', { role: 'admin' })
        onChange()
      },
    )
    return true
  }

  if (target.closest('[data-admin-test-audio]')) {
    if (state.busy) return true
    socket.emit('admin:testAudio', {}, (res: { ok: boolean }) => {
      state.feedback = res.ok ? 'Segnale test audio inviato alla TV!' : 'Non autorizzato.'
      onChange()
    })
    return true
  }

  return false
}

/**
 * Markup condiviso tra la pagina dedicata `/admin` e il drawer Regia dentro il telefono (`/`).
 * Mantiene identici tutti i paracadute live (QR, Test Audio TV, fusione sinonimi,
 * moderazione anonima Hot Take, codice recupero 4 cifre, ±5 pt, rinomina, rimuovi).
 */
const phaseNames: Record<string, string> = {
  lobby: 'Sala',
  draw: 'Estrazione',
  intro: 'Regole',
  open: 'In gioco',
  locked: 'Stop',
  reveal: 'Risultato',
  standings: 'Classifica',
  break: 'Cambio blocco',
  awards: 'Pagelle',
  finale: 'Finale',
  end: 'Fine',
}
export function renderRegiaLivePanels(snap: AdminSnapshot, opts: RegiaRenderOptions): string {
  const {
    busy,
    remainingSeconds: secs,
    selectedMergeGroups,
    issuedRebindInfo,
    showSessionLifecycleButtons,
  } = opts
  const review = (snap.review && typeof snap.review === 'object' ? snap.review : null) as {
    kind?: string
    answeredCount?: number
    eligibleCount?: number
    itemTitle?: string
    termA?: string
    termB?: string
    metricLabel?: string
    periodLabel?: string
    sourceLabel?: string
    verificationDate?: string
    groups?: { groupId: string; label: string; count: number }[]
  } | null

  return `
    <div class="phone-card live-controls">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span class="pill">${snap.mode.kind === 'party' ? 'Serata' : 'Un gioco solo'} · ${escapeHtml(phaseNames[snap.phase] ?? snap.phase)}</span>
        ${snap.paused ? `<span class="pill pill-paused">IN PAUSA</span>` : ''}
        ${secs !== null ? `<span data-admin-time class="pill tabular">${secs} s</span>` : ''}
      </div>

      <div style="font-size:14px; color:var(--ink-muted);">
        ${snap.players.filter((p) => p.connected).length} connessi su ${snap.players.length} in sala
        ${snap.blockInfo && snap.blockInfo.totalBlocks > 1 ? `<br/>Blocco ${snap.blockInfo.currentBlock}/${snap.blockInfo.totalBlocks}${snap.blockInfo.lowReserveGames.length > 0 ? ` · Riserve basse: ${escapeHtml(snap.blockInfo.lowReserveGames.join(', '))}` : ''}` : ''}
        ${review?.itemTitle ? `<br/>Quesito: <strong>${escapeHtml(review.itemTitle)}</strong> (${review.answeredCount ?? 0}/${review.eligibleCount ?? 0})` : ''}
        ${
          review?.kind === 'higher' && (review.termA || review.sourceLabel || review.periodLabel)
            ? `<div style="margin-top:6px; padding:8px 10px; border-radius:12px; background:#eff8fd; border:1px solid #cde4f0; font-size:12px; line-height:1.35; color:#2b4c63;">
                ${review.termA && review.termB ? `<div><strong>${escapeHtml(review.termA)}</strong> vs <strong>${escapeHtml(review.termB)}</strong> (${review.answeredCount ?? 0}/${review.eligibleCount ?? 0})</div>` : ''}
                ${review.metricLabel ? `<div>Metrica: ${escapeHtml(review.metricLabel)}${review.periodLabel ? ` · ${escapeHtml(review.periodLabel)}` : ''}</div>` : review.periodLabel ? `<div>Periodo: ${escapeHtml(review.periodLabel)}</div>` : ''}
                ${review.sourceLabel ? `<div>Fonte: ${escapeHtml(review.sourceLabel)}${review.verificationDate ? ` (${escapeHtml(review.verificationDate)})` : ''}</div>` : ''}
              </div>`
            : ''
        }
      </div>

      <div class="live-actions">
        ${
          snap.phase === 'lobby'
            ? `<button class="btn btn-primary" data-ctrl="startRound" ${!snap.canStart || busy ? 'disabled' : ''}>
                ${snap.canStart ? 'Avvia partita' : `In attesa (minimo ${snap.minimumPlayers} giocatori)`}
              </button>`
            : ''
        }
        ${
          snap.actions.includes('pause')
            ? `<button class="btn btn-accent" data-ctrl="pause" ${busy ? 'disabled' : ''}>Pausa</button>`
            : ''
        }
        ${
          snap.actions.includes('resume')
            ? `<button class="btn btn-primary" data-ctrl="resume" ${busy ? 'disabled' : ''}>Riprendi</button>`
            : ''
        }
        ${
          snap.actions.includes('extendReveal10')
            ? `<button class="btn btn-primary" data-ctrl="extendReveal10" ${busy ? 'disabled' : ''}>Altri 10 s</button>`
            : ''
        }
        ${
          snap.actions.includes('skip')
            ? `<button class="btn ${snap.phase === 'reveal' || snap.phase === 'standings' ? 'btn-primary' : 'btn-secondary'}" data-ctrl="skip" ${busy ? 'disabled' : ''}>${snap.phase === 'reveal' || snap.phase === 'standings' ? 'Avanti' : 'Salta fase'}</button>`
            : ''
        }
        ${
          snap.actions.includes('toggleQr')
            ? `<button class="btn btn-secondary" data-toggle-qr="${snap.showQr ? '0' : '1'}" ${busy ? 'disabled' : ''}>
                ${snap.showQr ? 'Nascondi QR sulla TV' : 'Mostra QR sulla TV'}
              </button>`
            : ''
        }
        ${
          snap.actions.includes('extend15')
            ? `<button class="btn btn-secondary" data-ctrl="extend15" ${busy ? 'disabled' : ''}>+15 min · Un altro blocco</button>`
            : ''
        }
        ${
          snap.actions.includes('finishAtBreak')
            ? `<button class="btn btn-danger" data-ctrl="finishAtBreak" ${busy ? 'disabled' : ''}>Finale alla prossima pausa</button>`
            : ''
        }
        ${
          snap.phase === 'locked' && review?.kind === 'herd' && review.groups && review.groups.length >= 2
            ? `
          <div style="border-top:1px solid var(--border); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
            <div style="font-weight:800; font-size:14px;">Unisci sinonimi (gruppi anonimi)</div>
            ${review.groups
              .map(
                (g) => `
              <label style="display:flex; align-items:center; gap:8px; font-size:14px;">
                <input type="checkbox" data-merge-group="${escapeHtml(g.groupId)}" ${selectedMergeGroups.has(g.groupId) ? 'checked' : ''} />
                <strong>${escapeHtml(g.label)}</strong> (${g.count})
              </label>
            `,
              )
              .join('')}
            <button class="btn btn-primary" data-admin-merge-btn="1" ${selectedMergeGroups.size < 2 || busy ? 'disabled' : ''}>
              Unisci selezionati
            </button>
          </div>
        `
            : ''
        }
        <button class="btn btn-secondary" data-admin-test-audio="1" ${busy ? 'disabled' : ''}>Prova audio TV</button>
        ${
          showSessionLifecycleButtons
            ? `
          ${
            snap.phase === 'end' && snap.mode.kind === 'single'
              ? `<button class="btn btn-primary" data-sess-action="rematch" data-session-id="${escapeHtml(snap.sessionId)}" ${busy ? 'disabled' : ''}>Rivincita</button>`
              : ''
          }
          <button class="btn btn-ghost" data-sess-action="return-home" data-session-id="${escapeHtml(snap.sessionId)}" ${busy ? 'disabled' : ''}>Torna alla Home</button>
        `
            : ''
        }
      </div>
    </div>

    ${
      snap.guestTakes && snap.guestTakes.length > 0
        ? `
      <div class="phone-card">
        <div style="font-weight:900;">Hot Take ospiti in coda (${snap.guestTakes.length} · anonimi)</div>
        ${snap.guestTakes
          .map(
            (gt) => `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:12px; background:#f2f9fd;">
            <span style="font-size:14px; font-weight:700;">“${escapeHtml(gt.statement)}”</span>
            <button class="btn btn-danger" style="min-height:32px; padding:4px 10px; font-size:12px; flex-shrink:0;" data-discard-take="${escapeHtml(gt.id)}">Scarta</button>
          </div>
        `,
          )
          .join('')}
      </div>
    `
        : ''
    }

    <div class="phone-card live-roster">
      <div style="font-weight:900;">Giocatori (${snap.players.length})</div><small>Tocca un nome per gestire il profilo.</small>
      ${
        issuedRebindInfo
          ? `<div class="status-banner status-warn">Codice recupero per <strong>${escapeHtml(issuedRebindInfo.playerName)}</strong>: <strong class="tabular" style="font-size:20px;">${escapeHtml(issuedRebindInfo.code)}</strong></div>`
          : ''
      }
      ${
        snap.players.length === 0
          ? `<div style="color:var(--ink-muted); font-size:14px;">Nessun giocatore collegato.</div>`
          : snap.players
              .map((p) => {
                const av = getAvatar(p.avatarId)
                return `
                  <div style="display:flex; flex-direction:column; gap:6px; padding:8px 0; border-bottom:1px solid #e2eff6;">
                    <button class="manage-guest" data-player-actions="${escapeHtml(p.playerId)}" aria-expanded="${opts.expanded === p.playerId}">
                      <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                        <span class="avatar-badge" style="background:${av.bg}; width:32px; height:32px; font-size:16px;">${face(av)}</span>
                        <strong style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(p.name)}</strong>
                        ${p.spectator ? `<span class="pill">Pausa</span>` : ''}
                      </div>
                      <span class="tabular">${p.points} pt · ${p.connected ? '●' : '○'}</span>
                    </button>
                    <div class="manage-actions" ${opts.expanded === p.playerId ? '' : 'hidden'}>
                      <button class="btn btn-ghost" style="min-height:30px; padding:4px 9px; font-size:12px;" data-rebind-player="${escapeHtml(p.playerId)}">Recupero</button>
                      <button class="btn btn-ghost" style="min-height:30px; padding:4px 9px; font-size:12px;" data-adj-player="${escapeHtml(p.playerId)}" data-adj-delta="5">+5 pt</button>
                      <button class="btn btn-ghost" style="min-height:30px; padding:4px 9px; font-size:12px;" data-adj-player="${escapeHtml(p.playerId)}" data-adj-delta="-5">-5 pt</button>
                      <button class="btn btn-ghost" style="min-height:30px; padding:4px 9px; font-size:12px;" data-rename-player="${escapeHtml(p.playerId)}" data-player-name="${escapeHtml(p.name)}">Rinomina</button>
                      <button class="btn btn-danger" style="min-height:30px; padding:4px 9px; font-size:12px;" data-remove-player="${escapeHtml(p.playerId)}" data-player-name="${escapeHtml(p.name)}">Rimuovi</button>
                    </div>
                  </div>
                `
              })
              .join('')
      }
    </div>
  `
}
