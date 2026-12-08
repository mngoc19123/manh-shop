import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { seed } from '../src/seed.js';
import { createApp } from '../src/app.js';

const db = await openDb(':memory:');
await seed(db, true);
const server = createApp(db).listen(0);
const base = `http://localhost:${server.address().port}`;
test.after(() => { server.close(); db.close(); });

const jar = {};
async function go(path, body, opt = {}) {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', redirect: 'manual', body: body && !(body instanceof FormData) ? new URLSearchParams(body) : body, ...opt, headers: { cookie: opt.anon ? '' : Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...opt.headers } });
  if (!opt.anon) for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; }
  return { status: r.status, to: r.headers.get('location'), type: r.headers.get('content-type'), text: await r.text() };
}
const prod = sql => db.get('SELECT * FROM products WHERE ' + sql);
const buyer = { name: 'Nguyễn Thử', phone: '090 123 4567', province: 'TP.HCM', address: '15 đường D5, Bình Thạnh' };

test('mọi trang mở được bằng hai ngôn ngữ', async () => {
  const xml = (await go('/sitemap.xml')).text, urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  assert.ok(urls.length > 70);
  for (const p of [...urls, '/gio-hang', '/don-hang', '/nguon-goc/MAU-TAMCAM', '/cua-hang?loai=twin&truyen=tich-chu', '/robots.txt', '/k/demo-vang-anh-2026']) assert.equal((await go(p)).status, 200, p);
  assert.equal((await go('/khong-co')).status, 404);
  assert.match((await go('/en/cua-hang')).text, /<html lang="en">/);
});

test('đặt hàng COD trừ kho, hủy đơn cộng lại kho', async () => {
  const p = await prod("preorder=0 AND twin=0"), before = p.stock;
  await go('/gio-hang/them', { id: p.id, qty: 2 });
  assert.equal((await go('/dat-hang', { ...buyer, phone: '123' })).status, 422);
  const r = await go('/dat-hang', buyer);
  assert.equal(r.status, 303); assert.match(r.to, /^\/don-hang\/M/);
  assert.equal((await go(r.to)).status, 200);
  assert.equal((await go(r.to.replace(/.$/, 'x').replace(/..$/, 'zz'))).status, 404);
  assert.equal((await prod(`id=${p.id}`)).stock, before - 2);
  const o = await db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1');
  assert.equal(o.total, p.price * 2 + 25000); assert.equal(o.phone, '0901234567');
  assert.equal((await go('/don-hang', { code: o.code, phone: '0999999999' })).status, 404);
  assert.equal((await go('/don-hang', { code: o.code, phone: '+84901234567' })).status, 303);

  assert.equal((await go('/quan-tri/don-hang')).status, 303, 'chưa đăng nhập thì bị chặn');
  assert.equal((await go('/quan-tri/dang-nhap', { password: 'sai' })).status, 401);
  assert.equal((await go('/quan-tri/dang-nhap', { password: 'manh-demo' })).status, 303);
  await go('/quan-tri/don-hang/' + o.id, { status: 'cancelled' });
  await go('/quan-tri/don-hang/' + o.id, { status: 'cancelled' });
  await go('/quan-tri/don-hang/' + o.id, { status: 'done' });
  assert.equal((await prod(`id=${p.id}`)).stock, before, 'chỉ cộng lại một lần');
  assert.equal((await db.get('SELECT status FROM orders WHERE id=?', [o.id])).status, 'cancelled');
});

test('không bán quá số lượng còn, kể cả khi hai khách đặt cùng lúc', async () => {
  const p = await prod("twin=1");
  await db.update('products', p.id, { stock: 1 });
  const buy = () => go('/dat-hang', buyer, { anon: true, headers: { cookie: `gio=${p.id}:1` } });
  const rs = await Promise.all([buy(), buy()]);
  assert.equal(rs.filter(r => /don-hang/.test(r.to)).length, 1);
  assert.equal((await prod(`id=${p.id}`)).stock, 0);
});

test('đặt trước đã đóng hoặc cửa hàng chưa mở thì không nhận đơn', async () => {
  const p = await prod("preorder=1"), cookie = { cookie: `gio=${p.id}:1` };
  await db.update('products', p.id, { preorder_end: '2020-01-01T00:00:00.000Z' });
  assert.equal((await go('/dat-hang', buyer, { anon: true, headers: cookie })).to, '/gio-hang');
  await db.update('products', p.id, { preorder_end: '2099-01-01T00:00:00.000Z' });
  await db.run("UPDATE settings SET value='0' WHERE name='shop_open'");
  assert.equal((await go('/dat-hang', buyer, { anon: true, headers: cookie })).status, 200);
  await db.run("UPDATE settings SET value='1' WHERE name='shop_open'");
});

test('báo giá B2B: tối thiểu 50 set, tính đúng giá', async () => {
  const q = { company: 'CLB Thử', contact: 'An', phone: '0901234567', email: 'an@example.com', pack: 'gon', kind: 'club' };
  const ngay = n => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
  for (const needed_by of ['0004-04-23', '2027-02-31', ngay(13), ngay(366)]) assert.equal((await go('/qua-doanh-nghiep', { ...q, qty: 60, needed_by })).status, 422, needed_by);
  assert.equal((await go('/qua-doanh-nghiep', { ...q, qty: 60, needed_by: ngay(14) })).status, 200);
  assert.equal((await go('/qua-doanh-nghiep', { ...q, qty: 49 })).status, 422);
  assert.equal((await go('/qua-doanh-nghiep', { ...q, qty: 60 })).status, 200);
  assert.equal((await db.get('SELECT estimate FROM quotes')).estimate, 60 * 180000);
});

test('workshop không nhận quá số chỗ', async () => {
  const w = await db.get('SELECT * FROM workshops'); await db.update('workshops', w.id, { capacity: 3 });
  const s = { workshop_id: w.id, name: 'Bình', phone: '0901234567', email: 'binh@example.com', seats: 2 };
  assert.equal((await go('/workshop', { ...s, email: '' })).status, 422);
  assert.equal((await go('/workshop', { ...s, seats: 4 })).status, 422);
  assert.equal((await go('/workshop', s)).status, 200);
  assert.equal((await go('/workshop', s)).status, 422);
  assert.equal((await db.get('SELECT booked FROM workshops')).booked, 2);
});

test('lời nhắn NFC: cần mã bí mật mới sửa được, ảnh không lộ qua /media', async () => {
  const k = '/k/demo-vang-anh-2026';
  assert.match((await go(k + '/sua')).to, /#mo$/);
  assert.equal((await go(k + '/mo', { pin: 'SAISAI22' })).status, 403);
  assert.equal((await go(k + '/mo', { pin: 'vang anh2' })).to, k + '/sua');
  const f = new FormData();
  f.set('message', 'Nhớ <b>nhau</b>'); f.set('from_name', 'An');
  f.set('photo', new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...Array(20).fill(0)])], { type: 'image/jpeg' }), 'a.jpg');
  assert.equal((await go(k + '/sua', f)).to, k);
  const page = await go(k, null, { anon: true });
  assert.match(page.text, /Nhớ &lt;b&gt;nhau/);
  const t = await db.get('SELECT * FROM tags');
  assert.equal(t.pin, null);
  assert.equal((await go('/media/' + t.photo_id)).status, 404);
  assert.equal((await go(k + '/anh')).type, 'image/jpeg');
  const bad = new FormData(); bad.set('photo', new Blob(['<svg onload=alert(1)>']), 'a.svg');
  assert.equal((await go(k + '/sua', bad)).status, 422);
});

test('quản trị: mở mọi trang, thêm và sửa sản phẩm, QR, tạo thẻ NFC', async () => {
  for (const p of ['', '/don-hang', '/don-hang/1', '/bao-gia', '/dang-ky', '/san-pham', '/san-pham/1', '/san-pham/moi', '/nguon-goc', '/nguon-goc/1', '/nguon-goc/moi', '/nfc', '/workshop', '/workshop/moi', '/workshop/1', '/cai-dat', '/don-hang.csv', '/nfc.csv']) assert.equal((await go('/quan-tri' + p)).status, 200, p);
  assert.match((await go('/quan-tri/nguon-goc/1/qr.svg')).text, /<svg/);
  const f = new FormData();
  for (const [k, v] of Object.entries({ name_vi: 'Đồ thử mới', tale: 'tich-chu', price: '99000', stock: '5', active: '1' })) f.set(k, v);
  const r = await go('/quan-tri/san-pham/moi', f);
  assert.match(r.to, /san-pham\/\d+\?ok=1/);
  assert.equal((await go('/san-pham/do-thu-moi')).status, 200);
  const dup = new FormData(); for (const [k, v] of f) dup.set(k, v);
  assert.equal((await go('/quan-tri/san-pham/moi', dup)).status, 422);
  await go('/quan-tri/nfc', { count: 3 });
  assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM tags')).n), 4);
  await go('/quan-tri/cai-dat', { shop_open: '1', ship_fee: '30000', facebook: 'javascript:alert(1)' });
  assert.equal((await db.get("SELECT value FROM settings WHERE name='facebook'")).value, 'https://alert(1)');
});

test('chặn form gửi từ trang khác', async () => {
  assert.equal((await go('/gio-hang/them', { id: 1 }, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
});

test('quản trị lưu buổi workshop có ngày hoặc chưa chốt ngày', async () => {
  await go('/quan-tri/dang-nhap', { password: 'manh-demo' });
  const w = await db.get('SELECT * FROM workshops WHERE active=1'), url = `/quan-tri/workshop/${w.id}`;
  const save = starts_at => { const f = new FormData(); for (const [k, v] of Object.entries({ ...w, starts_at, active: '1' })) f.append(k, v ?? ''); return go(url, f); };
  assert.match((await go(url)).text, /name="starts_at" type="datetime-local" value=""/);
  assert.equal((await save('2027-03-14T09:00')).status, 303);
  assert.doesNotMatch((await go('/workshop')).text, /Lịch gửi qua email/);
  assert.equal((await save('')).status, 303);
  assert.match((await go('/workshop')).text, /Lịch gửi qua email/);
  assert.match((await go('/quan-tri/cai-dat')).text, /name="workshop_map"/);
});
