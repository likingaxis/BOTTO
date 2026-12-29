export interface ProvisionalAvatar {
  id: string
  label: string
  glyph: string
  bg: string
}

export const PROVISIONAL_AVATARS: readonly ProvisionalAvatar[] = [
  { id: 'smile', label: 'Sorriso', glyph: '😊', bg: '#d8f6fc' },
  { id: 'wink', label: 'Occhiolino', glyph: '😉', bg: '#fff0cc' },
  { id: 'joy', label: 'Festa', glyph: '🥳', bg: '#dff7db' },
  { id: 'think', label: 'Dubbio', glyph: '🤔', bg: '#ede4ff' },
  { id: 'wow', label: 'Sorpresa', glyph: '😮', bg: '#ffe3dc' },
  { id: 'cool', label: 'Sereno', glyph: '😎', bg: '#ddeeff' },
]

export function getAvatar(id: string): ProvisionalAvatar {
  return PROVISIONAL_AVATARS.find((a) => a.id === id) ?? PROVISIONAL_AVATARS[0]!
}

// Small original TV faces. No photo or user input is interpolated into the SVG.
const faces: Record<string, [string, string, string]> = {
  smile: ['#00c7db', 'M23 27v6m18-6v6', 'M26 38q6 7 12 0'],
  wink: ['#ffa914', 'M23 27v6m21-4-7 2 7 2', 'M27 39q6 6 11-2'],
  joy: ['#65c344', 'M18 32q5-10 10 0m8 0q5-10 10 0', 'M25 37h14q-7 11-14 0Z'],
  think: ['#946dea', 'M23 28v5m18-7v5m-24-9 10 2m10-4 9-1', 'M29 40l8-2'],
  wow: ['#ff745c', 'M21 27v5m22-5v5', 'M35 39a3 4 0 1 1-6 0a3 4 0 1 1 6 0'],
  cool: ['#3786eb', 'M15 27h34M18 28q4 13 10 0m8 0q6 13 10 0', 'M28 40q7 2 10-2'],
}
export function face(avatar: ProvisionalAvatar) {
  const [shell, eyes, mouth] = faces[avatar.id] ?? faces.smile!
  return `<svg viewBox="0 0 64 64" aria-hidden="true" style="width:97%;height:97%;flex:none">
    <g transform="rotate(-6 32 32)" stroke-linecap="round" stroke-linejoin="round">
      <path class="antenna" d="M22 6l10 10L45 6" fill="none" stroke="#52758a" stroke-width="3"/>
      <circle cx="22" cy="6" r="3" fill="#6c8c9f"/><circle cx="45" cy="6" r="3" fill="#6c8c9f"/>
      <rect class="tv-shell-edge" x="4" y="13" width="56" height="43" rx="12" fill="#234364"/>
      <rect class="tv-shell-fill" x="4" y="11" width="56" height="42" rx="12" fill="${shell}"/>
      <path d="M10 17Q12 13 18 13H46" stroke="white" opacity=".8" fill="none" stroke-width="2.3"/>
      <rect x="9" y="16" width="46" height="31" rx="9" fill="#142e49"/>
      <path d="M13 25Q13 19 20 19H31" fill="none" stroke="#fff" opacity=".24" stroke-width="2.5"/>
      <path class="eyes" d="${eyes}" stroke="#eeffff" stroke-width="4" fill="none"/>
      <path class="mouth" d="${mouth}" stroke="#eeffff" stroke-width="2.8" fill="none"/>
      <path d="M15 36h4m26 0h4" stroke="#ff827e" stroke-width="2.6"/>
      <path d="M43 50h2m4 0h1" stroke="#fff" stroke-width="2"/>
    </g></svg>`
}
