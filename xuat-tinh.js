// npm run pages → xuất bản HTML tĩnh cho GitHub Pages: index.html ở gốc, các trang khác trong web/
// Giỏ hàng, đặt mua, giữ chỗ, báo giá chạy bằng public/js/tinh.js và gửi về Google Sheet (xem nhan-don/HUONG-DAN.md).
// Đừng sửa tay file trong web/, hãy sửa views/ rồi xuất lại.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const BASE = (process.env.PAGES_URL || 'https://mngoc19123.github.io/manh-shop').replace(/\/$/, '');
process.env.SITE_URL = BASE;
process.env.NODE_ENV = 'development';
for (const k of ['DB_HOST', 'DB_NAME']) delete process.env[k];

// Đọc từ bản sao của dữ liệu trên máy (nếu có), không đụng vào dữ liệu gốc
const tmp = mkdtempSync(join(tmpdir(), 'manh-')), copy = join(tmp, 'm.db');
if (existsSync('data/manh.db')) { const d = new DatabaseSync('data/manh.db'); d.prepare('VACUUM INTO ?').run(copy); d.close(); }
const { openDb } = await import('./src/db.js'), { seed } = await import('./src/seed.js'), { createApp } = await import('./src/app.js'), U = await import('./src/util.js');
const db = await openDb(copy);
await seed(db, true);
const server = await new Promise(r => { const s = createApp(db).listen(0, () => r(s)); });
const local = `http://localhost:${server.address().port}`;

const SKIP = /^(\/en)?\/(quan-tri|k)(\/|\?|$)/, ASSET = /^\/(art|css|js|fonts)\/|^\/(logo|favicon)\.svg/;
const media = new Map();
// Đường dẫn trên web Node → file tĩnh
const fileOf = url => {
  if (ASSET.test(url)) return 'public' + url;
  const { pathname: p, searchParams: q } = new URL(url, local);
  if (p.startsWith('/media/')) return 'web' + p + media.get(p);
  const extra = [...q].filter(([, v]) => v).map(([k, v]) => `/${k}-${v}`).join('');
  return p === '/' && !extra ? 'index.html' : `web${decodeURIComponent(p).replace(/\/$/, '')}${extra}/index.html`;
};

// Form gửi về máy chủ Node: đổi sang cho tinh.js xử lý
const FORMS = { '/gio-hang/them': 'them', '/dat-hang': 'dat-hang', '/workshop': 'workshop', '/qua-doanh-nghiep': 'bao-gia', '/don-hang': 'tra-cuu', '/nguon-goc': 'nguon-goc' };
const clean = (h, p) => {
  h = h.replace(/<form[^>]*>/g, f => {
    const act = f.match(/ action="(?:\/en)?([^"#]*)/)?.[1];
    if (!FORMS[act]) throw new Error(`Form chưa có cách xử lý ở bản tĩnh: ${f} (${p})`);
    return f.replace(/ (method|action)="[^"]*"| data-(once|add)(?=[ >])/g, '').replace('<form', `<form data-gui="${FORMS[act]}"`);
  });
  if (p === '/gio-hang') h = h.replace('<section class="wrap pad-s">', '<section class="wrap pad-s" data-gio>');
  if (p === '/dat-hang') h = h.replace(/<aside class="sum">[\s\S]*?<\/aside>/, '<aside class="sum" data-tom-tat></aside>').replace(/(data-cart-count>)\d+/, '$10');
  return h;
};

// Danh mục cho giỏ hàng; máy nhận đơn (nhan-don/Code.gs) cũng đọc file này để tính lại tiền
const set = Object.fromEntries((await db.all('SELECT name, value FROM settings')).map(r => [r.name, r.value]));
const goods = await db.all('SELECT * FROM products WHERE active=1 ORDER BY id'), classes = await db.all('SELECT * FROM workshops WHERE active=1 AND starts_at>? ORDER BY starts_at', [U.now()]);
const origins = await db.all('SELECT code FROM origins WHERE active=1');
const picOf = p => { const id = (p.images || '').split(',')[0]; return id ? `/media/${id}` : `/art/${p.art || 'emblem-' + p.tale}.webp`; };

rmSync('web', { recursive: true, force: true });
const save = (f, data) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };
const getMedia = async m => {
  if (media.has(m)) return;
  const x = await fetch(local + m);
  media.set(m, '.' + (x.headers.get('content-type') || 'image/jpeg').split(/[/;]/)[1]);
  save(fileOf(m), Buffer.from(await x.arrayBuffer()));
};
for (const p of goods) if (picOf(p).startsWith('/media/')) await getMedia(picOf(p));
const data = `window.MANH=${JSON.stringify({
  open: set.shop_open === '1', ship: Number(set.ship_fee) || 0, free: Number(set.free_ship) || 0, max: 10, moq: U.MOQ, lead: U.LEAD, lien: { facebook: set.facebook || '', phone: set.phone || '', email: set.email || '' }, packs: U.PACKS, kinds: U.KINDS, status: U.ORDER_STATUS,
  products: Object.fromEntries(goods.map(p => [p.id, { slug: p.slug, vi: p.name_vi, en: p.name_en || '', price: p.price, stock: p.stock, preorder: p.preorder, start: p.preorder_start, end: p.preorder_end, img: fileOf(picOf(p)) }])),
  workshops: Object.fromEntries(classes.map(w => [w.id, { vi: w.title_vi, en: w.title_en || '', at: w.starts_at, price: w.price, cho: w.capacity - w.booked }]))
})};\n`;
save('web/du-lieu.js', data);
const v = createHash('md5').update(data).update(readFileSync('public/js/tinh.js')).digest('hex').slice(0, 8);
const one = goods.find(U.buyable); // trang đặt hàng chỉ mở khi giỏ có món

const queue = ['/', '/en', '/gio-hang', '/don-hang', ...(one ? ['/dat-hang', '/en/dat-hang'] : []), ...origins.map(o => '/nguon-goc/' + encodeURIComponent(o.code))], seen = new Set(queue);
let pages = 0;
for (let url; (url = queue.shift());) {
  const bare = url.replace(/^\/en(?=\/|\?|$)/, '').split('?')[0] || '/';
  const r = await fetch(local + url, bare === '/dat-hang' ? { headers: { cookie: `gio=${one.id}:1` }, redirect: 'error' } : {});
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const file = fileOf(url), up = '../'.repeat(file.split('/').length - 1) || './';
  let html = clean(await r.text(), bare).replace('<script src="/js/site.js', x => `<script src="${up}public/js/noi-nhan-don.js" defer></script>\n<script src="${up}web/du-lieu.js?v=${v}" defer></script>\n<script src="${up}public/js/tinh.js?v=${v}" data-goc="${up}" defer></script>\n` + x);
  for (const [, m] of html.matchAll(/"(\/media\/\d+)"/g)) await getMedia(m);
  html = html.replace(/ (href|src|content|data-[a-z]+)="([^"]*)"/g, (all, k, raw) => {
    const v = raw.replace(/&(amp|#38);/g, '&'), full = v.startsWith(BASE);
    const path = full ? v.slice(BASE.length) || '/' : v;
    if (!path.startsWith('/') || path.startsWith('//')) return all;
    const [p, hash] = path.split('#');
    if (SKIP.test(p)) return ` ${k}="${up}index.html"`;
    if (!ASSET.test(p) && !p.startsWith('/media/') && !seen.has(p)) { seen.add(p); queue.push(p); }
    return ` ${k}="${full ? BASE + '/' + fileOf(p).replace(/(^|\/)index\.html$/, '$1') : up + fileOf(p)}${hash ? '#' + hash : ''}"`;
  });
  save(file, html); pages++;
}
writeFileSync('.nojekyll', '');
server.close(); server.closeAllConnections(); await db.close();
rmSync(tmp, { recursive: true, force: true });
console.log(`Đã xuất ${pages} trang. Mở index.html để xem.`);
