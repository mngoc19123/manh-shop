// Thư viện "vải": mọi hình minh họa của Mảnh được ghép từ các mảnh vải vẽ bằng SVG.
export const C = {
  cham: '#14264b', cham2: '#26437c', son: '#d2382a', son2: '#a82320', dao: '#f27c8d', dao2: '#f9b3b4',
  nghe: '#f5b62f', nghe2: '#d98a1c', la: '#6bb04a', la2: '#3c8a4c', ngoc: '#1f7360', ngoc2: '#12503f',
  troi: '#8fd3d2', troi2: '#bfe7df', bien: '#2f86ad', bien2: '#1c5a86', tim: '#7d5aa6', moc: '#f3ead2',
  trang: '#fffdf4', nau: '#7a4527', nau2: '#54301f', da: '#fbd3b4', vang: '#f7d774', den: '#241d26'
};

let seed = 7;
export const reseed = n => { seed = n; };
export const rnd = (a = 1, b) => {
  seed = (seed * 16807) % 2147483647;
  const r = seed / 2147483647;
  return b === undefined ? r * a : a + r * (b - a);
};

const P = (id, w, h, body, tf = '') =>
  `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${tf ? ` patternTransform="${tf}"` : ''}>${body}</pattern>`;

const flower = (x, y, r, fill, core) =>
  [0, 72, 144, 216, 288].map(a => `<circle cx="${x + r * Math.sin(a * Math.PI / 180)}" cy="${y - r * Math.cos(a * Math.PI / 180)}" r="${r * 0.72}" fill="${fill}"/>`).join('') +
  `<circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${core}"/>`;

const swirl = (x, y, s, col, w = 2.4) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="${w / s}" stroke-linecap="round"><path d="M-22 8C-30 8-30-4-20-4C-20-16-4-18 0-9C6-18 22-14 19-3C29-3 29 8 20 8Z"/><path d="M-12 2C-12-6-2-6-2 0C-2 4-8 4-8 0"/><path d="M6 2C6-5 14-5 14 0"/></g>`;

const tho = (x, y, r, col, w) =>
  `<g transform="translate(${x} ${y}) scale(${r / 20})" fill="none" stroke="${col}" stroke-width="${w}"><circle r="19"/><path d="M0-14V14M-12-8H12M-14 0H14M-12 8H12M-7-13V-8M7-13V-8M-7 13V8M7 13V8"/></g>`;

// Lụa vân nổi: hoa văn cùng tông, có bóng lệch để tạo cảm giác dệt chìm
export const silk = (id, base, hi, lo, motif = 'may') => {
  const m = (c, dx = 0) => motif === 'may' ? swirl(34 + dx, 30 + dx, 1, c) + swirl(86 + dx, 78 + dx, 1, c)
    : motif === 'tho' ? tho(30 + dx, 28 + dx, 20, c, 2.6) + tho(90 + dx, 82 + dx, 20, c, 2.6) + `<circle cx="${90 + dx}" cy="${28 + dx}" r="4" fill="${c}"/><circle cx="${30 + dx}" cy="${82 + dx}" r="4" fill="${c}"/>`
    : flower(30 + dx, 28 + dx, 10, c, base) + flower(90 + dx, 82 + dx, 10, c, base) + `<circle cx="${88 + dx}" cy="${28 + dx}" r="3" fill="${c}"/><circle cx="${32 + dx}" cy="${84 + dx}" r="3" fill="${c}"/>`;
  return P(id, 120, 110, `<rect width="120" height="110" fill="${base}"/><g opacity=".75">${m(lo, 2.2)}</g><g>${m(hi)}</g>`);
};

// Thổ cẩm: các dải dệt xen kẽ răng cưa, quả trám, hoa văn chữ thập
export const brocade = (id, a, b, c, d, tf = '') => {
  let s = `<rect width="96" height="168" fill="${a}"/>`;
  const zig = (y, h, col) => `<path d="M0 ${y + h}${[0, 1, 2, 3, 4, 5].map(i => `L${i * 16 + 8} ${y}L${i * 16 + 16} ${y + h}`).join('')}" fill="none" stroke="${col}" stroke-width="3.4"/>`;
  s += `<rect y="0" width="96" height="7" fill="${b}"/><rect y="11" width="96" height="3" fill="${c}"/>` + zig(19, 10, c) +
    `<rect y="35" width="96" height="3" fill="${d}"/><rect y="42" width="96" height="46" fill="${b}"/>`;
  for (const x of [0, 48, 96]) s += `<path d="M${x} 45L${x + 20} 65L${x} 85L${x - 20} 65Z" fill="${a}"/><path d="M${x} 52L${x + 13} 65L${x} 78L${x - 13} 65Z" fill="${c}"/><path d="M${x} 59L${x + 6} 65L${x} 71L${x - 6} 65Z" fill="${d}"/>`;
  for (const x of [24, 72]) s += `<path d="M${x} 45v10M${x - 5} 50h10M${x} 75v10M${x - 5} 80h10" stroke="${c}" stroke-width="3"/>`;
  s += `<rect y="92" width="96" height="3" fill="${d}"/>` + zig(100, 9, d) + `<rect y="115" width="96" height="4" fill="${c}"/>`;
  for (let i = 0; i < 8; i++) s += `<path d="M${i * 12 + 1} 142l5-12 5 12zM${i * 12 + 1} 144l5 12 5-12z" fill="${i % 2 ? c : d}"/>`;
  return P(id, 96, 168, s + `<rect y="161" width="96" height="3" fill="${c}"/>`, tf);
};

const check = (id, a, b, n = 28) => P(id, n, n, `<rect width="${n}" height="${n}" fill="${a}"/><rect width="${n / 2}" height="${n}" fill="${b}" opacity=".55"/><rect width="${n}" height="${n / 2}" fill="${b}" opacity=".55"/>`);
const dots = (id, a, b) => P(id, 34, 34, `<rect width="34" height="34" fill="${a}"/><circle cx="8" cy="8" r="4.5" fill="${b}"/><circle cx="25" cy="25" r="4.5" fill="${b}"/>`);
const ditsy = (id, a, b, c, l) => P(id, 78, 78, `<rect width="78" height="78" fill="${a}"/>${flower(18, 20, 6, b, c)}${flower(56, 56, 6, b, c)}<path d="M30 28q8-2 10-10q-9 1-10 10M66 66q8-2 10-10q-9 1-10 10M48 18q-6-4-5-11M10 58q-2 8 5 12" fill="${l}" stroke="${l}" stroke-width="1.6"/><circle cx="56" cy="16" r="2.6" fill="${c}"/><circle cx="20" cy="58" r="2.6" fill="${c}"/>`);
const stripe = (id, a, b, c, tf) => P(id, 40, 40, `<rect width="40" height="40" fill="${a}"/><rect width="9" height="40" fill="${b}"/><rect x="18" width="3" height="40" fill="${c}"/>`, tf);
const scale = (id, a, b, c, r = 26) => {
  const one = (x, y) => [1, .7, .4].map((k, i) => `<circle cx="${x}" cy="${y}" r="${r * k}" fill="${i % 2 ? b : a}" stroke="${c}" stroke-width="2"/>`).join('');
  return P(id, r * 2, r, `<rect width="${r * 2}" height="${r}" fill="${a}"/>` + one(0, r * .5) + one(r * 2, r * .5) + one(r, r) + one(0, r * 1.5) + one(r * 2, r * 1.5));
};

export const FABRICS = [
  silk('troi', C.troi, '#b9e8e4', '#5fb3b5'), silk('troi2', C.troi2, '#e3f7ee', '#8fcfc6', 'hoa'),
  silk('son', C.son, '#f06a4d', '#8f1a1c', 'tho'), silk('dao', C.dao, '#fbb0b4', '#cf4f69', 'hoa'),
  silk('nghe', C.nghe, '#ffdb80', '#cc8315', 'tho'), silk('cham', C.cham, '#34548f', '#070f25', 'may'),
  silk('ngoc', C.ngoc, '#3f9d84', '#0c4436', 'hoa'), silk('la', C.la, '#9ad06f', '#3f8236', 'may'),
  silk('la2', C.la2, '#63b06c', '#235f33', 'hoa'), silk('bien', C.bien, '#69b4d2', '#15547a', 'may'),
  silk('bien2', C.bien2, '#3f86b5', '#0e3656', 'tho'), silk('tim', C.tim, '#ab8acb', '#54377a', 'hoa'),
  silk('moc', C.moc, '#fffaea', '#d8c89f', 'may'), silk('vang', C.vang, '#fff0b4', '#dfae3c', 'may'),
  silk('nau', C.nau, '#a3653c', '#4d2815', 'may'), silk('trang', C.trang, '#ffffff', '#dcd9c8', 'hoa'),
  brocade('tcSon', C.son2, C.cham, C.moc, C.nghe), brocade('tcCham', C.cham, C.son, C.moc, C.troi),
  brocade('tcNgoc', C.ngoc2, C.nghe2, C.moc, C.dao), brocade('tcTim', '#4a2f6e', C.dao, C.vang, C.troi),
  brocade('tcSonN', C.son2, C.cham, C.moc, C.nghe, 'rotate(90) scale(.62)'), brocade('tcChamN', C.cham, C.son, C.moc, C.troi, 'rotate(90) scale(.62)'),
  brocade('tcSonS', C.son2, C.cham, C.moc, C.nghe, 'scale(.5)'), brocade('tcChamS', C.cham, C.son, C.moc, C.troi, 'scale(.5)'), brocade('tcNgocS', C.ngoc2, C.nghe2, C.moc, C.dao, 'scale(.5)'),
  check('ran', C.trang, C.den), check('caro', '#ffe3dc', C.son, 34), check('caroLa', '#eef6d7', C.la2, 30),
  dots('bi', C.dao2, C.son), dots('biCham', C.cham2, C.vang), dots('biNghe', C.nghe, C.trang),
  ditsy('hoaNhi', C.trang, C.dao, C.nghe, C.la2), ditsy('hoaCham', C.cham, C.dao, C.vang, C.troi), ditsy('hoaVang', '#fbe08c', C.son, C.trang, C.ngoc), ditsy('hoaTroi', C.troi2, C.son, C.vang, C.ngoc),
  stripe('soc', C.moc, C.son, C.cham, 'rotate(18)'), stripe('socLa', '#dff0c0', C.la2, C.nghe, 'rotate(-14)'), stripe('socBien', C.troi2, C.bien, C.son, 'rotate(90)'),
  scale('song', C.bien, C.troi2, C.cham), scale('ngoi', C.son, '#ef8a5c', C.son2, 13), scale('ngoiNau', '#a85632', '#c97a48', C.nau2, 13), scale('songCham', C.bien2, C.troi, C.cham, 30),
  P('canvas', 8, 8, `<rect width="8" height="8" fill="#efe3c6"/><path d="M0 2h4M4 6h4" stroke="#d9c89f" stroke-width="1.5"/><path d="M2 4v4M6 0v4" stroke="#fbf4e0" stroke-width="1.5"/>`)
].join('');

export const defs = (extra = '') => `<defs>${FABRICS}
<filter id="cut" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .16" numOctaves="2" seed="3" result="a"/><feColorMatrix in="a" values="0 0 0 0 .08  0 0 0 0 .05  0 0 0 0 .1  0 0 0 -1.5 .74" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".14 .95" numOctaves="2" seed="9" result="b"/><feColorMatrix in="b" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 .92  0 0 0 -1.5 .75" result="l"/><feComposite in="d" in2="SourceAlpha" operator="in" result="d2"/><feComposite in="l" in2="SourceAlpha" operator="in" result="l2"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="d2"/><feMergeNode in="l2"/></feMerge></filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="blush" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>${extra}</defs>`;

const isFab = f => !/^(#|none|url)/.test(f);
export const fill = f => isFab(f) ? `url(#${f})` : f;

// Một mảnh vải: bóng đổ + vải + viền vàng (tùy chọn) + đường chỉ khâu lùi vào trong mép
let n = 0;
export const patch = (d, f, o = {}) => {
  const { st = C.trang, sw = 3, inset = 9, shadow = 7, dash = '11 8', gold } = o;
  const id = 'p' + (++n);
  let s = shadow ? `<path d="${d}" transform="translate(${shadow * .5} ${shadow})" fill="#0b1730" opacity=".28"/>` : '';
  s += `<path d="${d}" fill="${fill(f)}" stroke="#14264b" stroke-opacity=".4" stroke-width="1.5" stroke-linejoin="round"/>`;
  if (gold) s += `<path d="${d}" fill="none" stroke="${C.vang}" stroke-width="${gold}" stroke-linejoin="round"/>`;
  if (st) s += `<clipPath id="${id}"><path d="${d}"/></clipPath><mask id="m${id}" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000"><rect x="-4000" y="-4000" width="8000" height="8000" fill="#fff"/><path d="${d}" fill="none" stroke="#000" stroke-width="${inset * 2 - sw}"/></mask><g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="${st}" stroke-width="${inset * 2 + sw}" stroke-dasharray="${dash}" mask="url(#m${id})"/></g>`;
  return `<g>${s}</g>`;
};

export const at = (x, y, s, body, r = 0, flip = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s * flip} ${s})">${body}</g>`;
export const line = (d, c, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const fl = flower;
