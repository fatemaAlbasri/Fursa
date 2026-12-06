// Simple square SVG logos for the demo companies (saved to uploads/logos)
const wrap = (id, from, to, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="56" fill="url(#${id})"/>
${inner}
</svg>
`

module.exports = {
  // Nakhla = palm tree
  'nakhla-tech.svg': wrap('g', '#0f766e', '#14b8a6', `
  <g fill="none" stroke="#ffffff" stroke-linecap="round" stroke-linejoin="round">
    <path d="M128 206 C126 170 124 140 128 104" stroke-width="13"/>
    <path d="M128 104 C108 78 80 72 52 82" stroke-width="12"/>
    <path d="M128 104 C148 78 176 72 204 82" stroke-width="12"/>
    <path d="M128 104 C104 96 78 104 62 128" stroke-width="12"/>
    <path d="M128 104 C152 96 178 104 194 128" stroke-width="12"/>
    <path d="M128 104 C122 80 124 60 134 44" stroke-width="12"/>
  </g>
  <circle cx="116" cy="114" r="9" fill="#fde68a"/>
  <circle cx="138" cy="116" r="9" fill="#fde68a"/>
  <path d="M84 210 H172" stroke="#ccfbf1" stroke-width="10" stroke-linecap="round"/>`),

  // PearlSoft = pearl in a shell curve
  'pearlsoft.svg': wrap('g', '#1e3a8a', '#3b82f6', `
  <path d="M60 156 C60 110 92 78 128 78 C164 78 196 110 196 156 Z" fill="none" stroke="#bfdbfe" stroke-width="12" stroke-linejoin="round"/>
  <path d="M92 156 C92 126 108 104 128 98 M164 156 C164 126 148 104 128 98" fill="none" stroke="#bfdbfe" stroke-width="8"/>
  <circle cx="128" cy="160" r="34" fill="#ffffff"/>
  <circle cx="117" cy="150" r="9" fill="#dbeafe"/>`),

  // Dilmun IT = shield with a network node
  'dilmun-it.svg': wrap('g', '#c2410c', '#fb923c', `
  <path d="M128 50 L190 74 V124 C190 164 162 192 128 206 C94 192 66 164 66 124 V74 Z" fill="none" stroke="#ffffff" stroke-width="12" stroke-linejoin="round"/>
  <circle cx="128" cy="112" r="12" fill="#ffffff"/>
  <circle cx="100" cy="150" r="10" fill="#ffffff"/>
  <circle cx="156" cy="150" r="10" fill="#ffffff"/>
  <path d="M128 112 L100 150 M128 112 L156 150 M100 150 H156" stroke="#ffffff" stroke-width="6"/>`),

  // Seef Data = bar chart
  'seef-data.svg': wrap('g', '#6d28d9', '#a78bfa', `
  <rect x="62"  y="132" width="28" height="66"  rx="8" fill="#ede9fe"/>
  <rect x="104" y="100" width="28" height="98"  rx="8" fill="#ffffff"/>
  <rect x="146" y="70"  width="28" height="128" rx="8" fill="#ede9fe"/>
  <path d="M60 112 L112 78 L150 94 L198 56" fill="none" stroke="#fde68a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="198" cy="56" r="10" fill="#fde68a"/>`),

  // Awal Digital = "A" made of a cursor shape
  'awal-digital.svg': wrap('g', '#be123c', '#fb7185', `
  <path d="M78 198 L128 58 L178 198" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M100 150 H156" stroke="#ffe4e6" stroke-width="14" stroke-linecap="round"/>
  <circle cx="190" cy="74" r="14" fill="#ffe4e6"/>`),

  // Qamar Labs = crescent moon and a star
  'qamar-labs.svg': wrap('g', '#312e81', '#6366f1', `
  <path d="M150 58 A72 72 0 1 0 198 170 A58 58 0 1 1 150 58 Z" fill="#ffffff"/>
  <path d="M176 92 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2 Z" fill="#fde68a"/>`)
}
