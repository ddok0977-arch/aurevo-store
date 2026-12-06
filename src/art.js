/**
 * Inline SVG art. Every product has a hand-built studio render so the site has
 * no broken placeholders and no external image dependencies. Owners can replace
 * any product with a real photo from the admin drawer or siteData.js.
 */

const iconPaths = {
  cart: '<path d="M5.5 7.5h13l1.1 11.2a2 2 0 0 1-2 2.3H6.4a2 2 0 0 1-2-2.3z"/><path d="M9 10V6.8a3 3 0 0 1 6 0V10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  box: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  chat: '<path d="M12 3c5 0 9 3.6 9 8.2 0 4.6-4 8.2-9 8.2-1 0-2-.1-2.9-.4L5 21l.7-3.5C4 16 3 13.6 3 11.2 3 6.6 7 3 12 3z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  download: '<path d="M12 3v11M8 10.5l4 4 4-4"/><path d="M4 16.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5"/>',
  trash: '<path d="M4 7h16M9 7V4.8c0-.4.3-.8.8-.8h4.4c.5 0 .8.4.8.8V7"/><path d="M6.5 7l.8 12.2c0 .5.4.8.9.8h7.6c.5 0 .9-.3.9-.8L17.5 7"/><path d="M10 11v5M14 11v5"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V7.5A1.5 1.5 0 0 1 5 6h4.5"/>',
  send: '<path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8z"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 3-3 4 4"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/>',
  messenger: '<path d="M12 3c5 0 9 3.6 9 8.2 0 4.6-4 8.2-9 8.2-1 0-2-.1-2.9-.4L5 21l.7-3.5C4 16 3 13.6 3 11.2 3 6.6 7 3 12 3z"/><path d="M8.6 13.3l4-4.2 2 2 3-2.5-4 4.2-2-2z" fill="currentColor" stroke="none"/>',
  facebook: '<path d="M14.5 8.5H17V5.5h-2.5c-2.2 0-3.5 1.4-3.5 3.6v2.4H9v3h2v6h3v-6h2.4l.6-3h-3V9.2c0-.5.2-.7.5-.7z"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r="0.9" fill="currentColor" stroke="none"/>',
};

export function icon(name, className = 'h-5 w-5') {
  const paths = iconPaths[name] || iconPaths.sparkle;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}

/* ── Product studio art (transparent, sits on the light pedestal) ────────── */

const watchArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="w-case" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#585858"/><stop offset=".42" stop-color="#171717"/><stop offset="1" stop-color="#333333"/>
    </linearGradient>
    <linearGradient id="w-strap" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#101010"/><stop offset=".5" stop-color="#292929"/><stop offset="1" stop-color="#101010"/>
    </linearGradient>
    <radialGradient id="w-glass" cx=".34" cy=".18" r=".85">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".22"/><stop offset=".55" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="200" cy="252" rx="80" ry="8" fill="#0B0B0B" opacity=".14"/>
  <path d="M167 88h66l-5 52h-56z" fill="url(#w-strap)"/>
  <path d="M172 236h56l6 30c.4 3-1.7 5-4.7 5h-58.6c-3 0-5.1-2-4.7-5z" fill="url(#w-strap)"/>
  <g stroke="#3E3E3E" stroke-width="1" opacity=".45">
    <path d="M175 96v36M225 96v36M178 244v22M222 244v22"/>
  </g>
  <rect x="158" y="128" width="84" height="13" rx="6.5" fill="#1F1F1F"/>
  <rect x="158" y="179" width="84" height="13" rx="6.5" fill="#1F1F1F"/>
  <rect x="260" y="152" width="9" height="17" rx="3.5" fill="#2E2E2E"/>
  <rect x="267" y="156" width="4" height="9" rx="2" fill="#3E3E3E"/>
  <circle cx="200" cy="160" r="63" fill="url(#w-case)"/>
  <circle cx="200" cy="160" r="55" fill="#080808"/>
  <circle cx="200" cy="160" r="55" fill="url(#w-glass)"/>
  <g stroke="#EDEDED" stroke-linecap="round">
    <line x1="200" y1="114" x2="200" y2="125" stroke-width="2.6"/>
    <line x1="200" y1="195" x2="200" y2="206" stroke-width="2.6"/>
    <line x1="154" y1="160" x2="165" y2="160" stroke-width="2.6"/>
    <line x1="235" y1="160" x2="246" y2="160" stroke-width="2.6"/>
    <g stroke-width="1.4" opacity=".7">
      <line x1="223" y1="120" x2="220" y2="128"/><line x1="240" y1="137" x2="232" y2="140"/>
      <line x1="240" y1="183" x2="232" y2="180"/><line x1="223" y1="200" x2="220" y2="192"/>
      <line x1="177" y1="200" x2="180" y2="192"/><line x1="160" y1="183" x2="168" y2="180"/>
      <line x1="160" y1="137" x2="168" y2="140"/><line x1="177" y1="120" x2="180" y2="128"/>
    </g>
  </g>
  <line x1="200" y1="160" x2="181" y2="141" stroke="#F5F5F5" stroke-width="4.5" stroke-linecap="round"/>
  <line x1="200" y1="160" x2="234" y2="129" stroke="#F5F5F5" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="200" cy="160" r="4.2" fill="#F5F5F5"/>
  <circle cx="200" cy="160" r="1.6" fill="#161616"/>
  <path d="M158 139a60 60 0 0 1 83-17" fill="none" stroke="#FFFFFF" stroke-opacity=".16" stroke-width="2"/>
</svg>`;

const chronoArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="c-case" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6E6E6E"/><stop offset=".45" stop-color="#1B1B1B"/><stop offset="1" stop-color="#3C3C3C"/>
    </linearGradient>
    <linearGradient id="c-strap" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0E0E0E"/><stop offset=".5" stop-color="#232323"/><stop offset="1" stop-color="#0E0E0E"/>
    </linearGradient>
    <radialGradient id="c-glass" cx=".32" cy=".2" r=".85">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".2"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="200" cy="254" rx="84" ry="8" fill="#0B0B0B" opacity=".14"/>
  <path d="M164 82h72l-5 56h-62z" fill="url(#c-strap)"/>
  <path d="M169 238h62l7 28c.5 3-1.8 5-4.8 5h-66.4c-3 0-5.3-2-4.8-5z" fill="url(#c-strap)"/>
  <rect x="154" y="126" width="92" height="13" rx="6.5" fill="#222222"/>
  <rect x="154" y="181" width="92" height="13" rx="6.5" fill="#222222"/>
  <rect x="262" y="146" width="10" height="10" rx="3" fill="#3A3A3A"/>
  <rect x="262" y="178" width="10" height="10" rx="3" fill="#3A3A3A"/>
  <rect x="270" y="158" width="9" height="18" rx="3.5" fill="#2E2E2E"/>
  <circle cx="200" cy="160" r="68" fill="url(#c-case)"/>
  <circle cx="200" cy="160" r="58" fill="#070707"/>
  <circle cx="200" cy="160" r="58" fill="url(#c-glass)"/>
  <g stroke="#E8E8E8" stroke-linecap="round">
    <line x1="200" y1="110" x2="200" y2="121" stroke-width="2.4"/>
    <line x1="200" y1="199" x2="200" y2="210" stroke-width="2.4"/>
    <line x1="150" y1="160" x2="161" y2="160" stroke-width="2.4"/>
    <line x1="239" y1="160" x2="250" y2="160" stroke-width="2.4"/>
  </g>
  <g fill="none" stroke="#8A8A8A" stroke-width="1.4">
    <circle cx="200" cy="134" r="14"/><circle cx="178" cy="182" r="14"/><circle cx="222" cy="182" r="14"/>
  </g>
  <g stroke="#DADADA" stroke-width="1.2" stroke-linecap="round">
    <line x1="200" y1="122" x2="200" y2="128"/><line x1="169" y1="178" x2="175" y2="181"/><line x1="231" y1="178" x2="225" y2="181"/>
  </g>
  <line x1="200" y1="160" x2="185" y2="145" stroke="#F5F5F5" stroke-width="4" stroke-linecap="round"/>
  <line x1="200" y1="160" x2="231" y2="132" stroke="#F5F5F5" stroke-width="2.2" stroke-linecap="round"/>
  <line x1="200" y1="160" x2="176" y2="188" stroke="#EF4444" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="200" cy="160" r="4" fill="#F5F5F5"/>
  <path d="M153 140a62 62 0 0 1 88-20" fill="none" stroke="#FFFFFF" stroke-opacity=".16" stroke-width="2"/>
</svg>`;

const obsidianArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="gh-fill" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3E3E4A"/><stop offset=".38" stop-color="#17171E"/><stop offset="1" stop-color="#07070B"/>
    </linearGradient>
    <linearGradient id="gh-shine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".38"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="200" cy="236" rx="84" ry="9" fill="#0B0B0B" opacity=".16"/>
  <path d="M200 216C142 178 110 148 110 116c0-30 25-48 51-48 19 0 33 12 39 24 6-12 20-24 39-24 26 0 51 18 51 48 0 32-32 62-90 100z" fill="url(#gh-fill)"/>
  <path d="M200 216C142 178 110 148 110 116c0-30 25-48 51-48 19 0 33 12 39 24 6-12 20-24 39-24 26 0 51 18 51 48 0 32-32 62-90 100z" fill="none" stroke="#5A5A68" stroke-opacity=".5" stroke-width="1.4"/>
  <path d="M158 92c12-10 28-10 38 2-10 18-28 34-48 48-10-8-16-18-16-30 0-8 6-16 16-18z" fill="url(#gh-shine)" opacity=".55"/>
  <g fill="#8B8B9C" opacity=".28">
    <circle cx="176" cy="150" r="1.2"/><circle cx="214" cy="132" r="1"/><circle cx="238" cy="158" r="1.3"/>
    <circle cx="196" cy="176" r="1"/><circle cx="158" cy="170" r="1.1"/>
  </g>
  <path d="M170 124c18 10 40 10 58 0" fill="none" stroke="#FFFFFF" stroke-opacity=".12" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

const jadeArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="gj-fill" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#C3D9C6"/><stop offset=".45" stop-color="#7FA187"/><stop offset="1" stop-color="#476452"/>
    </linearGradient>
    <linearGradient id="gj-shine" x1="0" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".5"/><stop offset=".55" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="200" cy="234" rx="92" ry="9" fill="#0B0B0B" opacity=".14"/>
  <path d="M116 196c10-58 64-104 150-110 14-1 24 11 19 24-24 60-82 96-148 104-16 2-24-7-21-18z" fill="url(#gj-fill)"/>
  <path d="M116 196c10-58 64-104 150-110 14-1 24 11 19 24-24 60-82 96-148 104-16 2-24-7-21-18z" fill="none" stroke="#A8C3AD" stroke-opacity=".6" stroke-width="1.4"/>
  <path d="M146 176c22-40 58-66 106-78-22 30-52 52-88 66z" fill="url(#gj-shine)" opacity=".6"/>
  <path d="M160 186c26-34 56-56 94-68" fill="none" stroke="#EAF2EB" stroke-opacity=".28" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M186 198c20-24 42-42 70-54" fill="none" stroke="#2F4836" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

const rollerArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="r-rose" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6DEDC"/><stop offset=".5" stop-color="#E3B7B5"/><stop offset="1" stop-color="#B9807F"/>
    </linearGradient>
    <linearGradient id="r-steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8A8A8A"/><stop offset=".5" stop-color="#D6D6D6"/><stop offset="1" stop-color="#6A6A6A"/>
    </linearGradient>
    <linearGradient id="r-handle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0E0E0E"/><stop offset=".5" stop-color="#2C2C2C"/><stop offset="1" stop-color="#0E0E0E"/>
    </linearGradient>
    <radialGradient id="r-shine" cx=".3" cy=".2" r=".8">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".65"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="200" cy="252" rx="72" ry="8" fill="#0B0B0B" opacity=".14"/>
  <path d="M200 172 160 128M200 172 240 128" stroke="url(#r-steel)" stroke-width="4" stroke-linecap="round" fill="none"/>
  <circle cx="160" cy="128" r="5" fill="url(#r-steel)"/>
  <circle cx="240" cy="128" r="5" fill="url(#r-steel)"/>
  <g transform="rotate(-16 160 112)">
    <rect x="140" y="66" width="40" height="92" rx="20" fill="url(#r-rose)"/>
    <rect x="140" y="66" width="40" height="92" rx="20" fill="url(#r-shine)"/>
    <rect x="140" y="66" width="40" height="92" rx="20" fill="none" stroke="#C89593" stroke-opacity=".6" stroke-width="1.2"/>
  </g>
  <g transform="rotate(16 240 112)">
    <rect x="220" y="66" width="40" height="92" rx="20" fill="url(#r-rose)"/>
    <rect x="220" y="66" width="40" height="92" rx="20" fill="url(#r-shine)"/>
    <rect x="220" y="66" width="40" height="92" rx="20" fill="none" stroke="#C89593" stroke-opacity=".6" stroke-width="1.2"/>
  </g>
  <rect x="190" y="168" width="20" height="86" rx="10" fill="url(#r-handle)"/>
  <rect x="190" y="168" width="20" height="10" rx="5" fill="#3C3C3C"/>
  <rect x="194" y="238" width="12" height="10" rx="5" fill="#3C3C3C"/>
</svg>`;

const maskArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="m-silk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3A3A3A"/><stop offset=".42" stop-color="#151515"/><stop offset="1" stop-color="#2B2B2B"/>
    </linearGradient>
    <linearGradient id="m-sheen" x1="0" y1="0" x2=".7" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".22"/><stop offset=".55" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="200" cy="226" rx="98" ry="9" fill="#0B0B0B" opacity=".14"/>
  <path d="M112 136c-2-28 34-52 88-52s90 24 88 52c-1 16-10 26-10 40 0 12-14 20-30 22-11 1-20-3-26-10-7 9-18 12-30 12s-23-3-30-12c-6 7-15 11-26 10-16-2-30-10-30-22 0-14-9-24-10-40z" fill="url(#m-silk)"/>
  <path d="M112 136c-2-28 34-52 88-52s90 24 88 52c-1 16-10 26-10 40 0 12-14 20-30 22-11 1-20-3-26-10-7 9-18 12-30 12s-23-3-30-12c-6 7-15 11-26 10-16-2-30-10-30-22 0-14-9-24-10-40z" fill="none" stroke="#565656" stroke-width="1.4"/>
  <path d="M136 122c16-16 40-24 64-24 24 0 48 8 64 24-16 8-40 12-64 12s-48-4-64-12z" fill="url(#m-sheen)"/>
  <path d="M108 128c-24-10-38-4-38 8 0 10 10 18 26 22M292 128c24-10 38-4 38 8 0 10-10 18-26 22" fill="none" stroke="#2C2C2C" stroke-width="7" stroke-linecap="round"/>
  <path d="M200 156v18" stroke="#4A4A4A" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M176 146c8 6 16 8 24 8s16-2 24-8" fill="none" stroke="#000000" stroke-opacity=".55" stroke-width="1.6"/>
</svg>`;

const strapArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="s-leather" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3A2E27"/><stop offset=".45" stop-color="#211A16"/><stop offset="1" stop-color="#0D0B0A"/>
    </linearGradient>
    <linearGradient id="s-metal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8C8C8C"/><stop offset=".5" stop-color="#E2E2E2"/><stop offset="1" stop-color="#6E6E6E"/>
    </linearGradient>
  </defs>
  <ellipse cx="200" cy="240" rx="96" ry="8" fill="#0B0B0B" opacity=".14"/>
  <path d="M136 92c58-22 126 0 116 42-8 32-66 20-84 52-16 28 30 44 78 32" fill="none" stroke="url(#s-leather)" stroke-width="34" stroke-linecap="round"/>
  <path d="M136 92c58-22 126 0 116 42-8 32-66 20-84 52-16 28 30 44 78 32" fill="none" stroke="#5A4A40" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="3 5" stroke-linecap="round"/>
  <path d="M148 84c56-18 112 2 104 38" fill="none" stroke="#FFFFFF" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>
  <g transform="rotate(-8 258 214)">
    <rect x="238" y="200" width="40" height="28" rx="7" fill="none" stroke="url(#s-metal)" stroke-width="4"/>
    <rect x="256" y="203" width="4" height="22" rx="2" fill="url(#s-metal)"/>
  </g>
  <g fill="#0A0A0A" opacity=".6">
    <circle cx="204" cy="128" r="3"/><circle cx="222" cy="146" r="3"/><circle cx="226" cy="168" r="3"/>
    <circle cx="210" cy="190" r="3"/><circle cx="190" cy="206" r="3"/>
  </g>
</svg>`;

const braceletArt = `
<svg viewBox="0 0 400 280" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="b-steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#DCDCDC"/><stop offset=".35" stop-color="#8A8A8A"/><stop offset=".62" stop-color="#3A3A3A"/><stop offset="1" stop-color="#B4B4B4"/>
    </linearGradient>
    <linearGradient id="b-shine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="200" cy="228" rx="92" ry="8" fill="#0B0B0B" opacity=".14"/>
  <g fill="none" stroke="url(#b-steel)" stroke-width="26">
    <ellipse cx="200" cy="146" rx="72" ry="58"/>
  </g>
  <g fill="none" stroke="url(#b-shine)" stroke-width="7" opacity=".7">
    <ellipse cx="200" cy="146" rx="72" ry="58" stroke-dasharray="18 14"/>
  </g>
  <g fill="#111111" stroke="url(#b-steel)" stroke-width="2.4">
    <rect x="182" y="84" width="36" height="18" rx="6"/>
    <rect x="182" y="190" width="36" height="18" rx="6"/>
  </g>
  <path d="M200 78v-8a4 4 0 0 1 8 0v8" fill="none" stroke="url(#b-steel)" stroke-width="3"/>
  <circle cx="204" cy="66" r="4" fill="none" stroke="url(#b-steel)" stroke-width="2.4"/>
</svg>`;

export const productArt = {
  watch: watchArt,
  chronograph: chronoArt,
  'guasha-obsidian': obsidianArt,
  'guasha-jade': jadeArt,
  roller: rollerArt,
  mask: maskArt,
  strap: strapArt,
  bracelet: braceletArt,
};

let artInstance = 0;

/**
 * Return one product's SVG with unique gradient/clip ids. The same art can be
 * on screen many times (grid, cart, admin), and duplicate SVG ids make the
 * browser reuse the first definition, so each instance gets its own suffix.
 */
export function renderProductArt(key, prefix = 'art') {
  const source = productArt[key] || productArt.watch;
  const suffix = `${prefix}-${++artInstance}`;
  return source
    .replace(/\bid="([^"]+)"/g, (match, id) => `id="${id}-${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, (match, id) => `url(#${id}-${suffix})`);
}

/**
 * Large hero watch, transparent background, built to sit on the black canvas
 * with the CSS spotlight and vignette behind it.
 */
export const heroArt = (() => {
  const indices = Array.from({ length: 12 }, (_, i) => {
    const major = i % 3 === 0;
    const length = major ? 17 : 9;
    return `<line x1="320" y1="${334 - 118}" x2="320" y2="${334 - 118 + length}" transform="rotate(${i * 30} 320 334)" stroke="#E9E9E9" stroke-width="${major ? 3 : 1.4}" stroke-linecap="round" opacity="${major ? 0.95 : 0.6}"/>`;
  }).join('');

  return `
<svg viewBox="0 0 640 640" class="h-full w-full" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="h-case" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7C7C7C"/>
      <stop offset=".28" stop-color="#2A2A2A"/>
      <stop offset=".55" stop-color="#101010"/>
      <stop offset=".8" stop-color="#333333"/>
      <stop offset="1" stop-color="#6A6A6A"/>
    </linearGradient>
    <linearGradient id="h-strap" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#080808"/>
      <stop offset=".28" stop-color="#1E1E1E"/>
      <stop offset=".5" stop-color="#2B2B2B"/>
      <stop offset=".72" stop-color="#1B1B1B"/>
      <stop offset="1" stop-color="#070707"/>
    </linearGradient>
    <radialGradient id="h-dial" cx=".42" cy=".38" r=".72">
      <stop offset="0" stop-color="#1B1B1B"/>
      <stop offset=".55" stop-color="#0B0B0B"/>
      <stop offset="1" stop-color="#030303"/>
    </radialGradient>
    <radialGradient id="h-glass" cx=".32" cy=".18" r=".9">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".16"/>
      <stop offset=".55" stop-color="#FFFFFF" stop-opacity=".015"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="h-rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#BDBDBD" stop-opacity=".55"/>
      <stop offset=".4" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="1" stop-color="#9A9A9A" stop-opacity=".3"/>
    </linearGradient>
  </defs>

  <ellipse cx="320" cy="612" rx="172" ry="16" fill="#0D0D0D" opacity=".9"/>

  <!-- strap -->
  <path d="M262 34h116l-14 226h-88z" fill="url(#h-strap)"/>
  <path d="M276 402h88l18 196c.4 5-3.4 9-8.4 9H266.4c-5 0-8.8-4-8.4-9z" fill="url(#h-strap)"/>
  <g stroke="#3F3F3F" stroke-width="1.4" opacity=".5">
    <path d="M278 58v160M362 58v160M286 438v132M354 438v132"/>
  </g>
  <g stroke="#0A0A0A" stroke-width="2" opacity=".9">
    <path d="M292 66h56M294 106h52M296 146h48M300 186h40"/>
  </g>

  <!-- lugs -->
  <path d="M246 262h148v38H246z" rx="8" fill="#171717"/>
  <path d="M246 366h148v38H246z" rx="8" fill="#171717"/>

  <!-- case -->
  <circle cx="320" cy="334" r="156" fill="url(#h-case)"/>
  <circle cx="320" cy="334" r="156" fill="none" stroke="#0A0A0A" stroke-width="2" opacity=".8"/>
  <circle cx="320" cy="334" r="144" fill="#090909"/>
  <circle cx="320" cy="334" r="144" fill="none" stroke="url(#h-rim)" stroke-width="3"/>
  <circle cx="320" cy="334" r="120" fill="url(#h-dial)"/>
  <circle cx="320" cy="334" r="120" fill="url(#h-glass)"/>

  <!-- bezel ticks -->
  <g stroke="#8F8F8F" stroke-width="1.2" opacity=".35">
    ${Array.from({ length: 60 }, (_, i) => `<line x1="320" y1="204" x2="320" y2="${i % 5 === 0 ? 214 : 209}" transform="rotate(${i * 6} 320 334)"/>`).join('')}
  </g>

  <!-- indices and hands -->
  <g>${indices}</g>
  <line x1="320" y1="334" x2="266" y2="302" stroke="#F5F5F5" stroke-width="9" stroke-linecap="round"/>
  <line x1="320" y1="334" x2="398" y2="289" stroke="#F5F5F5" stroke-width="5" stroke-linecap="round"/>
  <line x1="320" y1="334" x2="288" y2="410" stroke="#9C9C9C" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  <circle cx="320" cy="334" r="9" fill="#F5F5F5"/>
  <circle cx="320" cy="334" r="3.4" fill="#121212"/>

  <!-- date window -->
  <rect x="382" y="320" width="34" height="28" rx="4" fill="#E7E7E7"/>
  <text x="399" y="340" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" font-weight="700" fill="#0A0A0A">05</text>

  <!-- crown -->
  <rect x="476" y="316" width="14" height="36" rx="5" fill="#2C2C2C"/>
  <g stroke="#4A4A4A" stroke-width="1.4">
    <path d="M478 322v24M482 320v28M486 320v28"/>
  </g>

  <!-- rim light and glass glint -->
  <path d="M194 300a146 146 0 0 1 92-94" fill="none" stroke="#FFFFFF" stroke-opacity=".2" stroke-width="4" stroke-linecap="round"/>
  <path d="M430 392a146 146 0 0 1-78 82" fill="none" stroke="#FFFFFF" stroke-opacity=".08" stroke-width="4" stroke-linecap="round"/>
  <path d="M216 268a132 132 0 0 1 118-46" fill="none" stroke="#FFFFFF" stroke-opacity=".16" stroke-width="16" stroke-linecap="round"/>
</svg>`;
})();
