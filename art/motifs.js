// Họa tiết truyện, di tích và nhân vật. Mỗi hàm vẽ quanh gốc (0,0).
import { C, patch, line, at, fl } from './fabric.js';
export const small = { inset: 6, sw: 2.2, dash: '7 6', shadow: 4 };
export const tiny = { st: null, shadow: 3 };
export const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
export const disc = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`;
const blush = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f0606f" opacity=".75" filter="url(#blush)"/>`;

export const leaf = (x, y, r, s = 1, f = 'la2') => at(x, y, s, patch('M0 0C18-26 60-32 92-14C66 14 26 20 0 0Z', f, tiny) + line('M6-2C34-10 60-14 84-13', C.vang, 2), r);

// part: '' cả con, 'than' không cánh, 'canh' chỉ cánh
export const bird = (body = 'nghe', wing = 'tcCham', tail = 'cham', mask = C.den, part = '') => (part === 'canh' ? '' :
  patch('M-74 18L-168 48L-146 64L-160 88L-52 46Z', tail, small) +
  patch('M-92 20C-72-40-12-70 38-62C54-92 102-90 110-56C113-34 102-14 86 2C70 48 10 62-30 47C-56 41-78 34-92 20Z', body, small)) +
  (part === 'than' ? '' :   patch('M-78 34C-60-30 20-46 58-14C46 26-16 52-78 34Z', wing, { ...small, gold: 3 }) +
  line('M-56 28C-36 0 0-16 34-12M-34 32C-16 14 12 2 40 2', C.vang, 3)) + (part === 'canh' ? '' :
  `<path d="M56-70C76-86 104-76 110-58L78-50Z" fill="${mask}"/><circle cx="84" cy="-62" r="6" fill="#fff"/><circle cx="85" cy="-62" r="3" fill="${C.den}"/>` +
  blush(76, -38, 10) + `<path d="M108-62L146-48L106-40Z" fill="${C.son}" stroke="${C.son2}" stroke-width="2"/>`);

export const thi = () => patch(disc(0, 8, 52, 47), 'nghe', small) + patch('M0-34C-22-58-44-48-50-32C-32-34-22-24-14-16C-8-30 8-30 14-16C24-26 34-34 50-32C44-50 22-58 0-34Z', 'la2', tiny) + line('M0-36C0-50 6-60 12-66', C.nau, 6);

export const slipper = (f = 'son') => patch('M-118 18C-122-26-84-52-56-34C-26-4 34-8 78-44C100-62 136-58 126-34C122 6 84 46 20 50L-92 50C-110 46-118 34-118 18Z', f, { ...small, gold: 3 }) +
  `<path d="M-104 4C-94-26-70-30-56-16C-38 2-12 8 10 6C-10 26-84 34-104 4Z" fill="${C.cham}"/>` + line('M-112 46C-40 62 60 58 122-18', C.vang, 6) + fl(56, 8, 10, C.vang, C.trang) + fl(86, -14, 6, C.dao2, C.vang);

export const bamboo = (n = 5, h = 76, f = 'la') => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const y = -i * h;
    s += patch(`M-21 ${y}C-25 ${y - 6} -18 ${y - 14} -18 ${y - h / 2}C-18 ${y - h + 12} -24 ${y - h + 8} -21 ${y - h + 3}H21C24 ${y - h + 8} 18 ${y - h + 12} 18 ${y - h / 2}C18 ${y - 14} 25 ${y - 6} 21 ${y}Z`, i % 2 ? f : 'la2', { ...small, inset: 5 }) + line(`M-23 ${y - 1}H23`, C.vang, 5);
  }
  return s;
};

export const flame = (f1 = 'son', f2 = 'nghe') => patch('M0 0C-34-14-40-54-16-84C-18-60-4-58 2-74C6-98-2-112-10-128C28-112 48-74 40-44C50-52 52-62 52-70C66-38 50-6 0 0Z', f1, tiny) + patch('M4-6C-16-18-16-40-2-56C2-42 12-48 14-62C32-40 28-14 4-6Z', f2, tiny);

// Các phần của ngựa, xếp từ sau ra trước
export const horseParts = {
  lua: () => at(-92, -8, .95, flame(), -104) + at(40, -60, .5, flame(), -40) + at(62, -92, .5, flame(), -34) + at(22, -32, .5, flame(), -48),
  sau: body => patch('M-88 4L-58 24L-84 62L-112 94L-100 112L-128 108L-106 54L-100 16Z', body, tiny) + patch('M-66 10L-32 24L-44 62L-60 102L-46 116L-74 116L-66 58Z', body, tiny),
  truoc: body => patch('M36 12L72 44L66 88L82 104L56 106L48 54L18 20Z', body, tiny) + patch('M58-4C84 4 104 2 118-6L128 28L144 44L122 50L104 22C84 32 58 32 44 20Z', body, tiny),
  than: body => patch('M-98-12C-78-54-22-44 24-44C44-56 54-96 78-120L84-146L98-124C114-114 130-90 144-72C148-58 134-50 122-54C110-58 104-64 98-62C92-38 84-8 66 16C40 32-20 24-50 26C-82 30-104 12-98-12Z', body, { ...small, st: C.vang }) +
  patch('M-48-46C-20-40 6-42 24-46L32 4C6 12-28 12-50 6Z', 'tcSonS', { ...small, gold: 3 }) +
  line('M92-112C88-96 92-76 100-62M100-100L138-66', C.son, 5) + fl(94, -92, 6, C.vang, C.son) + `<circle cx="108" cy="-96" r="4.5" fill="#fff"/>`
};
export const horse = (body = 'cham') => Object.values(horseParts).map(f => f(body)).join('');

export const bowl = () => patch('M-92-6H92C88 48 46 72 0 72C-46 72-88 48-92-6Z', 'nau', small) + `<ellipse cx="0" cy="-6" rx="92" ry="20" fill="${C.nau2}"/><ellipse cx="0" cy="-4" rx="80" ry="14" fill="${C.troi}"/>` + line('M-50-6C-30-12-14 0 6-5S40-8 54-3', C.trang, 3) + line('M-70 26C-40 46 40 46 70 26', C.nghe, 4, 'stroke-dasharray="1 12"');

export const peaks = () => {
  const g = { ...small, gold: 4 };
  return patch('M-150 60C-130 0-112-60-84-70C-56-74-46-20-20 60Z', 'ngoc', g) + patch('M10 60C30 0 60-84 92-82C120-78 136 0 152 60Z', 'la2', g) + patch('M-74 70C-50-30-24-136 4-138C36-136 58-30 84 70Z', 'bien2', g) +
    line('M4-112C-12-70-22-30-34 30M8-96C26-50 34-10 46 40M92-60C84-30 72 0 60 30M-88-48C-96-20-104 10-116 40', C.vang, 4);
};
export const wave = (f = 'song') => patch('M-160 70C-150 10-96-16-52 4C-78 6-82 34-62 38C-30 40-20-6 24-6C62-4 70 30 50 40C82 44 104 4 160 22V110H-160Z', f, small) +
  line('M-146 48C-126 10-84 0-60 10M-44 48C-22 34-8 8 24 8C46 10 52 26 44 34M76 44C98 36 120 26 150 38', C.trang, 6) + `<circle cx="-40" cy="-18" r="6" fill="${C.trang}"/><circle cx="-18" cy="-32" r="4" fill="${C.trang}"/><circle cx="66" cy="-20" r="5" fill="${C.trang}"/>`;

// Cậu bé ngồi bó gối (Cuội, Tích Chu)
export const boy = (shirt = 'nau') =>
  patch('M-34 50C-44 10-30-18 0-18C32-18 42 10 36 50Z', shirt, small) + patch('M-40 54C-30 26 0 24 14 40L46 54Z', 'cham', tiny) + `<circle cx="2" cy="-42" r="27" fill="${C.da}"/><path d="M-26-44C-26-74 30-78 30-44C16-58-8-60-26-44Z" fill="${C.den}"/><circle cx="2" cy="-76" r="10" fill="${C.den}"/>` + line('M-26-52C-8-62 14-62 30-52', C.son, 8) +
  blush(-12, -32, 6) + blush(17, -32, 6) + line('M-12-41q4-4 8 0M8-41q4-4 8 0', C.den, 2.6) + line('M-2-28q4 4 8 0', C.son2, 2.6);

export const blob = (x, y, r) => {
  const n = 7, p = t => `${(x + r * .86 * Math.cos(t)).toFixed(1)} ${(y + r * .8 * Math.sin(t)).toFixed(1)}`;
  let d = 'M' + p(0);
  for (let i = 1; i <= n; i++) d += `A${r * .42} ${r * .42} 0 0 1 ${p(i / n * 2 * Math.PI)}`;
  return d + 'Z';
};
export const banyan = () => patch('M-30 130C-14 80-26 40-60 4L-44-8C-18 10-8 20-2-20L18-22C16 16 30 8 58-14L70 0C34 30 24 70 40 130L22 118L6 132L-10 118Z', 'nau', small) +
  [[-74, -22, 60], [64, -36, 62], [-8, -66, 74], [-44, -62, 46], [42, -78, 48]].map(([x, y, r], i) => patch(blob(x, y, r), ['la2', 'la', 'ngoc', 'caroLa', 'socLa'][i], small)).join('') +
  line('M-70 24v40M-84 22v26M66 18v44M80 14v24', C.nau, 3);

export const cloud = (f = 'trang', c = C.dao) => patch('M-150 30C-176 30-176-4-144-4C-150-44-96-56-78-28C-62-74 12-72 20-24C42-50 92-38 84 0C130-6 170 14 214 6C180 34 130 34 96 30Z', f, { st: null, shadow: 5 }) +
  line('M-128 14C-132-10-100-18-96 4C-96 18-116 16-112 4M-44 8C-56-30 0-44 2-8C2 12-30 12-26-8C-24-16-14-16-12-8M40 12C34-12 66-18 66 2C66 12 52 12 54 2', c, 5);

export const lotus = (f = 'dao') => patch('M-58-6C-50-34-30-34-20-22C-34 0-20 10 0 12C-30 18-52 12-58-6Z', f, tiny) + patch('M58-6C50-34 30-34 20-22C34 0 20 10 0 12C30 18 52 12 58-6Z', f, tiny) + patch('M-36-34C-18-38-6-24 0-8C6-24 18-38 36-34C38-8 22 12 0 12C-22 12-38-8-36-34Z', 'bi', tiny) + patch('M0-58C20-38 20-6 0 12C-20-6-20-38 0-58Z', f, tiny) + line('M0-40V0', C.vang, 2);
export const pad = (f = 'la2') => patch('M0 0L46-12C40-30-44-32-52-4C-56 20 48 24 52 2Z', f, tiny) + line('M0 0L-38-12M0 0L-40 6M0 0L-6 14M0 0L30 10M0 0L-4-20', C.vang, 2);

const roof = (w, h, y, f = 'ngoi', o = .5) => patch(`M${-w} ${y}C${-w * .72} ${y - 4} ${-w * .56} ${y - h * .5} ${-w * o} ${y - h}H${w * o}C${w * .56} ${y - h * .5} ${w * .72} ${y - 4} ${w} ${y}C${w * .92} ${y + 12} ${w * .6} ${y + 14} 0 ${y + 14}C${-w * .6} ${y + 14} ${-w * .92} ${y + 12} ${-w} ${y}Z`, f, { st: null, shadow: 6, gold: 4 }) +
  line(`M${-w} ${y}q-12-4-12-18M${w} ${y}q12-4 12-18`, C.nghe, 6);

// Chùa Một Cột
export const motCot = () =>
  patch(rect(-22, -120, 44, 130), 'moc', { st: null }) + line('M-22-90H22M-22-50H22M-22-14H22', '#c9b88d', 4) +
  line('M-16-84C-60-96-92-110-104-132M16-84C60-96 92-110 104-132', C.nau, 13) +
  patch(rect(-122, -146, 244, 20), 'nau', { st: null }) + patch(rect(-92, -236, 184, 90), 'son', { ...small, st: C.vang }) +
  patch(rect(-30, -222, 60, 76), 'nghe', small) + line('M0-220V-148', C.son2, 4) + [-72, 50].map(x => patch(rect(x, -214, 22, 46), 'ngoc', { st: C.vang, inset: 5, sw: 2, dash: '4 4', shadow: 0 })).join('') +
  line('M-118-168H118M-118-148V-176M-86-148V-168M-54-148V-168M54-148V-168M86-148V-168M118-148V-176', C.nghe, 6) +
  roof(158, 74, -236, 'ngoi', .42) + line('M-66-312H66', C.nghe, 9) + line('M-66-312q-18-2-16-20M66-312q18-2 16-20', C.nghe, 7) + `<circle cx="0" cy="-328" r="13" fill="${C.son}" stroke="${C.vang}" stroke-width="4"/>` + line('M-18-318q-16-6-14-18M18-318q16-6 14-18', C.vang, 5);

const arch = (x, y, w, h, f = C.cham) => `<path d="M${x - w / 2} ${y}V${y - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2}V${y}Z" fill="${f}" stroke="${C.vang}" stroke-width="3"/>`;
const tree = () => line('M0 0V-40', C.nau, 8) + patch(blob(0, -62, 40), 'la2', small);
// Tháp Rùa
export const thapRua = () =>
  patch('M-230 34C-190-6-90-14 0-14C90-14 190-6 230 34C120 60-120 60-230 34Z', 'la2', small) + at(-168, 10, .8, tree()) + at(176, 14, 1, tree()) +
  patch(rect(-124, -106, 248, 100), 'canvas', small) + [-78, 0, 78].map(x => arch(x, -14, 40, 66)).join('') + roof(142, 12, -110, 'nau', .86) +
  patch(rect(-90, -194, 180, 76), 'moc', small) + [-50, 0, 50].map(x => arch(x, -124, 28, 48)).join('') + roof(106, 12, -198, 'nau', .84) +
  patch(rect(-52, -264, 104, 58), 'canvas', small) + `<circle cx="0" cy="-236" r="15" fill="${C.cham}" stroke="${C.vang}" stroke-width="3"/>` + roof(74, 34, -266, 'ngoiNau', .3) + line('M0-300V-326', C.nghe, 6);

// Tháp Phước Duyên, chùa Thiên Mụ: bảy tầng
export const thienMu = () => {
  let s = patch(rect(-118, -22, 236, 26), 'moc', { st: null }), y = -22;
  for (let i = 0; i < 7; i++) {
    const w = 88 - i * 8.5, h = 58 - i * 3.2;
    s += patch(rect(-w, y - h, w * 2, h), i % 2 ? 'dao' : 'hoaVang', { ...small, inset: 5 }) + line(`M${-w * .5} ${y}V${y - h}M${w * .5} ${y}V${y - h}`, C.son2, 3) + arch(0, y - 4, 22 - i, h - 16, C.son2) + roof(w + 16, 10, y - h, i % 2 ? 'ngoc' : 'son', .88);
    y -= h + 10;
  }
  return s + patch(`M-34 ${y + 2}C-20 ${y - 18} -10 ${y - 30} 0 ${y - 50}C10 ${y - 30} 20 ${y - 18} 34 ${y + 2}Z`, 'nghe', tiny) + `<circle cx="0" cy="${y - 58}" r="9" fill="${C.son}" stroke="${C.vang}" stroke-width="3"/>`;
};

// Nhân vật mặc áo dài / áo ngũ thân, hai tay nâng dải vải về bên phải. Gốc ở giữa hai bàn chân.
// hat: 'non' = nón quai thao, 'van' = khăn vấn, 'dong' = khăn đóng (nam)
export const person = ({ dress = 'son', pants = 'trang', hat = 'non', sash, collar = C.vang, arms = true, turban = 'bien' } = {}) => {
  const man = hat === 'dong';
  let s = '';
  if (hat === 'non') s += patch(disc(0, -408, 104, 78), 'vang', { ...small, st: C.son, gold: 5 }) + `<ellipse cx="0" cy="-408" rx="62" ry="44" fill="none" stroke="${C.nghe2}" stroke-width="3"/><ellipse cx="0" cy="-408" rx="84" ry="62" fill="none" stroke="${C.nghe2}" stroke-width="2" stroke-dasharray="4 8"/>` + line('M-92-380C-96-340-90-320-92-296M92-380C96-340 90-320 92-296', C.son, 5) + line('M-92-296v34M-98-296v28M-86-296v28M92-296v34M98-296v28M86-296v28', C.dao, 4);
  s += patch('M-44-200L-58-12H-6L2-150L14-12H64L44-200Z', pants, small) + `<path d="M-64-12q26-18 60 0v10h-60zM10-12q30-18 60 0v10h-60z" fill="${C.son2}"/>`;
  s += patch('M-44-336C-56-290-38-250-52-200L-86-52C-44-30 34-30 78-54L48-200C36-250 56-290 44-336C20-350-20-350-44-336Z', dress, { ...small, gold: 3 });
  s += line('M6-340C24-310 34-290 38-262M-2-200L-8-40', collar, 4);
  if (sash) s += patch('M-50-232C-20-220 20-220 46-232L50-204C20-192-24-192-54-204Z', sash, tiny) + patch('M-20-206L-46-84L-18-92L0-200Z', sash, tiny);
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="${C.da}" stroke="#d99b78" stroke-width="2"/>`;
  if (arms) s += patch('M26-334C70-318 112-300 156-292L150-258C104-258 58-274 26-290Z', dress, small) + hand(166, -273) +
    patch('M-38-332C-74-300-70-268-22-254C28-244 80-246 126-252L128-222C60-202-24-204-62-234C-94-264-84-314-38-332Z', dress, small) + hand(138, -237);
  s += `<path d="M-15-366H17V-334C8-326-6-326-15-334Z" fill="#f2bd9b"/>` + patch('M-20-350H22V-332C8-324-6-324-20-332Z', dress, { st: null, shadow: 0, gold: 2 });
  s += man ? `<circle cx="-38" cy="-392" r="9" fill="${C.da}"/><circle cx="41" cy="-392" r="9" fill="${C.da}"/>` : `<path d="M-46-396C-52-460 54-462 48-396C50-372 40-356 34-352L-32-352C-42-360-48-376-46-396Z" fill="${C.den}"/><circle cx="-40" cy="-362" r="19" fill="${C.den}"/>`;
  s += `<path d="M-36-402C-38-436 40-438 39-402C40-372 22-350 2-350C-18-350-35-372-36-402Z" fill="${C.da}"/><path d="M-37-398C-34-428-12-432 3-433C18-432 38-426 40-398C32-416 18-422 3-424C-12-422-28-416-37-398Z" fill="${C.den}"/>`;
  s += blush(-19, -382, 11) + blush(25, -382, 11) + line('M-22-396q7 5 14 0M14-396q7 5 14 0', C.den, 3.2) + line('M-24-409q8-5 15-1M14-410q8-4 15 1', C.den, 2) + line('M3-392q4 8-1 10', '#d98e6d', 2) + `<path d="M-5-371q4-4 8-1q4-3 8 1q-8 9-16 0z" fill="${C.son}"/>`;
  return s + (man ? patch('M-45-408C-54-462-34-474 2-474C38-474 58-462 48-408C34-424 18-430 2-420C-14-430-30-424-45-408Z', turban, { st: null, shadow: 3, gold: 2 }) + line('M-46-424C-26-444-8-440 2-430C12-440 30-444 49-424M-46-440C-26-458-8-454 2-444C12-454 30-458 49-440M-38-456C-20-470-6-466 2-458C10-466 24-470 42-456', C.vang, 3)
    : patch('M-50-412C-56-462 58-464 52-412C46-424 24-434 1-434C-22-434-44-424-50-412Z', hat === 'non' ? 'cham' : 'son', { st: C.vang, inset: 12, sw: 2.5, dash: '14 5', shadow: 3 }));
};

// Biểu tượng của từng truyện, dùng trên sản phẩm (khung khoảng ±150)
export const emblem = {
  'tam-cam': () => leaf(-30, 70, 14, .9) + leaf(-30, 80, 160, .8, 'la') + at(74, 78, .72, thi()) + at(-8, -12, .95, bird()),
  'cay-tre-tram-dot': () => at(-44, 130, .82, bamboo(4)) + at(22, 150, .95, bamboo(4)) + at(84, 124, .7, bamboo(4)) + leaf(30, -60, -40, .8) + leaf(26, -50, 10, .9, 'la') + leaf(-44, -60, 200, .8) + leaf(-40, -40, 160, .8, 'la'),
  'thanh-giong': () => at(-6, 14, .95, horse()),
  'tich-chu': () => at(0, 66, .95, bowl()) + at(0, -40, .78, bird('dao', 'tcNgocS', 'tim', C.son2)),
  'son-tinh-thuy-tinh': () => at(0, 10, .84, peaks()) + at(0, 40, .84, wave()),
  'chu-cuoi': () => patch(disc(0, 0, 138), 'vang', { ...small, gold: 4 }) + at(0, 22, .78, banyan()) + at(64, 92, .56, boy('son'))
};
