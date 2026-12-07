// Nền lụa đỏ, dải lụa vàng, hoa batik, cành mai, đèn lồng (phỏng theo tinh thần bộ slide của Mảnh, vẽ mới hoàn toàn)
import sharp from 'sharp';
import { C, rnd, reseed, line, at, patch } from './fabric.js';
import { mv } from './layers.js';

// ---------- Lụa: tính độ bóng từng điểm ảnh theo nếp gấp ----------
const { sin, cos, PI, abs, min, max } = Math;
const mix = (a, b, t) => a + (b - a) * t, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ramp = stops => { const s = stops.map(([t, h]) => [t, hex(h)]); return t => { let i = 1; while (i < s.length - 1 && t > s[i][0]) i++; const k = min(1, max(0, (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]))); return s[i - 1][1].map((c, j) => mix(c, s[i][1][j], k)); }; };
const RED = ramp([[0, '#2b0408'], [.3, '#560b0e'], [.62, '#841512'], [.86, '#a8241a'], [1, '#c23a26']]);
const RED2 = ramp([[0, '#4a0409'], [.35, '#9c0f14'], [.7, '#d3251f'], [1, '#f2604a']]);
const GOLD = ramp([[0, '#8a4a0e'], [.3, '#cf8a2b'], [.6, '#f0bd5c'], [.85, '#ffe3a0'], [1, '#fff6d8']]);
const paint = (w, h, f) => { const b = Buffer.alloc(w * h * 4); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const [r, g, bl, a] = f(x / w, y / h); b[i] = r; b[i + 1] = g; b[i + 2] = bl; b[i + 3] = a * 255; } return sharp(b, { raw: { width: w, height: h, channels: 4 } }); };
const ridge = (t, k) => (.5 + .5 * sin(t)) ** k;

export const silk = (w, h) => paint(w, h, (u, v) => {
  const s = w / h, x = u * s, y = v;
  const p = x * 1.05 + y * .42 + .16 * sin(y * 3.1 + x * 1.3) + .07 * sin(y * 7 - x * 2.2);
  let t = .27 + .43 * ridge(p * 5.2 + 1.2 * sin(y * 2.2), 2.4) + .2 * ridge(p * 12.5 + 2.1 * sin(y * 1.6 + x), 5) + .05 * sin(p * 31 + y * 3);
  t *= .74 + .3 * sin(PI * min(1, max(0, u * .9 + .12))) * (1 - .35 * v);      // hai mép và phía dưới tối hơn
  const g = (sin(x * 1400) * sin(y * 900)) * .012;                              // thớ lụa
  return [...RED(t + g), 1];
});

// Dải lụa: mid(u) đường giữa, half(u) nửa bề rộng, tính theo chiều cao ảnh
const cloth = (w, h, col, mid, half, fold, tw) => paint(w, h, (u, v) => {
  const m = mid(u), r = half(u), q = (v - m) / r, d = (1 - abs(q)) * r * h;
  if (d < 0) return [0, 0, 0, 0];
  const a = q * fold + tw * sin(u * 5.2) + 1.3 * sin(u * 9 + q * 1.6);
  const t = .16 + .5 * ridge(a, 1.5) + .3 * ridge(a * 2.1 + u * 7, 5) - .16 * abs(q) ** 6;
  return [...col(t), min(1, d / 1.6)];
});
export const goldRibbon = (w, h) => cloth(w, h, GOLD, u => .52 + .2 * sin(u * 5.6 + .4), u => .13 + .1 * sin(u * PI) ** 2 + .05 * sin(u * 8 + 1), 4.4, 2.2);
// Rèm lụa góc trên bên trái
export const drape = (w, h) => paint(w, h, (u, v) => {
  const edge = .24 + .7 * (1 - u) ** 1.9 + .05 * sin(u * 9 + 1), d = (edge - v) * h;
  if (d < 0 || u > .985) return [0, 0, 0, 0];
  const a = v / edge, p = (u * 6 + a * 2.4 + .7 * sin(a * 3 + u * 5));
  const t = .12 + .52 * ridge(p * 2.5, 1.8) + .3 * ridge(p * 5.3 + 1, 5) - .2 * a ** 7;
  return [...RED2(t), min(1, d / 1.8) * min(1, (.985 - u) * w / 160)];
});

// ---------- Cành mai mờ và đèn lồng ----------
export const overlayDefs = `
<radialGradient id="canhMai" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#b3361c"/><stop offset=".5" stop-color="#ef9a3a"/><stop offset="1" stop-color="#ffdc8e"/></radialGradient>
<radialGradient id="denLong" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ffe09a"/><stop offset=".4" stop-color="#ff8a3c"/><stop offset="1" stop-color="#b5141c"/></radialGradient>
<filter id="nhoe2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="26"/></filter>`;
const PETAL = 'M0 0C-20-12-23-38-9-48L0-41L9-48C23-38 20-12 0 0Z';
const bloom = (x, y, s, r) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s.toFixed(2)})">` + [0, 72, 144, 216, 288].map(a => `<path d="${PETAL}" transform="rotate(${a})" fill="url(#canhMai)"/>`).join('') + '<circle r="7" fill="#7a1410"/></g>';
const branch = (x, y, a, len, w, seed) => {
  reseed(seed);
  let wood = '', flowers = '';
  const grow = (x, y, a, len, w, d) => {
    const n = d === 2 ? 9 : d === 1 ? 6 : 3, home = a;
    let side = rnd() < .5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      a = home + rnd(-18, 18);
      const k = len / n, nx = x + k * cos(a * PI / 180), ny = y + k * sin(a * PI / 180), ww = max(1.6, w * (1 - i / n * .8));
      wood += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}" stroke-width="${ww.toFixed(1)}"/>`;
      x = nx; y = ny;
      if (d > 0 && i > 0) { side = -side; grow(x, y, home + side * rnd(25, 48), len * rnd(.3, .46) * (1 - i / n * .35), ww * .6, d - 1); }
      if (rnd() < .6 && (d < 2 || i > 2)) flowers += bloom(x + rnd(-8, 8), y + rnd(-8, 8), rnd(.14, .36), rnd(360));
    }
  };
  grow(x, y, a, len, w, 2);
  return `<g fill="none" stroke="#3a0a0a" stroke-linecap="round">${wood}</g>${flowers}`;
};
const dust = (w, h, n, seed) => { reseed(seed); return Array.from({ length: n }, () => { const t = rnd(), y = h * (1 - rnd() ** 2 * .55); return `<circle cx="${rnd(w).toFixed(0)}" cy="${y.toFixed(0)}" r="${(t ** 3 * 2.6 + .6).toFixed(1)}" fill="#ffd27a" opacity="${rnd(.15, .75).toFixed(2)}"/>`; }).join(''); };
export const overlay = (w, h, { branches, n }) => `<defs>${overlayDefs}</defs><g opacity=".34">${branches.map(b => branch(...b)).join('')}</g>${dust(w, h, n, 9)}`;

export const lantern = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="150" fill="#ff8a2c" opacity=".34" filter="url(#nhoe2)"/><path d="M0-190V-74" stroke="#f0c36a" stroke-width="3"/><ellipse rx="78" ry="66" fill="url(#denLong)"/>` +
  [26, 52].map(r => `<ellipse rx="${r}" ry="66" fill="none" stroke="#ffd58a" stroke-opacity=".6" stroke-width="2.5"/>`).join('') + `<path d="M0-66V66" stroke="#ffd58a" stroke-opacity=".6" stroke-width="2.5"/><path d="M-30-76H30V-58H-30ZM-30 58H30V74H-30Z" fill="#f0c36a"/><path d="M-16 74V138M-5 74V150M6 74V146M16 74V136" stroke="#ffc65a" stroke-width="5" stroke-linecap="round"/></g>`;

// ---------- Hoa batik: cánh vải viền kem, gân và chấm sáp ----------
const KEM = '#f0c88a', TRANG = '#f7ebe4', SON = '#b8211f', LAM = '#1d3b40', LA = '#83a79d';
const wax = (d, f) => `<path d="${d}" fill="${f}" stroke="${KEM}" stroke-width="9" stroke-linejoin="round"/>`;
const dots = (list, c = KEM) => list.map(([x, y, r = 2.6]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const spin = (n, a0, body) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${a0 + i * 360 / n})">${body}</g>`).join('');
// Cánh hướng lên, gốc ở (0, 0)
const outer = wax('M0-30C-30-58-42-92-26-122C-16-118-8-126 0-142C8-126 16-118 26-122C42-92 30-58 0-30Z', TRANG) + line('M0-62C-2-82-2-96 0-116', KEM, 3.4) + dots([[-15, -100], [15, -100], [-18, -82], [18, -82], [-9, -114], [9, -114], [-13, -66], [13, -66]]);
const inner = wax('M0-8C-30-30-32-66 0-106C32-66 30-30 0-8Z', SON) + line('M0-26V-84M-9-32C-14-46-12-60-6-70M9-32C14-46 12-60 6-70', '#f3b98a', 3.6);
const core = `<circle r="23" fill="${KEM}"/><circle r="16" fill="${LAM}"/>` + dots([[0, 0, 3], [0, -9, 1.8], [8, 4, 1.8], [-8, 4, 1.8]]);
// Một bông: vòng cánh ngoài, vòng cánh trong, nhụy; mỗi vòng xòe khép một nhịp
export const flowerL = (x, y, s, r, o = {}) => [['xoe', spin(6, 30, outer)], ['xoe2', spin(6, 0, inner) + core]].map(([k, b]) => mv(k, x, y, at(x, y, s, b, r), { z: 3, ...o }));
const leafB = wax('M0 0C26-34 74-52 132-40C112-4 60 24 0 0Z', LA) + line('M12-4C46-22 80-32 116-34', KEM, 3.6) + line('M40-18C48-28 56-34 66-36M66-26C76-34 84-38 92-38M44-14C54-10 62-9 72-11M72-24C80-19 88-19 96-22', KEM, 2.8);
const leafL = (x, y, s, r, i) => mv('la', x, y, at(x, y, s, leafB, r), { s: i * .8, z: 1 });
const bud = (x, y, s, r, i) => mv('lac', x, y, at(x, y, s, wax('M0 0C-46-18-74-60-70-104C-40-96-14-60 0 0Z', TRANG) + dots([[-48, -76], [-38, -60], [-54, -90], [-28, -44]]) + wax('M0 0C46-18 74-60 70-104C40-96 14-60 0 0Z', SON) + line('M14-24C32-44 46-66 56-86', '#f3b98a', 3.6) +
  wax('M0 0C-34-40-36-92-8-128C0-86 6-40 0 0Z', LAM) + dots([[-12, -84], [-14, -66], [-10, -48]]) + wax('M0 0C34-36 40-90 18-132C-4-92-10-40 0 0Z', SON) + line('M6-24C14-50 16-76 15-102', '#f3b98a', 3.6) + wax('M-20 6C-18-22 18-22 20 6C10 20-10 20-20 6Z', SON), r), { a: 3, d: 4 + i, s: i * 1.7, z: 2 });
const stem = d => line(d, KEM, 22) + line(d, LAM, 12);
// Cành hoa mọc từ mép phải sang trái, như góc trên trang bìa slide
export const spray = () => [stem('M960 250C840 160 700 130 560 170C440 206 330 232 190 196') + stem('M470 198C430 250 420 290 380 340'),
  leafL(470, 196, 1.15, 118, 0), leafL(300, 214, .95, -78, 1), leafL(770, 152, .95, -50, 2), leafL(840, 178, 1.35, 78, 3), leafL(700, 138, .9, 150, 4), bud(190, 196, 1.12, -66, 0), bud(384, 336, .78, 200, 1), ...flowerL(590, 160, 1.02, 8)];
export const single = () => flowerL(170, 170, 1.05, 0);
