// Logo chữ "Mảnh" vẽ tay: mỗi nét là một đường giữa kèm bề rộng, như ngòi bút lông.
// Chạy: node art/logo.js  (ghi public/logo.svg và public/favicon.svg)
import { writeFileSync } from 'node:fs';

// Một nét: [x, y, bề rộng] nối mượt, trả về đường bao khép kín
function stroke(pts, n = 14) {
  const at = i => pts[Math.max(0, Math.min(pts.length - 1, i))], mid = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    mid.push([f(0), f(1), Math.max(.6, f(2))]);
  }
  mid.push(pts.at(-1));
  const L = [], R = [];
  mid.forEach(([x, y, w], i) => {
    const p = mid[Math.max(0, i - 1)], q = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2;
    L.push([x + nx, y + ny]); R.push([x - nx, y - ny]);
  });
  return 'M' + [...L, ...R.reverse()].map(p => p.map(v => +v.toFixed(1)).join(' ')).join('L') + 'Z';
}

// Thân chữ thường: đầu vát nhọn sang trái, chân hất nhẹ sang phải
const foot = x => [[x, 150, 21], [x + .5, 170, 20.5], [x + 3, 184, 16], [x + 8, 194, 9], [x + 18, 201, 1]];
const stem = (x, top = 100) => [[x - 17, top - 5, 1], [x - 7, top + 1, 11], [x, top + 16, 20], [x, top + 38, 21], ...foot(x)];
const arch = x => [[x + 4, 134, 3], [x + 15, 113, 7], [x + 32, 102, 12], [x + 46, 108, 17], [x + 53, 125, 21]];

const M = [
  // dải lụa bên trái, đổ thành nét sổ chéo
  [[24, 112, 1], [8, 100, 7], [4, 78, 12], [20, 56, 13], [46, 46, 13], [67, 58, 18], [82, 92, 23], [98, 132, 21], [109, 160, 13], [117, 180, .6]],
  // chân trái mảnh
  [[66, 60, 3], [64, 100, 8], [59, 150, 9], [49, 184, 10], [34, 199, 7], [18, 201, 1]],
  // nét hất lên
  [[117, 180, .6], [126, 146, 7], [140, 96, 9], [154, 62, 10], [168, 42, 8], [184, 34, 1]],
  // chân phải đậm
  [[157, 55, 6], [160, 76, 20], [162, 105, 23], [163, 140, 23], [164, 166, 22], [167, 183, 17], [173, 194, 9], [185, 201, 1]]
];
const A = [
  [[254, 118, 4], [239, 103, 8], [219, 104, 14], [206, 124, 20], [204, 152, 21], [211, 183, 18], [227, 196, 10], [243, 186, 5], [255, 166, 3]],
  stem(261)
];
// dấu hỏi như cánh chim
const HOOK = [[[214, 62, 1], [220, 48, 8], [235, 40, 12], [249, 47, 12], [247, 62, 9], [236, 72, 6], [231, 83, 2]]];
const N = [stem(305), [...arch(305), ...foot(359)]];
const H = [
  [[382, 24, 1], [391, 32, 10], [402, 46, 19], [405, 68, 21], [405, 95, 21], [405, 122, 21], ...foot(405)],
  // chân cuối vòng lại thành dải lụa
  [...arch(405), [459, 148, 21.5], [464, 176, 20.5], [481, 197, 15], [503, 192, 11], [512, 172, 9], [503, 156, 7], [490, 162, 4], [492, 172, 1]]
];
const d = a => a.map(s => stroke(s)).join('');
const grad = (id, y1, y2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="#fffaf0"/><stop offset=".42" stop-color="#ffdce4"/><stop offset=".72" stop-color="#ffb08f"/><stop offset="1" stop-color="#ffc94d"/></linearGradient>`;

writeFileSync('public/logo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 16 526 192"><defs>${grad('g', 30, 205)}</defs><path fill="url(#g)" d="${d([...M, ...A, ...HOOK, ...N, ...H])}"/></svg>\n`);
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${grad('g', 30, 205)}<linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a51c5c"/><stop offset="1" stop-color="#1a0f2e"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#b)"/><path transform="translate(7.5 1.5) scale(.255)" fill="url(#g)" stroke="url(#g)" stroke-width="5" d="${d(M)}"/></svg>\n`);
