// npm run pages → xuất bản giới thiệu (HTML tĩnh) cho GitHub Pages: index.html ở gốc, các trang khác trong web/
// Bản này chỉ để xem: không giỏ hàng, không nhận đơn, không trang quản trị. Đừng sửa tay file trong web/, hãy sửa views/ rồi xuất lại.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
const { openDb } = await import('./src/db.js'), { seed } = await import('./src/seed.js'), { createApp } = await import('./src/app.js');
const db = await openDb(copy);
await seed(db, true);
const server = await new Promise(r => { const s = createApp(db).listen(0, () => r(s)); });
const local = `http://localhost:${server.address().port}`;

const SKIP = /^(\/en)?\/(gio-hang|don-hang|dat-hang|quan-tri|k)(\/|\?|$)/, ASSET = /^\/(art|css|js|fonts)\/|^\/(logo|favicon)\.svg/;
const media = new Map();
// Đường dẫn trên web Node → file tĩnh
const fileOf = url => {
  if (ASSET.test(url)) return 'public' + url;
  const { pathname: p, searchParams: q } = new URL(url, local);
  if (p.startsWith('/media/')) return 'web' + p + media.get(p);
  const extra = [...q].filter(([, v]) => v).map(([k, v]) => `/${k}-${v}`).join('');
  return p === '/' && !extra ? 'index.html' : `web${decodeURIComponent(p).replace(/\/$/, '')}${extra}/index.html`;
};

// Form cần máy chủ: thay bằng lời báo
const note = en => `<p class="note"><b>${en ? 'This is a preview site.' : 'Đây là bản giới thiệu.'}</b> ${en ? 'Ordering and sign-ups are not open here yet.' : 'Mảnh chưa nhận đặt hàng và đăng ký tại đây.'}</p>`;
const clean = (h, en) => h
  .replace(/<a class="cart-link"[\s\S]*?<\/a>/, '')
  .replace(/<a href="(\/en)?\/don-hang">[\s\S]*?<\/a>/g, '')
  .replace(/<form[^>]*data-estimate[\s\S]*?<\/form>/, f => f.replace(/ method="post"| data-once/g, '').replace(/ action="[^"]*"/, '')
    .replace(/<div class="field[^"]*">(?:(?!<\/div>)[\s\S])*?name="(kind|needed_by|company|contact|email|phone|message)"[\s\S]*?<\/div>/g, '').replace(/<button class="btn">[\s\S]*?<\/button>/, note(en)))
  .replace(/<form class="add"[\s\S]*?<\/form>\s*<p class="hint">[\s\S]*?<\/p>/, note(en))
  .replace(/<form (?![^>]*data-estimate)[\s\S]*?<\/form>/g, note(en));

rmSync('web', { recursive: true, force: true });
const save = (f, data) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };
const queue = ['/', '/en'], seen = new Set(queue);
let pages = 0;
for (let url; (url = queue.shift());) {
  const r = await fetch(local + url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const file = fileOf(url), up = '../'.repeat(file.split('/').length - 1) || './';
  let html = clean(await r.text(), /^\/en(\/|\?|$)/.test(url));
  for (const [, m] of html.matchAll(/"(\/media\/\d+)"/g)) if (!media.has(m)) {
    const x = await fetch(local + m);
    media.set(m, '.' + (x.headers.get('content-type') || 'image/jpeg').split(/[/;]/)[1]);
    save(fileOf(m), Buffer.from(await x.arrayBuffer()));
  }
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
