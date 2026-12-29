import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { AwardItem, Mode, PlayerPublicInfo } from '../shared/contracts.js'

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatDateFile(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}`
}

export interface PartyRecapInput {
  sessionId: string
  mode: Mode
  endedAtMs: number
  players: PlayerPublicInfo[]
  awards: AwardItem[]
}

/**
 * Esporta a fine Serata un "Ricordo della Serata" HTML completamente offline
 * dentro BOTTO/app/data/storico/ pronto da salvare o condividere nel gruppo amici.
 */
export function exportPartyRecapHtml(recapDir: string, input: PartyRecapInput): string {
  mkdirSync(recapDir, { recursive: true })
  const safeId = input.sessionId.replace(/[^a-zA-Z0-9_-]/g, '')
  const filePath = resolve(recapDir, `serata-${formatDateFile(input.endedAtMs)}-${safeId}.html`)

  const playerMap = new Map(input.players.map((p) => [p.playerId, p]))
  const winners = input.players.filter((p) => p.rank === 1)
  const dateLabel = new Date(input.endedAtMs).toLocaleString('it-IT', {
    dateStyle: 'full',
    timeStyle: 'short',
  })

  const html = `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>BOTTO! · Ricordo della Serata (${escapeHtml(safeId)})</title>
  <style>
    :root { --ink:#17324b; --muted:#4b6782; --cyan:#00b3dc; --gold:#ffaf12; }
    * { box-sizing:border-box; }
    body {
      margin:0; padding:28px 16px 48px;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color:var(--ink);
      background: radial-gradient(ellipse at top, #ffffff 10%, #eaf8ff 60%, #d2f1fd 100%);
      min-height:100vh;
    }
    .wrap { max-width:780px; margin:0 auto; display:flex; flex-direction:column; gap:20px; }
    .card {
      background:#fff; border:2px solid #c3dce9; border-radius:24px; padding:24px;
      box-shadow: 0 6px 0 #c3dbe8, 0 14px 28px rgba(10, 70, 110, 0.1);
    }
    .brand { font-size:38px; font-weight:900; letter-spacing:-0.03em; color:var(--cyan); margin:0; }
    .sub { color:var(--muted); margin:4px 0 0; font-weight:600; }
    .winner-box {
      background: linear-gradient(135deg, #fffdf2, #ffefc2);
      border:2px solid var(--gold); border-radius:20px; padding:18px 20px;
      text-align:center;
    }
    .winner-box h2 { margin:0; font-size:28px; }
    .standings { display:flex; flex-direction:column; gap:10px; }
    .row {
      display:grid; grid-template-columns:56px 1fr auto; align-items:center; gap:12px;
      padding:12px 16px; border-radius:14px; background:#f2f9fd; border:1px solid #cde2ee;
      font-weight:800; font-size:18px;
    }
    .row.first { background:#fff7db; border-color:var(--gold); }
    .awards { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; }
    .award {
      padding:14px 16px; border-radius:16px; background:#f7fbff; border:1.5px solid #cde2ee;
    }
    .award strong { display:block; font-size:17px; margin-bottom:4px; }
    .award .who { color:#007699; font-weight:800; font-size:16px; }
    .award .desc { color:var(--muted); font-size:13px; margin-top:4px; }
    footer { text-align:center; color:var(--muted); font-size:13px; }
  </style>
</head>
<body>
  <main class="wrap">
    <header class="card" style="text-align:center;">
      <h1 class="brand">BOTTO!</h1>
      <p class="sub">Ricordo ufficiale della Serata · ${escapeHtml(dateLabel)}</p>
    </header>

    <section class="winner-box">
      <div style="font-size:14px; font-weight:800; text-transform:uppercase; color:#9a6200;">
        ${winners.length > 1 ? 'Campioni a pari merito' : 'Campione della Serata'}
      </div>
      <h2>🏆 ${winners.map((w) => escapeHtml(w.name)).join(' & ') || '—'}</h2>
      ${winners[0] ? `<div style="font-weight:800; color:#8a5500; margin-top:4px;">${winners[0].points} punti</div>` : ''}
    </section>

    <section class="card">
      <h2 style="margin:0 0 14px; font-size:22px;">Classifica finale (${input.players.length} giocatori)</h2>
      <div class="standings">
        ${input.players
          .map(
            (p) => `
          <div class="row ${p.rank === 1 ? 'first' : ''}">
            <div>${p.rank}°</div>
            <div>${escapeHtml(p.name)}</div>
            <div>${p.points} pt</div>
          </div>
        `,
          )
          .join('')}
      </div>
    </section>

    ${
      input.awards.length > 0
        ? `
      <section class="card">
        <h2 style="margin:0 0 14px; font-size:22px;">Pagelle della Serata</h2>
        <div class="awards">
          ${input.awards
            .map(
              (a) => `
            <div class="award">
              <strong>${escapeHtml(a.title)}</strong>
              <div class="who">${a.playerIds.map((id) => escapeHtml(playerMap.get(id)?.name ?? id)).join(' · ')}</div>
              <div class="desc">${escapeHtml(a.subtitle)}</div>
            </div>
          `,
            )
            .join('')}
        </div>
      </section>
    `
        : ''
    }

    <footer>Generato offline da BOTTO! · Sessione ${escapeHtml(safeId)}</footer>
  </main>
</body>
</html>
`

  writeFileSync(filePath, html, 'utf8')
  return filePath
}
