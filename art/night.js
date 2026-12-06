// Nền đêm: quầng sáng, cành đào, đèn lồng, vân mây lụa chìm. Tất cả vẽ bằng SVG.
import { rnd, reseed } from './fabric.js';

export const nightDefs = `
<radialGradient id="canhHoa" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#c2185f"/><stop offset=".45" stop-color="#ff6f9f"/><stop offset="1" stop-color="#ffd3dc"/></radialGradient>
<radialGradient id="canhHoa2" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#7a1560"/><stop offset=".5" stop-color="#e0408a"/><stop offset="1" stop-color="#7fd6dc"/></radialGradient>
<radialGradient id="denLong" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ffd27a"/><stop offset=".4" stop-color="#ff7a3c"/><stop offset="1" stop-color="#b0162f"/></radialGradient>
<filter id="nhoe" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="nhoe2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="26"/></filter>`;

const PETAL = 'M0 0C-20-12-23-38-9-48L0-41L9-48C23-38 20-12 0 0Z';
const bloom = (x, y, s, r, g) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s.toFixed(2)})">` +
  [0, 72, 144, 216, 288].map(a => `<path d="${PETAL}" transform="rotate(${a})" fill="url(#${g})" stroke="#5b1040" stroke-opacity=".35" stroke-width="1.2"/>`).join('') +
  [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0 0V-17" transform="rotate(${a + 12})" stroke="#ffe2a0" stroke-width="1.6"/><circle cx="0" cy="-18" r="2.6" fill="#ffd257" transform="rotate(${a + 12})"/>`).join('') + '</g>';
const bud = (x, y, s, r) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s.toFixed(2)})"><path d="M0 0C-12-8-11-26 0-32C11-26 12-8 0 0Z" fill="url(#canhHoa)"/><path d="M-7-3C-6-12 6-12 7-3L0 5Z" fill="#6b2143"/></g>`;

// Cành đào: gốc ở (x, y), mọc theo góc a (độ), dài len, gốc dày w
export function branch(x, y, a, len, w, seed) {
  reseed(seed);
  let wood = '', flowers = '';
  const placed = [];
  const put = (x, y, s) => {
    if (placed.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + s) * 31)) return;
    placed.push([x, y, s]);
    flowers += s < .5 ? bud(x, y, s * 1.7, rnd(360)) : bloom(x, y, s, rnd(360), rnd() < .2 ? 'canhHoa2' : 'canhHoa');
  };
  const grow = (x, y, a, len, w, d) => {
    const n = d === 2 ? 9 : d === 1 ? 6 : 3, home = a;
    let side = rnd() < .5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      a = home + rnd(-20, 20);
      const k = len / n, nx = x + k * Math.cos(a * Math.PI / 180), ny = y + k * Math.sin(a * Math.PI / 180), ww = Math.max(2.5, w * (1 - i / n * .8));
      wood += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}" stroke-width="${ww.toFixed(1)}"/>`;
      x = nx; y = ny;
      if (d > 0 && i > 0) { side = -side; grow(x, y, home + side * rnd(30, 55), len * rnd(.3, .46) * (1 - i / n * .35), ww * .6, d - 1); }
      if (d < 2 || i > 2) put(x + rnd(-10, 10), y + rnd(-10, 10), rnd(.36, .95));
    }
    put(x, y, rnd(.36, .8));
  };
  grow(x, y, a, len, w, 2);
  return `<g fill="none" stroke="#6b2f4c" stroke-linecap="round">${wood}</g>${flowers}`;
}

export const lantern = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="150" fill="#ff5a2c" opacity=".38" filter="url(#nhoe2)"/><path d="M0-190V-74" stroke="#e8b35a" stroke-width="3"/><ellipse rx="78" ry="66" fill="url(#denLong)"/>` +
  [26, 52].map(r => `<ellipse rx="${r}" ry="66" fill="none" stroke="#7d0f22" stroke-opacity=".5" stroke-width="2.5"/>`).join('') + `<path d="M0-66V66" stroke="#7d0f22" stroke-opacity=".5" stroke-width="2.5"/><path d="M-30-76H30V-58H-30ZM-30 58H30V74H-30Z" fill="#e8b35a"/><path d="M-16 74V138M-5 74V150M6 74V146M16 74V136" stroke="#ff5a4c" stroke-width="5" stroke-linecap="round"/></g>`;

const bokeh = (w, h, n, seed) => {
  reseed(seed);
  return Array.from({ length: n }, () => `<circle cx="${rnd(w).toFixed(0)}" cy="${rnd(h).toFixed(0)}" r="${rnd(8, 34).toFixed(0)}" fill="${['#ff4f93', '#ff4f93', '#37b8c4', '#ffb357'][Math.floor(rnd(4))]}" opacity="${rnd(.18, .5).toFixed(2)}" filter="url(#nhoe)"/>`).join('');
};
const petals = (w, h, n, seed) => {
  reseed(seed);
  return Array.from({ length: n }, () => `<path d="${PETAL}" transform="translate(${rnd(w).toFixed(0)} ${rnd(h).toFixed(0)}) rotate(${rnd(360).toFixed(0)}) scale(${rnd(.25, .6).toFixed(2)})" fill="url(#canhHoa)" opacity="${rnd(.35, .8).toFixed(2)}"/>`).join('');
};
const glow = (id, x, y, r, c, o) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".5" stop-color="${c}" stop-opacity="${o * .36}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

// Vân mây chìm như lụa đen
const clouds = '<pattern id="vanMay" width="260" height="190" patternUnits="userSpaceOnUse"><g fill="none" stroke="#ffd9e6" stroke-width="2.4" stroke-linecap="round"><path id="vm" d="M20 70C4 70 4 46 24 46C24 22 56 18 64 36C76 18 108 26 102 48C122 48 122 70 104 70ZM40 58C40 42 60 42 60 54C60 62 48 62 48 54M76 58C76 44 92 44 92 54"/><use href="#vm" x="130" y="95"/></g></pattern>';

export const night = (w, h, o) => `<defs>${nightDefs}${clouds}${o.glows.map((g, i) => glow('g' + i, ...g)).join('')}
  <filter id="hat" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 1  0 0 0 .11 0"/></filter></defs>
  <rect width="${w}" height="${h}" fill="#0c0819"/>${o.glows.map((g, i) => `<rect width="${w}" height="${h}" fill="url(#g${i})"/>`).join('')}
  <rect width="${w}" height="${h}" fill="url(#vanMay)" opacity=".05"/>${bokeh(w, h, o.bokeh, 12)}<g opacity=".32">${o.branches.map(b => branch(...b)).join('')}</g>
  <g opacity=".6">${o.lanterns.map(l => lantern(...l)).join('')}</g><g opacity=".55">${petals(w, h, o.petals, 31)}</g><rect width="${w}" height="${h}" filter="url(#hat)"/>`;
