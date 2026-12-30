import type { Snapshot } from '../../shared/contracts.js'
import { formatCentsEur, type PriceBoardView } from '../../games/price/public.js'
import { face, getAvatar } from '../shared/avatars.js'
import { escapeHtml as esc } from '../shared/socket.js'
import './price.css'

import { label } from '../../games/price/caption.js'

type TV = Extract<Snapshot, { role: 'tv' }>

function miniAvatar(player?: { name?: string; avatarId?: string; selfieUrl?: string | null }): string {
  const av = getAvatar(player?.avatarId ?? 'smile')
  const alt = esc(player?.name ?? 'Ospite')
  if (player?.selfieUrl) {
    return `<img class="avatar-photo pr-face" src="${esc(player.selfieUrl)}" alt="${alt}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex'" /><span class="avatar-badge pr-face" style="display:none;background:${av.bg}">${face(av)}</span>`
  }
  return `<span class="avatar-badge pr-face" style="background:${av.bg}">${face(av)}</span>`
}

function shopTitle() {
  const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
  const variant = query.get('logo')
  const id = variant === 'b' || variant === 'c' ? variant : 'a'
  return `<img class="pr-mark" src="/assets/icons/prezzo-${id}.svg" alt="Il prezzo giusto">`
}

function closest(v: TV, r: NonNullable<PriceBoardView['reveal']>) {
  const top = r.estimates.slice(0, 3)
  const hidden = r.estimates.filter(
    (e, i) => i >= 3 && Math.abs(e.diffCents) === Math.abs(top[2]!.diffCents),
  ).length
  return `<aside class="pr-award">
    <div class="pr-ticket"><small>Prezzo richiesto</small>
    <strong>${esc(formatCentsEur(r.targetPriceCents).replace(',00 ', ' '))}</strong></div>
    <section><h2>${top.length ? 'Le stime più vicine' : 'Nessuna stima'}</h2>
      ${top
        .map((e) => {
          const rank = 1 + top.findIndex((other) => Math.abs(other.diffCents) === Math.abs(e.diffCents))
          const player = v.players.find((p) => p.playerId === e.playerId)
          return `<div class="pr-line ${rank === 1 ? 'best' : ''}">
          <b>${rank}°</b>${miniAvatar(player)}<span>${esc(player?.name ?? 'Ospite')}</span><strong>${formatCentsEur(e.cents)}</strong></div>`
        })
        .join('')}
      ${hidden ? `<small>${hidden === 1 ? 'Un altro' : 'Altri ' + hidden} a pari merito al ${1 + top.findIndex((o) => Math.abs(o.diffCents) === Math.abs(top[2]!.diffCents))}° posto</small>` : ''}
    </section>
  </aside>`
}

function priceTags(v: TV, board: PriceBoardView) {
  return (board.preview ?? []).map(({ playerId, cents }) => {
    const player = v.players.find(p => p.playerId === playerId)
    return `<div class="pr-bid">
      <div>${miniAvatar(player)}<span>${esc(player?.name ?? 'Ospite')}</span></div>
      <strong>${formatCentsEur(cents).replace(',00 ', ' ')}</strong>
    </div>`
  }).join('')
}

function verdict(v: TV, r: NonNullable<PriceBoardView['reveal']>) {
  const count = r.closestPlayerIds.length
  if (!count) return 'Nessuna stima ricevuta'
  const exact = r.estimates[0]?.diffCents === 0
  if (count > 1) return exact ? `Prezzo esatto per ${count} giocatori!` : `Pari merito in ${count}!`
  const name = v.players.find(p => p.playerId === r.closestPlayerIds[0])?.name ?? 'Ospite'
  return esc(name) + (exact ? ' ha centrato il prezzo!' : ' si avvicina di più!')
}

// Preserve the same animation, image and HUD nodes across concurrent estimates.
export function priceView(root: HTMLElement, v: TV | null, secs: number | null, overlay: string) {
  const draw = v?.phase === 'draw' || v?.phase === 'finale'
  const b = v?.board as unknown as PriceBoardView | null
  if (
    !v ||
    v.game !== 'price' ||
    (!draw && (b?.kind !== 'price' || !['intro', 'open', 'locked', 'reveal'].includes(v.phase)))
  ) {
    delete root.dataset.priceKey
    return false
  }
  const phase = v.phase,
    intro = phase === 'intro',
    open = phase === 'open'
  const reveal = phase === 'reveal' ? b?.reveal : null
  const head = phase === 'finale' || v.roundId?.startsWith('finale-') ? 'Gran finale' : shopTitle()
  const caption = draw ? '' : esc(label(b!))
  const key = [v.sessionId, v.roundId, phase, v.questionIndex, b?.assetUrl].join('/')
  if (root.dataset.priceKey !== key) {
    root.dataset.priceKey = key
    root.innerHTML = `<section class="botto-type pr-stage pr-${phase}">
      ${draw ? `<header><span class="pr-logo">BOTTO!</span><h1>${head}</h1></header>` : `
        <header class="tv-header pr-live">
          <div></div>
          <div class="game-name"><img src="/assets/icons/prezzo.svg" alt="">${head === 'Gran finale' ? head : 'Il prezzo giusto'}<small>${b!.isDemo ? 'Prova · ' : ''}${v.questionIndex} / ${v.questionTotal}</small></div>
          ${open || reveal ? '<div class="tv-timer-ring pr-time tabular"></div>' : ''}
        </header>`}
      ${
        draw
          ? `<img class="pr-flat pr-icon" src="/assets/icons/prezzo.svg" alt="">`
          : `
        <figure class="pr-photo" data-shape="${b!.aspectRatio}">
          <img alt="" src="${esc(b!.assetUrl)}">
          <figcaption>${caption}</figcaption>
          ${reveal ? '' : '<b aria-hidden="true">?</b>'}
        </figure>`
      }
      ${phase === 'locked' ? priceTags(v, b!) : ''}
      ${reveal ? closest(v, reveal) : ''}
      <footer>
        <strong>${draw ? (phase === 'finale' ? 'Tre stime per il podio!' : 'Si va in negozio!') : intro ? 'Scrivi il prezzo. Più ti avvicini, più punti fai!' : reveal ? verdict(v, reveal) : phase === 'locked' ? 'E il prezzo richiesto è…' : open ? 'Quanto chiede il venditore?' : 'Tempo scaduto!'}</strong>
        ${open ? `<div class="pr-count"><svg viewBox="0 0 52 38" fill="currentColor"><circle cx="13" cy="12" r="8"/><circle cx="39" cy="12" r="8"/><rect x="1" y="21" width="50" height="14" rx="7"/><g stroke="white" stroke-width="2.5"><circle cx="26" cy="10" r="9"/><rect x="13" y="20" width="26" height="17" rx="8"/></g></svg><span></span></div>` : ''}
      </footer>
      <div class="pr-overlay"></div>
    </section>`
  }
  const counter = root.querySelector('.pr-count span')
  if (counter) counter.textContent = b!.answeredCount + ' / ' + b!.eligibleCount
  const ring = root.querySelector<HTMLElement>('.pr-time')
  if (ring) {
    ring.textContent = String(secs ?? '–')
    ring.classList.toggle('urgent', (secs ?? 18) <= 5)
  }
  root.querySelector<HTMLElement>('.pr-overlay')!.innerHTML =
    (v.paused ? '<div class="tv-pause-banner" role="status">IN PAUSA</div>' : '') + overlay
  return true
}
