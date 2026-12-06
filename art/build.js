// npm run art            → vẽ lại toàn bộ hình trong public/art (chỉ cần khi sửa hình)
// npm run art -- hero     → chỉ vẽ các hình có tên chứa "hero"
process.env.UV_THREADPOOL_SIZE ||= String(availableParallelism()); // vẽ nhiều lớp cùng lúc
import { availableParallelism } from 'node:os';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { C, defs, patch, at, line, rnd, reseed } from './fabric.js';
import * as M from './motifs.js';
import { productArt } from './products.js';
import { night, nightDefs, branch, lantern } from './night.js';
import { mv, layered, flat } from './layers.js';

const out = fileURLToPath(new URL('../public/art/', import.meta.url));
await mkdir(out + 'lop', { recursive: true });
const only = process.argv[2];

async function render(name, w, h, body, { q = 80, cut = true } = {}) {
  if (only && !name.includes(only)) return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs()}<g filter="url(#weave)"><g${cut ? ' filter="url(#cut)"' : ''}>${body}</g></g></svg>`;
  await sharp(Buffer.from(svg), { unlimited: true }).webp({ quality: q, alphaQuality: 90 }).toFile(`${out}${name}.webp`);
  console.log(name);
}

// Cảnh nhiều lớp: phần đứng yên gộp lại, phần động cắt rời, vị trí ghi vào src/scenes.json
const made = {}, json = fileURLToPath(new URL('../src/scenes.json', import.meta.url));
async function scene(name, w, h, body, o = {}) {
  if (only && !name.includes(only)) return;
  made[name] = await layered(name, w, h, body, { out, defs: defs(), ...o }); console.log(name, made[name].l.length + ' lớp');
}
async function saveScenes() {
  const old = JSON.parse(await readFile(json, 'utf8').catch(() => '{}'));
  await writeFile(json, '{\n' + Object.entries({ ...old, ...made }).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
}

// Nền chắp vá: lưới lệch, các mảnh dùng chung đỉnh nên khít nhau như vải khâu
function quilt(w, h, nx, ny, fabs, seed, j = .24) {
  reseed(seed);
  const dx = w / nx, dy = h / ny, pt = [];
  for (let r = 0; r <= ny; r++) for (let c = 0; c <= nx; c++) pt.push([
    c === 0 ? -30 : c === nx ? w + 30 : c * dx + rnd(-j, j) * dx,
    r === 0 ? -30 : r === ny ? h + 30 : r * dy + rnd(-j, j) * dy
  ]);
  let s = '', last = -1;
  for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
    const i = r * (nx + 1) + c;
    let k; do k = Math.floor(rnd(fabs.length)); while (k === last); last = k;
    s += patch('M' + [pt[i], pt[i + 1], pt[i + nx + 2], pt[i + nx + 1]].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', fabs[k], { shadow: 4, inset: 10 });
  }
  return s;
}
const hill = (w, y, amp, ph, f, n = 2) => {
  let d = `M-40 ${y + amp * Math.sin(ph)}`;
  for (let i = 1; i <= 24; i++) d += `L${(-40 + (w + 80) * i / 24).toFixed(0)} ${(y + amp * Math.sin(ph + n * Math.PI * i / 24)).toFixed(1)}`;
  return patch(d + 'V1400H-40Z', f, { gold: 4, inset: 14 });
};
const mount = (x, y, w, h, f) => patch(`M${x - w} ${y}C${x - w * .7} ${y - h * .3} ${x - w * .5} ${y - h} ${x} ${y - h}C${x + w * .42} ${y - h} ${x + w * .62} ${y - h * .4} ${x + w} ${y}Z`, f, { gold: 5, inset: 14 }) +
  line(`M${x - w * .05} ${y - h * .86}C${x - w * .3} ${y - h * .7} ${x - w * .4} ${y - h * .4} ${x - w * .58} ${y - 20}M${x + w * .08} ${y - h * .8}C${x + w * .22} ${y - h * .6} ${x + w * .26} ${y - h * .3} ${x + w * .36} ${y - 20}M${x} ${y - h * .6}C${x - w * .1} ${y - h * .4} ${x - w * .12} ${y - h * .2} ${x - w * .16} ${y - 20}`, C.vang, 4);

// Núi chắp từ nhiều mảnh vải
let mq = 0;
const mountQ = (x, y, w, h, fabs, seed) => {
  const d = `M${x - w} ${y}C${x - w * .7} ${y - h * .3} ${x - w * .5} ${y - h} ${x} ${y - h}C${x + w * .42} ${y - h} ${x + w * .62} ${y - h * .4} ${x + w} ${y}Z`, id = 'mq' + (++mq);
  return `<path d="${d}" transform="translate(5 9)" fill="#0b1730" opacity=".28"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><g transform="translate(${x - w} ${y - h})">${quilt(2 * w, h, 4, 4, fabs, seed, .3)}</g></g><path d="${d}" fill="none" stroke="${C.vang}" stroke-width="7"/>`;
};

// Dải vải uốn theo đường cong: chia nhỏ và xoay từng lát để hoa văn chạy liền
function ribbon(f, n, width, fab, seam = true) {
  let s = '', sh = '', len = 0;
  const p = Array.from({ length: n + 1 }, (_, i) => f(i / n));
  for (let i = 0; i < n; i++) {
    const [x, y] = p[i], [X, Y] = p[i + 1], L = Math.hypot(X - x, Y - y), a = Math.atan2(Y - y, X - x) * 180 / Math.PI;
    const t = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(2)}) translate(${(-len).toFixed(1)} 0)`, w = (L + 2).toFixed(1), x0 = len.toFixed(1);
    s += `<g transform="${t}"><rect x="${x0}" y="${-width / 2}" width="${w}" height="${width}" fill="url(#${fab})"/><path d="M${x0} ${-width / 2 + 3}h${w}M${x0} ${width / 2 - 3}h${w}" stroke="${C.vang}" stroke-width="5"/></g>`;
    sh += `<g transform="translate(5 12) ${t}"><rect x="${x0}" y="${-width / 2}" width="${w}" height="${width}" fill="#0b1730"/></g>`;
    len += L;
  }
  const m = p[n / 2];
  return `<g opacity=".28">${sh}</g>${s}` + (seam ? line(`M${m[0]} ${m[1] - width / 2 - 22}V${m[1] + width / 2 + 22}`, C.trang, 6, 'stroke-dasharray="12 12"') : '');
}
const lotuses = (cx, y, w) => [mv('nhun', cx - w * .34, y, at(cx - w * .34, y + w * .07, 1, M.lotus()), { a: .22, d: 4 }), mv('nhun', cx + w * .4, y, at(cx + w * .4, y - 6, .8, M.lotus()), { a: .2, d: 5, s: 2 })];
const pond = (cx, y, w) => patch(M.disc(cx, y, w, w * .17), 'song', { gold: 4, inset: 12 }) + at(cx - w * .62, y + 4, 1, M.pad()) + at(cx + w * .6, y + 14, 1.1, M.pad('la'));
const house = (x, y, s = 1) => at(x, y, s, patch('M-120-120H120V0H-120Z', 'canvas') + patch('M-30-90H30V0H-30Z', 'nau', M.small) + patch('M-94-86H-52V-40H-94ZM52-86H94V-40H52Z', 'son', { st: null, shadow: 0 }) + patch('M-164-106C-130-130-100-180-84-210H84C100-180 130-130 164-106C80-92-80-92-164-106Z', 'ngoi', { gold: 4, st: null }));
const fish = (x, y, r) => at(x, y, 1, patch('M-70 0C-40-44 30-44 66 0C30 40-40 40-70 0Z', 'ngoi', { gold: 3, st: null }) + patch('M-62 0L-112-34L-98 0L-112 34Z', 'nghe', { st: null }) + `<circle cx="38" cy="-8" r="8" fill="#fff"/><circle cx="40" cy="-8" r="4" fill="${C.den}"/>`, r);
// Con chim gồm thân và cánh, cùng nhún một nhịp, cánh vỗ riêng
const birdL = (x, y, sc, args = [], o = {}) => {
  const k = { a: .7, d: 3.2, z: 3, ...o }, a = [...args]; while (a.length < 4) a.push(undefined);
  return [mv(k.k || 'nhun', x, y + 60 * sc, at(x, y, sc, M.bird(...a, 'than')), k), mv(k.k || 'nhun', x, y + 60 * sc, at(x, y, sc, M.bird(...a, 'canh')), { ...k, k2: 'vo', o2: [x + 48 * sc, y - 12 * sc] })];
};
// Ngựa phi: cả thân nhấp nhô, chân đạp lệch nhịp, bờm và đuôi lửa bập bùng
const horseL = (x, y, sc, ox, oy) => [['lua', 'lua', 0, 0], ['sau', 'dap', -84, 12], ['truoc', 'dap2', 48, 6], ['than']].map(([p, k2, hx, hy]) =>
  mv('phi', ox, oy, at(x, y, sc, M.horseParts[p]('cham')), { z: 3, ...(k2 && { k2, o2: [x + hx * sc, y + hy * sc] }) }));
const cloudL = (x, y, sc, f, c, flip = 1, o = {}) => mv('troi', x, y, at(x, y, sc, M.cloud(f, c), 0, flip), { a: 2.2, d: 13 + x % 7, s: x % 11, z: 1, ...o });
const leaves = (list, s, f2) => list.map(([x, y, r], i) => M.leaf(x, y, r, s, i % 2 ? 'la' : f2)).join('');

const GREEN = ['ngoc', 'la2', 'tcNgocS', 'la', 'caroLa', 'ngoc'], BLUE = ['bien', 'bien2', 'tcChamS', 'hoaCham', 'bien', 'songCham'];

// ---------- Trang chủ: hai người nâng cùng một dải vải qua ba miền ----------
const hero = (w, h, o) => {
  const foot = h - o.foot;
  const curve = t => [o.x + (w - 2 * o.x) * t, foot - 255 * o.ps + o.sag * Math.sin(Math.PI * t) + o.rip * Math.sin(t * Math.PI * 4)];
  return [o.mounts.map(m => mountQ(...m)).join(''), ...o.clouds.map(([x, y, sc, flip, f, c]) => cloudL(x, y, sc, f, c, flip)),
    hill(w, h - o.h[0], 24, .6, 'la') + o.back + hill(w, h - o.h[1], 30, 2.4, 'hoaVang') + hill(w, h - o.h[2], 24, .2, 'ngoc', 3) + pond(...o.pond) + o.mid +
    hill(w, h - o.h[3], 16, 1.4, 'caroLa') + hill(w, h - o.h[3] + 55, 12, 3.4, 'dao', 3) + hill(w, h - o.h[3] + 110, 10, 5, 'tcChamS', 1), ...lotuses(...o.pond),
    mv('lac', o.px, foot, at(o.px, foot, o.ps, M.person({ dress: 'son', hat: 'non', sash: 'nghe' })), { a: .7, d: 5, z: 2 }), mv('lac', w - o.px, foot, at(w - o.px, foot, o.ps, M.person({ dress: 'cham', hat: 'dong', collar: C.vang, turban: 'bien' }), 0, -1), { a: -.7, d: 5, z: 2 }),
    mv('dai', w / 2, foot, ribbon(curve, 80, o.rw, 'tcSonN'), { z: 2 })];
};
await scene('hero', 2400, 1080, hero(2400, 1080, {
  foot: 60, ps: 1.22, px: 250, x: 440, sag: 150, rip: 14, rw: 80, h: [400, 300, 240, 150],
  mounts: [[1180, 760, 460, 300, ['troi', 'troi2', 'hoaTroi', 'socBien'], 3], [560, 760, 330, 440, BLUE, 8], [1850, 780, 330, 450, GREEN, 15], [180, 780, 350, 580, GREEN, 5], [2230, 800, 350, 620, BLUE, 21]],
  clouds: [[960, 330, .8, 1, 'trang', C.dao], [1400, 220, .85, -1, 'dao', C.trang], [2200, 130, .7, -1, 'trang', C.nghe2], [200, 160, .7, 1, 'vang', C.son]],
  back: at(800, 715, .95, M.thapRua()) + at(1610, 722, .9, M.thienMu()), pond: [1200, 800, 270], mid: at(1200, 798, 1, M.motCot())
}));
await scene('hero-m', 900, 1000, hero(900, 1000, {
  foot: 50, ps: .8, px: 108, x: 232, sag: 70, rip: 6, rw: 56, h: [470, 350, 280, 130],
  mounts: [[440, 600, 260, 250, ['troi', 'troi2', 'hoaTroi', 'socBien'], 3], [130, 620, 230, 430, GREEN, 5], [790, 640, 240, 480, BLUE, 21]],
  clouds: [[250, 160, .55, 1, 'trang', C.dao], [640, 90, .5, -1, 'dao', C.trang]],
  back: at(235, 570, .68, M.thapRua()) + at(690, 580, .74, M.thienMu()), pond: [450, 712, 180], mid: at(450, 710, .78, M.motCot())
}));

// ---------- Sáu truyện ----------
const W = 1200, H = 900;
const trees = list => list.map(([x, y, sc, n, h, f, lv, k], i) => mv('lac', x, y, at(x, y, sc, M.bamboo(n, h, f)) + leaves(lv, k, 'ngoc'), { a: .9 + i % 3 * .25, d: 5 + i % 3, s: i * 1.3, z: 2 }));
const scenes = {
  'tam-cam': () => {
    const lv = [[90, 270, 200], [210, 262, -50], [400, 240, -30], [640, 300, 40], [800, 280, -40], [960, 310, 30], [330, 280, 130], [1080, 290, -40]];
    return [quilt(W, H, 5, 4, ['troi', 'troi2', 'hoaTroi', 'moc'], 11), cloudL(960, 130, .8, 'dao', C.trang, -1), hill(W, 720, 26, 1, 'la') + hill(W, 800, 20, 3, 'tcSonS') +
      patch('M-40 250C160 300 300 210 520 270C700 318 830 250 1240 300L1240 340C830 290 700 356 510 308C320 262 160 350-40 320Z', 'nau', { gold: 3 }),
      ...lv.map(([x, y, r], i) => mv('la', x, y, M.leaf(x, y, r, 1.35, i % 2 ? 'la' : 'la2'), { s: i * .7, z: 1 })),
      ...[[370, 410, 1], [760, 412, 1.2], [980, 430, .95]].map(([x, y, sc], i) => mv('dung', x + 10, 300, line(`M${x + 10} ${y - 60 * sc}V300`, C.nau, 6) + at(x, y, sc, M.thi()), { a: 5, d: 3.4 + i * .5, s: i, z: 2 })),
      ...birdL(600, 178, 1.4), mv('buoc', 880, 770, at(880, 700, 1.5, M.slipper(), -5), { z: 3 }), mv('buoc', 590, 815, at(590, 760, 1.15, M.slipper(), 8, -1), { s: 1.6, z: 3 }), mv('lac', 190, 860, at(190, 860, 1.05, M.person({ dress: 'hoaVang', hat: 'van', sash: 'son' })), { a: 1.3, d: 4.6, z: 2 })];
  },
  'cay-tre-tram-dot': () => [quilt(W, H, 5, 4, ['vang', 'biNghe', 'hoaVang', 'moc'], 23), cloudL(250, 170, .8, 'trang', C.son), mount(300, 760, 300, 260, 'la2') + hill(W, 730, 22, 1, 'hoaTroi'),
    ...trees([[60, 860, 1, 12, 80, 'la2', [[70, 190, 10], [80, 330, -20]], 1.4], [640, 860, 1.2, 12, 80, 'la', [[640, 180, 200], [660, 220, -30], [650, 470, 10]], 1.4], [770, 860, 1.5, 12, 80, 'la', [[770, 120, 20], [790, 330, -24], [740, 400, 160]], 1.4], [900, 860, 1.25, 12, 80, 'la2', [[920, 240, -20], [880, 480, 170]], 1.4], [1040, 860, 1.5, 12, 80, 'la', [[1040, 160, 190], [1010, 360, 200]], 1.4], [1150, 860, 1.1, 12, 80, 'la2', [], 1]]),
    hill(W, 810, 18, 3, 'tcNgocS'), mv('lac', 330, 860, at(330, 860, 1.2, M.person({ dress: 'nau', pants: 'cham', hat: 'dong', turban: 'son' })), { a: 1.4, d: 3.8, z: 3 }), mv('lac', 330, 860, at(400, 640, .8, M.bamboo(5), 52), { a: 1.4, d: 3.8, z: 3, k2: 'chat', o2: [400, 640] })],
  'thanh-giong': () => [quilt(W, H, 5, 4, ['dao', 'bi', 'hoaNhi', 'nghe'], 31) + patch(M.disc(920, 210, 130), 'nghe', { gold: 5 }), cloudL(240, 160, .8, 'trang', C.son), cloudL(1000, 300, .6, 'vang', C.son, -1), mount(160, 800, 280, 420, 'ngoc') + mount(1060, 800, 300, 340, 'la2') + hill(W, 740, 20, 1, 'la', 3) + hill(W, 810, 20, 3, 'tcSonS'),
    mv('phi', 560, 780, at(500, 640, 1.02, M.person({ dress: 'nghe', pants: 'cham', hat: 'dong', sash: 'son', turban: 'son' })), { z: 3 }), ...horseL(560, 590, 2.1, 560, 780),
    ...[[900, 470, 100, 1.1], [960, 500, 92, 1.3], [1010, 550, 100, 1]].map(([x, y, r, sc], i) => mv('lua', x, y, at(x, y, sc, M.flame(), r), { d: .7 + i * .16, z: 4 })),
    ...trees([[80, 880, .9, 6, 70, 'la', [[90, 500, -20], [80, 560, 10]], 1.2], [1130, 880, .9, 5, 70, 'la', [[1120, 570, 200], [1130, 610, 170]], 1.2]]), mv('phi', 560, 780, at(655, 400, .7, M.bamboo(5, 66), 24), { z: 3, k2: 'chat', o2: [655, 400] })],
  'tich-chu': () => [quilt(W, H, 5, 4, ['troi2', 'hoaTroi', 'trang', 'hoaNhi'], 47), cloudL(260, 160, .8, 'dao', C.trang), mount(980, 640, 260, 380, 'tim') + mount(700, 640, 240, 260, 'bien') + hill(W, 610, 20, 1, 'la') + patch('M760 590C700 680 900 720 780 940H1240V700C1060 690 960 640 900 590Z', 'song', { gold: 4 }) + house(230, 690) + at(640, 780, 1.15, M.bowl()),
    ...birdL(720, 290, 1.7, ['dao', 'tcNgocS', 'tim', C.son2], { k: 'bay', d: 6 }), mv('lac', 420, 890, at(420, 780, 2, M.boy('son')), { a: 2, d: 4.2, z: 3 }), mv('nhun', 1120, 760, at(1120, 760, 1.2, M.pad('la')), { a: .35, d: 4.4, z: 2 }), mv('nhun', 900, 860, at(900, 860, 1.4, M.pad()), { a: -.35, d: 4, z: 2 }), mv('nhun', 1030, 820, at(1030, 820, 1.4, M.lotus()), { a: .5, d: 3.6, s: 1, z: 2 })],
  'son-tinh-thuy-tinh': () => [quilt(W, H, 5, 4, ['nghe', 'vang', 'dao', 'biNghe'], 59), cloudL(960, 170, .8, 'tim', C.dao2, -1), cloudL(190, 150, .6, 'trang', C.nghe2), mount(210, 800, 300, 470, 'la2') + mount(760, 800, 260, 420, 'tim'),
    mv('nho', 480, 330, at(480, 330, .64, M.person({ dress: 'son', pants: 'nau', hat: 'van', sash: 'nghe' })), { z: 2 }), mount(480, 800, 330, 490, 'ngoc') + mount(330, 820, 220, 260, 'hoaTroi'),
    mv('song', 960, 800, at(960, 600, 1.9, M.wave('songCham')), { a: 1.8, d: 5, z: 2 }), mv('nhay', 900, 760, fish(900, 560, -24), { z: 3 }),
    ...[[1060, 700, 1.7, 'song', -1], [240, 780, 1.5, 'song', 1], [680, 790, 1.7, 'songCham', 1], [1080, 830, 1.5, 'song', 1]].map(([x, y, sc, f, fp], i) => mv('song', x, y + 100, at(x, y, sc, M.wave(f), 0, fp), { a: i % 2 ? -1.6 : 1.6, d: 4 + i * .6, s: i, z: 3 })), mv('nhay', 370, 860, fish(370, 750, 14), { s: 2.6, z: 3 })],
  'chu-cuoi': () => [quilt(W, H, 5, 4, ['cham', 'hoaCham', 'bien2', 'biCham'], 71) + patch(M.disc(600, 390, 350), 'vang', { gold: 8, inset: 16 }) + patch(M.disc(430, 200, 40), 'nghe', { shadow: 0 }) + patch(M.disc(850, 540, 34), 'nghe', { shadow: 0 }),
    mv('bay', 600, 670, at(600, 400, 2.1, M.banyan()), { d: 8, z: 2 }), mv('bay', 600, 670, at(740, 630, 1.3, M.boy('son')), { d: 8, z: 2 }), cloudL(180, 240, .85, 'tim', C.dao2), cloudL(1010, 330, .85, 'dao', C.trang, -1), cloudL(240, 560, .6, 'troi', C.trang, 1, { a: -3 }),
    hill(W, 750, 20, 1, 'ngoc') + house(190, 850, .8) + house(1010, 850, .9) + hill(W, 845, 10, 3, 'tcChamS')]
};
for (const [k, f] of Object.entries(scenes)) { const b = f(); await render('tale-' + k, W, H, flat(b), { q: 78 }); await scene('tale-' + k, W, H, b, { q: 78 }); }

// ---------- Vải nền, dải trang trí, biểu tượng, sản phẩm ----------
await render('patchwork', 1600, 700, quilt(1600, 700, 8, 4, ['son', 'tcSon', 'nghe', 'hoaNhi', 'cham', 'troi', 'tcCham', 'dao', 'ngoc', 'ran', 'hoaVang', 'tcNgoc', 'tim', 'caro', 'soc', 'song', 'la', 'tcTim'], 97), { q: 74 });
await render('strip', 1041, 72, `<rect width="1041" height="72" fill="url(#tcSonN)"/><path d="M0 3H1041M0 69H1041" stroke="${C.vang}" stroke-width="6"/>`, { cut: false, q: 84 });
await scene('frieze', 2400, 560, [hill(2400, 430, 20, 1, 'ngoc', 4) + at(420, 440, 1, M.motCot()) + at(1180, 440, 1, M.thapRua()) + at(1960, 442, .86, M.thienMu()),
  ...[130, 760, 1560, 2280].map((x, i) => mv('lac', x, 470, at(x, 470, .8, M.bamboo(5 - i % 2, 76)) + M.leaf(x, 250, -20) + M.leaf(x, 270, 190, 1, 'la'), { a: 1.8, d: 4.5 + i * .6, s: i, z: 1 })), hill(2400, 490, 12, 3, 'tcSonS', 5)], { q: 78 });
for (const k of Object.keys(M.emblem)) await render('emblem-' + k, 360, 360, at(180, 180, 1, M.emblem[k]()), { q: 84 });
await render('og', 1200, 630, quilt(1200, 630, 6, 3, ['son', 'tcSon', 'nghe', 'hoaNhi', 'cham', 'troi', 'tcCham', 'dao', 'ngoc'], 13) + at(600, 320, 2, M.emblem['tam-cam']()));
const grounds = new Set();
for (const [name, nen, body] of productArt()) {
  await render('sp-' + name, 800, 800, flat(body));
  if (nen && !grounds.has(nen)) { grounds.add(nen); await render('lop/' + nen, 800, 800, body[0]); }
  await scene('sp-' + name, 800, 800, body, { base: nen });
}

// ---------- Hình rời và cảnh cho bố cục dạng ô ----------
const wind = (w, h) => t => [-60 + (w + 120) * t, h / 2 + (h / 2 - 80) * Math.sin(t * Math.PI * 3.1 + .5)];
await render('lua', 2400, 640, ribbon(wind(2400, 640), 160, 92, 'tcSonN', false), { q: 78 });
await scene('roi-chim', 620, 420, [patch('M-20 330C140 300 360 350 640 300L640 332C380 376 150 334-20 360Z', 'nau', { gold: 3 }) + leaves([[90, 330, 200], [200, 322, -40], [430, 332, -36], [540, 322, 30]], 1.25, 'la2'), ...birdL(300, 200, 1.5)], { q: 84 });
await scene('roi-ngua', 760, 560, horseL(400, 300, 2.1, 400, 500), { q: 84 });
const spool = (x, y, f) => at(x, y, 1, patch('M-34-84H34V0H-34Z', f, M.small) + patch('M-46-98H46V-80H-46ZM-46-8H46V10H-46Z', 'nau', M.tiny));
await scene('workshop', 1600, 900, [quilt(1600, 900, 7, 4, ['vang', 'hoaVang', 'biNghe', 'moc', 'troi2'], 83),
  ...[['son', 'van', 'nghe', 300], ['la2', 'dong', '', 800], ['tim', 'van', 'vang', 1300]].map(([dress, hat, sash, x], i) => mv('lac', x, 1085, at(x, 1085 - (i % 2) * 20, 1.9, M.person({ dress, hat, sash: sash || undefined, turban: 'son' }), 0, i === 2 ? -1 : 1), { a: 1.1, d: 4 + i * .7, s: i * 1.4, z: 1 })),
  patch('M-40 690H1640V940H-40Z', 'nau', { gold: 5 }) + patch('M60 660H1540V760H60Z', 'tcSonN', { gold: 4, inset: 12 }) +
  spool(180, 690, 'son') + spool(560, 700, 'bien') + spool(1060, 695, 'ngoc') + at(400, 700, .8, M.slipper()) + at(760, 690, .9, M.thi()) + at(880, 700, .7, M.thi()) + at(1440, 690, .8, M.bowl()), ...birdL(1250, 690, .75, [], { a: .4 })], { q: 78 });

// ---------- Nền đêm ----------
async function plain(name, w, h, body, q = 80) {
  if (only && !name.includes(only)) return;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`), { unlimited: true }).webp({ quality: q, alphaQuality: 90 }).toFile(`${out}${name}.webp`);
  console.log(name);
}
await plain('nen-dem', 1920, 1200, night(1920, 1200, {
  glows: [[1750, 160, 820, '#c2186a', .62], [120, 980, 860, '#0f7f8c', .5], [60, 120, 560, '#6a1fa0', .5], [1500, 1180, 640, '#d0341f', .42]],
  bokeh: 22, petals: 26, branches: [[1960, 40, 157, 820, 26, 41], [-40, 1160, -30, 700, 24, 77]], lanterns: []
}), 82);
await plain('nen-dem-m', 900, 1600, night(900, 1600, {
  glows: [[860, 160, 760, '#c2186a', .62], [40, 1300, 800, '#0f7f8c', .5], [40, 620, 500, '#6a1fa0', .42], [860, 1560, 460, '#d0341f', .36]],
  bokeh: 16, petals: 18, branches: [[940, 60, 150, 560, 20, 41], [-40, 1500, -34, 520, 18, 77]], lanterns: []
}), 80);
await plain('canh-dao', 1100, 760, `<defs>${nightDefs}</defs>${branch(1130, 130, 163, 880, 26, 41)}`, 84);
await plain('den-long', 340, 400, `<defs>${nightDefs}</defs>${lantern(170, 200, 1)}`, 84);
if (Object.keys(made).length) await saveScenes();
