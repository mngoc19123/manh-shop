import test from 'node:test';
import assert from 'node:assert/strict';
import { giaLap } from '../nhan-don/gia-lap.js';
import { PACKS, KINDS } from '../src/util.js';

const P = (x = {}) => ({ slug: 'a', vi: 'Móc khóa', en: 'Keychain', price: 69000, stock: 3, preorder: 0, start: null, end: null, img: '', ...x });
const M = { open: true, ship: 25000, free: 0, max: 10, moq: 50, packs: PACKS, kinds: KINDS, products: { 1: P(), 2: P({ preorder: 1, end: '2020-01-01T00:00:00.000Z' }) }, workshops: { 7: { vi: 'Buổi may', en: '', at: '2999-01-01T02:00:00.000Z', price: 150000, cho: 6 } } };
const moi = () => giaLap(() => `window.MANH=${JSON.stringify(M)};\n`);
const don = x => ({ loai: 'don-hang', code: 'M261207ABCD', name: 'Nguyễn Thử', phone: '0901234567', email: '', province: 'TP.HCM', address: '15 đường D5', note: '', items: { 1: 2 }, total: 163000, ...x });

test('ghi đơn, tính lại tiền, báo email, gửi lại không tạo đơn trùng', () => {
  const g = moi(); g.caiDat();
  assert.equal(g.post(don({ total: 1000 })).loi, 'gia');
  assert.deepEqual(g.post(don({ note: '=IMPORTXML("x")' })), { ok: true });
  assert.deepEqual(g.post(don()), { ok: true });
  const rows = g.sheets['Đơn hàng'].rows;
  assert.equal(rows.length, 2); assert.equal(g.mails.length, 1);
  assert.equal(rows[1][4], '0901234567'); assert.equal(rows[1][11], 163000);
});

test('không bán quá số tồn; hủy đơn thì bán lại được', () => {
  const g = moi(); g.post(don());
  assert.deepEqual(g.post(don({ code: 'M261207ABCE' })), { ok: false, loi: 'het', id: '1', con: 1 });
  g.sheets['Đơn hàng'].rows[1][2] = 'Đã hủy';
  assert.equal(g.post(don({ code: 'M261207ABCE' })).ok, true);
  assert.equal(g.post(don({ code: 'M261207ABCF', items: { 2: 1 }, total: 94000 })).loi, 'het');
});

test('từ chối dữ liệu sai', () => {
  const g = moi();
  for (const x of [{ phone: '123' }, { items: {} }, { items: { 1: -1 } }, { items: { 1: 1.5 } }, { items: { 99: 1 } }, { name: '' }, { code: 'x' }, { loai: 'constructor' }]) assert.equal(g.post(don(x)).ok, false, JSON.stringify(x));
  assert.equal(g.sheets['Đơn hàng']?.rows.length ?? 1, 1);
});

test('tra cứu cần đúng mã và số điện thoại, không lộ địa chỉ', () => {
  const g = moi(); g.post(don());
  assert.equal(g.post({ loai: 'tra-cuu', code: 'M261207ABCD', phone: '0909999999' }).ok, false);
  assert.equal(g.post({ loai: 'tra-cuu', code: 'M261207ABCD', phone: '' }).ok, false);
  g.sheets['Đơn hàng'].rows[1][2] = 'Đang giao';
  const r = g.post({ loai: 'tra-cuu', code: 'M261207ABCD', phone: '0901234567' });
  assert.equal(r.don.status, 'shipping'); assert.equal(r.don.items[0].qty, 2); assert.equal(r.don.address, undefined);
});

test('workshop không nhận quá số chỗ, báo giá tính đúng', () => {
  const g = moi(), w = (code, seats) => g.post({ loai: 'workshop', code, workshop_id: '7', name: 'An Thử', phone: '0901234567', email: 'an@example.com', seats });
  assert.equal(w('W261207ABCD', '4').ok, true);
  assert.deepEqual(w('W261207ABCE', '3'), { ok: false, loi: 'cho', con: 2 });
  assert.deepEqual(g.get().cho, { 7: 4 });
  const q = { loai: 'bao-gia', code: 'B261207ABCD', pack: 'chuan', qty: '100', kind: 'tet', company: 'CLB', contact: 'An', phone: '0901234567', email: 'an@example.com', needed_by: '', message: '' };
  assert.equal(g.post({ ...q, qty: '10' }).ok, false);
  assert.equal(g.post({ ...q, needed_by: '0004-04-23' }).ok, false);
  assert.equal(g.post(q).ok, true); assert.equal(g.sheets['Báo giá'].rows[1][10], 22000000);
});
