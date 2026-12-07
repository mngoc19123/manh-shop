// Tranh nhiều lớp: có trong scenes.json thì dựng <m-tranh>, không thì trả về <img> thường (ảnh chụp tải lên)
import { readFileSync } from 'node:fs';
const S = JSON.parse(readFileSync(new URL('./scenes.json', import.meta.url), 'utf8'));
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CUT = new Set(['roi-chim', 'roi-ngua', 'roi-hoa', 'roi-bong']);

export function tranh(src, { alt = '', cls = '', eager = false, attrs = '', w = 800, h = 800 } = {}) {
  const name = src.match(/^\/art\/([\w-]+)\.webp$/)?.[1], s = S[name], load = eager ? '' : ' loading="lazy"';
  if (!s) return `<img src="${esc(src)}" width="${w}" height="${h}" alt="${esc(alt)}"${cls && ` class="${cls}"`}${load} ${attrs}>`;
  const px = v => v.map(n => n + '%').join(' ');
  return `<m-tranh class="${[cls, CUT.has(name) && 'roi'].filter(Boolean).join(' ')}" style="--R:${+(s.w / s.h).toFixed(4)}" data-src="${esc(src)}" ${alt ? `role="img" aria-label="${esc(alt)}"` : 'aria-hidden="true"'}><m-khung>` + s.l.map((l, i) =>
    `<m-lop${l.k ? ` class="k-${l.k}"` : ''} style="left:${l.x}%;top:${l.y}%;width:${l.w}%;height:${l.h}%${l.o ? ';transform-origin:' + px(l.o) : ''}${l.a !== undefined ? ';--a:' + l.a : ''}${l.d ? `;--d:${l.d}s` : ''}${l.s ? `;--s:${l.s}s` : ''}${l.z ? ';--z:' + l.z : ''}"><img src="/art/lop/${l.f}.webp" alt=""${l.k2 ? ` class="k2-${l.k2}" style="transform-origin:${px(l.o2)}"` : ''}${load}${eager && !i ? ' fetchpriority="high"' : ''}></m-lop>`).join('') + '</m-khung></m-tranh>';
}
