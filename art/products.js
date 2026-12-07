// Hình minh họa sản phẩm: thân canvas mộc + mảnh vải vụn + họa tiết truyện
import { C, patch, at, line, fl } from './fabric.js';
import { emblem, disc, small, leaf, bird, thi, bamboo, horseParts, bowl, peaks, wave, banyan, boy } from './motifs.js';
import { mv } from './layers.js';

const THEME = {
  'tam-cam': { bg: '#ffd9d2', a: 'son', b: 'tcSon', c: 'hoaVang', p: 'troi' },
  'cay-tre-tram-dot': { bg: '#fbe7a3', a: 'la2', b: 'tcNgoc', c: 'caroLa', p: 'vang' },
  'thanh-giong': { bg: '#ffd0a8', a: 'nghe', b: 'tcSon', c: 'caro', p: 'dao' },
  'tich-chu': { bg: '#cdeee6', a: 'bien', b: 'tcNgoc', c: 'hoaNhi', p: 'troi2' },
  'son-tinh-thuy-tinh': { bg: '#c9e4f3', a: 'bien2', b: 'tcCham', c: 'song', p: 'nghe' },
  'chu-cuoi': { bg: '#d9d0ee', a: 'tim', b: 'tcTim', c: 'biCham', p: 'cham' }
};
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#8d7440" stroke-width="10"/><circle cx="${x}" cy="${y - 1}" r="${r}" fill="none" stroke="#ecd089" stroke-width="5"/>`;
const tassel = (x, y, c = C.son) => [-14, -9, -4, 0, 4, 9, 14].map(d => line(`M${x} ${y + 8}Q${x + d * .6} ${y + 40} ${x + d} ${y + 86}`, c, 5)).join('') + `<circle cx="${x}" cy="${y}" r="11" fill="${C.nghe}"/>` + line(`M${x - 8} ${y + 20}h16`, C.vang, 5);
const nfc = (x, y) => `<circle cx="${x}" cy="${y}" r="21" fill="${C.trang}" stroke="${C.cham}" stroke-width="3"/>` + line(`M${x - 8} ${y - 6}q5 6 0 12M${x - 1} ${y - 10}q9 10 0 20M${x + 6} ${y - 14}q13 14 0 28`, C.cham, 3);

const sticker = ([x, y, r, f], i, e) => at(x, y, 1, patch(i % 2 ? disc(0, 0, 138) : rr(-135, -135, 270, 270, 46), '#fffdf4', { st: null, shadow: 12 }) + patch(i % 2 ? disc(0, 0, 122) : rr(-119, -119, 238, 238, 36), f, { shadow: 0 }) + at(0, 0, .68, e()), r);
const lixi = ([x, y, r, f, g], t, e) => at(x, y, 1, patch(rr(-122, -210, 244, 420, 16), f, { shadow: 14, gold: 4, st: C.vang }) + patch('M-122-210H122V-120C60-70-60-70-122-120Z', g, { gold: 4 }) + `<circle cx="0" cy="-92" r="19" fill="${C.nghe}" stroke="${C.son2}" stroke-width="4"/>` + patch(disc(0, 62, 98), 'moc', { st: C.son }) + at(0, 62, .58, e()), r);
const shapes = {
  sotay: (t, e) => patch(rr(-185, -250, 370, 500, 20), 'canvas', { st: C.nau, shadow: 16 }) + patch('M-165-250H-105V250H-165C-178 250-185 240-185 230V-230C-185-242-178-250-165-250Z', t.b, { shadow: 0 }) + patch(rr(-78, -190, 236, 300, 10), t.p, {}) + at(40, -40, .76, e()) + patch(rr(-78, 138, 236, 62, 8), t.c, {}) + line('M170-250V250', C.son2, 9),
  vi: (t, e) => patch(rr(-235, -165, 470, 330, 26), 'canvas', { st: C.nau, shadow: 16 }) + patch(rr(-235, 70, 470, 95, 22), t.b, { shadow: 0 }) + patch(rr(-205, -140, 250, 190, 12), t.p, {}) + at(-80, -46, .55, e()) + patch(rr(70, -140, 138, 190, 12), t.a, {}) + `<circle cx="139" cy="-44" r="19" fill="${C.nghe}" stroke="#8d7440" stroke-width="4"/>`,
  mockhoa: (t, e) => line('M0-206V-150', C.nau, 14) + ring(0, -238, 44) + patch('M0-165C120-165 190-84 190 24C190 132 110 214 0 214C-110 214-190 132-190 24C-190-84-120-165 0-165Z', t.p, { shadow: 14, gold: 5 }) + patch('M-168 100C-60 130 60 130 168 100C140 174 80 214 0 214C-80 214-140 174-168 100Z', t.b, { shadow: 0 }) + at(0, 4, .92, e()),
  cottoc: (t, e) => {
    let s = '';
    for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI; s += at(170 * Math.cos(a), 170 * Math.sin(a), 1, patch('M-44-72C-10-96 34-92 46-66C58-20 56 30 40 72C10 92-30 88-46 66C-58 20-54-30-44-72Z', [t.a, t.b, t.c, t.p][i % 4], small), a * 180 / Math.PI); }
    return s;
  },
  kep: (t, e) => `<rect x="-250" y="30" width="500" height="26" rx="13" fill="#b79751"/><rect x="-250" y="30" width="500" height="10" rx="5" fill="#f0d795"/>` + patch('M-20 0C-90-120-240-130-262-60C-276 0-276 60-250 110C-200 160-90 100-20 30Z', t.a, { shadow: 12, gold: 4 }) + patch('M20 0C90-120 240-130 262-60C276 0 276 60 250 110C200 160 90 100 20 30Z', t.b, { shadow: 12, gold: 4 }) + at(0, 10, .66, patch(disc(0, 0, 155), t.p, { gold: 6 }) + at(0, 0, .86, e())),
  longden: (t, e) => line('M0-400V-230', C.nau, 8) + patch('M-70-206C-250-170-250 150-70 186H70C250 150 250-170 70-206Z', t.a, { shadow: 16, gold: 5 }) + patch('M-34-206C-190-160-190 140-34 186H34C190 140 190-160 34-206Z', t.p, { shadow: 0, gold: 4 }) + at(0, -8, .8, e()) + patch(rr(-70, -240, 140, 38, 8), 'nghe', { st: null }) + patch(rr(-70, 180, 140, 38, 8), t.b, { st: null }),
  treo: (t, e) => line('M0-420V250', C.son, 8) + patch('M0-320L84-236L0-152L-84-236Z', t.a, { gold: 4 }) + fl(0, -236, 22, C.vang, C.son) + patch('M0 140L62 202L0 264L-62 202Z', t.c, { gold: 4 }) + at(0, -10, 1, patch('M0-180L180 0L0 180L-180 0Z', t.p, { gold: 5, shadow: 12 }) + at(0, 4, .62, e())),
  the: (t, e) => patch('M-125-190L-70-250H70L125-190V230C125 244 116 250 105 250H-105C-116 250-125 244-125 230Z', 'canvas', { st: C.nau, shadow: 14 }) + ring(0, -206, 20) + line('M0-206C-60-330 60-330 0-206', C.nau, 11) + patch(rr(-100, -160, 200, 220, 10), t.p, {}) + at(0, -50, .62, e()) + patch('M-125 84H125V186H-125Z', t.b, { shadow: 0 }) + nfc(84, 216)
};
// Vị trí họa tiết [x, y, tỉ lệ] và tua [x, y, màu] trên từng món
const SPOT = { sotay: [40, -40, .76], vi: [-80, -46, .55], mockhoa: [0, 4, .92], kep: [0, 10, .568], longden: [0, -8, .8], treo: [0, -6, .62], the: [0, -50, .62] };
const TUA = { mockhoa: [[0, 224]], longden: [[-40, 226, C.nghe2], [40, 226, C.nghe2], [0, 236]], treo: [[0, 268]] };
// Họa tiết chia phần: [chuyển động riêng trong dong.css, tâm xoay, hình]. Phần đầu không có chuyển động thì nằm luôn trên thân món.
const birdP = (x, y, s, ...a) => [['gat', [x, y + 40 * s], at(x, y, s, bird(...a, 'than'))], ['vo', [x + 48 * s, y - 12 * s], at(x, y, s, bird(...a, 'canh'))]];
const horseP = p => at(-6, 14, .95, horseParts[p]('cham'));
const parts = {
  'tam-cam': () => [['', 0, leaf(-30, 70, 14, .9) + leaf(-30, 80, 160, .8, 'la')], ['dua', [82, 34], at(74, 78, .72, thi())], ...birdP(-8, -12, .95, 'nghe', 'tcCham', 'cham', C.den)],
  'cay-tre-tram-dot': () => [['lay', [-44, 130], at(-44, 130, .82, bamboo(4)) + leaf(-44, -60, 200, .8) + leaf(-40, -40, 160, .8, 'la')], ['lay2', [60, 150], at(22, 150, .95, bamboo(4)) + at(84, 124, .7, bamboo(4)) + leaf(30, -60, -40, .8) + leaf(26, -50, 10, .9, 'la')]],
  'thanh-giong': () => [['lua', [-40, 10], horseP('lua')], ['dap', [-86, 25], horseP('sau')], ['dap2', [40, 20], horseP('truoc')], ['gat', [-6, 30], horseP('than')]],
  'tich-chu': () => [['', 0, at(0, 66, .95, bowl())], ...birdP(0, -40, .78, 'dao', 'tcNgocS', 'tim', C.son2)],
  'son-tinh-thuy-tinh': () => [['', 0, at(0, 10, .84, peaks())], ['song', [0, 130], at(0, 40, .84, wave())]],
  'chu-cuoi': () => [['', 0, patch(disc(0, 0, 138), 'vang', { ...small, gold: 4 })], ['lay', [0, 124], at(0, 22, .78, banyan())], ['lay2', [64, 120], at(64, 92, .56, boy('son'))]]
};
const none = () => '';
// Dựng một món ở (x, y): các lớp cùng kiểu động k quanh tâm o, mỗi phần có thêm chuyển động riêng
const item = (kind, t, tale, [x, y, s, r = 0], k, o, opt = {}, extra = '') => {
  const c = Math.cos(r * Math.PI / 180) * s, n = Math.sin(r * Math.PI / 180) * s, P = (a, b) => [x + a * c - b * n, y + a * n + b * c], put = b => at(x, y, s, b, r);
  const lay = (body, k2, p) => mv(k, ...o, put(body), k2 ? { ...opt, k2, o2: P(...p) } : opt);
  const tua = (TUA[kind] || []).map((a, i) => lay(tassel(...a), i % 2 ? 'tua2' : 'tua', a));
  if (kind === 'cottoc') return [lay(shapes.cottoc(t, none)), lay(at(205, 215, .62, patch(disc(0, 0, 150), 'canvas', { st: C.nau, shadow: 14 }) + at(0, 0, .8, emblem[tale]())), 'dua', [150, 140])];
  const [ex, ey, es] = SPOT[kind], list = parts[tale](), still = list[0][0] ? '' : at(ex, ey, es, list.shift()[2]);
  return [...tua, lay(shapes[kind](t, none) + still + extra), ...list.map(([k2, p, b]) => lay(at(ex, ey, es, b), k2, [ex + p[0] * es, ey + p[1] * es]))];
};
const single = { sotay: .98, vi: 1.1, mockhoa: 1.08, cottoc: 1.02, kep: 1.1, sticker: 1.12, lixi: 1.12, longden: .98, treo: .96 };
// Twin set: hai món cắt từ cùng một dải vải
const pair = {
  the: (t, n) => [...item('the', t, n, [225, 430, 1.08, -7], 'dung', [215, 205]), ...item('the', t, n, [575, 430, 1.08, 7], 'dung', [600, 205], { s: 1.6 })],
  sotay: (t, n) => [...item('sotay', t, n, [245, 375, .86, -8], 'tho', [245, 375], {}, nfc(118, 225)), ...item('sotay', t, n, [555, 435, .86, 7], 'tho', [555, 435], { s: 2.4 }, nfc(118, 225))],
  vi: (t, n) => [...item('vi', t, n, [365, 240, .98, -7], 'tho', [365, 240], {}, nfc(198, 118)), ...item('vi', t, n, [440, 570, .98, 5], 'tho', [440, 570], { s: 2.4 }, nfc(198, 118))]
};
// Món treo thì đung đưa từ móc, món nằm thì nhấc nhẹ
const HANG = { mockhoa: [400, 150], longden: [400, 10], treo: [400, 10] };
// Tên hình khớp với cột `art` của sản phẩm mẫu trong src/seed.js. Đuôi "2" = twin set.
const ART = {
  'tam-cam': ['the2', 'sotay', 'mockhoa', 'cottoc'], 'cay-tre-tram-dot': ['sotay2', 'mockhoa', 'sticker', 'vi'], 'thanh-giong': ['vi2', 'mockhoa', 'lixi', 'sticker'],
  'tich-chu': ['the2', 'kep', 'sotay'], 'son-tinh-thuy-tinh': ['vi2', 'cottoc', 'treo', 'mockhoa'], 'chu-cuoi': ['sotay2', 'longden', 'kep', 'sticker']
};
const ground = c => `<rect x="-20" y="-20" width="840" height="840" fill="${c}"/>`;
// Miếng dán và bao lì xì: thân một lớp, họa tiết một lớp
const duo = (k, o, opt, base, art, p, k2) => [mv(k, ...o, base, opt), mv(k, ...o, art, { ...opt, k2, o2: p })];
const split = (kind, t, tale) => {
  const e = emblem[tale], A = b => at(400, 405, 1.12, b), k2 = tale === 'thanh-giong' ? 'gat' : 'lay';
  if (kind === 'sticker') return [[-150, -160, -10, t.p], [150, -130, 8, t.a], [-130, 150, 6, t.c], [150, 160, -8, 'canvas']].flatMap((x, i) => { const o = [400 + x[0] * 1.12, 405 + x[1] * 1.12]; return duo('tho', o, { s: i * 1.1 }, A(sticker(x, i, none)), A(at(x[0], x[1], .68, e(), x[2])), [o[0], o[1] + 70], k2); });
  if (kind === 'lixi') return [[-135, -20, -8, 'son', t.b], [135, 20, 7, t.a, t.c]].flatMap((x, i) => duo('tho', [400 + x[0] * 1.12, 640], { s: i * 2.2 }, A(lixi(x, t, none)), A(at(x[0], x[1], 1, at(0, 62, .58, e()), x[2])), [400 + x[0] * 1.12, 405 + (x[1] + 90) * 1.12], k2));
  const o = HANG[kind] || [400, 405];
  return item(kind, t, tale, [400, kind === 'treo' ? 425 : 405, single[kind], kind === 'sotay' || kind === 'vi' ? -5 : 0], HANG[kind] ? 'dung' : kind === 'kep' ? 'lac' : 'tho', o, kind === 'kep' ? { a: 2.4 } : {});
};
// Trả về [tên, nền dùng chung, các lớp]
export function* productArt() {
  for (const [tale, kinds] of Object.entries(ART)) for (const k of kinds) {
    const t = THEME[tale], b = k.replace('2', '');
    yield [`${tale}-${k}`, 'nen-' + tale, [ground(t.bg), ...(k !== b ? pair[b](t, tale) : split(b, t, tale))]];
  }
  const n = 'tam-cam', t = THEME[n];
  yield ['qua-doanh-nghiep', '', [ground('#ffd9d2') + patch(rr(50, 120, 700, 570, 22), '#c99a68', { st: null, shadow: 18 }) + patch(rr(84, 152, 632, 506, 14), 'trang', { st: null, shadow: 0 }),
    ...item('sotay', t, n, [275, 405, .88], 'tho', [275, 405]), ...item('the', t, n, [575, 345, .56, 5], 'dung', [590, 225], { s: 1 }),
    mv('tho', 575, 580, at(575, 580, 1, patch(rr(-105, -60, 210, 120, 8), C.moc, { st: C.son }) + line('M-66-22H66M-66 4H40M-66 28H54', C.cham, 5)), { s: 3 })]];
}
