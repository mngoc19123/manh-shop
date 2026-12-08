import { randomInt, randomBytes, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import multer from 'multer';

export const now = () => new Date().toISOString();
export const vnd = n => Number(n).toLocaleString('vi-VN') + 'đ';
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm: I L O 0 1
export const randCode = n => Array.from({ length: n }, () => ALPHA[randomInt(ALPHA.length)]).join('');
export const orderCode = p => p + new Date(Date.now() + 7 * 3600e3).toISOString().slice(2, 10).replaceAll('-', '') + randCode(4);

const secret = () => process.env.SESSION_SECRET || 'chi-dung-tren-may-ca-nhan';
export const sign = text => createHmac('sha256', secret()).update(text).digest('base64url').slice(0, 32);
export const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const hashPin = pin => { const salt = randomBytes(12).toString('hex'); return salt + ':' + scryptSync(pin, salt, 32).toString('hex'); };
export const checkPin = (pin, stored) => { const [salt, h] = stored.split(':'); return safeEq(scryptSync(String(pin), salt, 32).toString('hex'), h); };

export const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(c => c[0]).map(([k, ...v]) => { try { return [k, decodeURIComponent(v.join('='))]; } catch { return [k, '']; } }));
export const str = (v, max = 300) => (typeof v === 'string' ? v : '').trim().slice(0, max);
export const int = (v, min, max, d = min) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
export const phone = v => { const p = str(v, 30).replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0'); return /^0\d{9}$/.test(p) ? p : ''; };
export const email = v => { const e = str(v, 160); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; };
export const slugify = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);

// Giờ nhập trong trang quản trị luôn là giờ Việt Nam
export const fromVN = v => { const d = new Date(`${v}:00+07:00`); return /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) && !Number.isNaN(+d) ? d.toISOString() : null; };
export const toVN = iso => iso && !noDate(iso) ? new Date(+new Date(iso) + 7 * 3600e3).toISOString().slice(0, 16) : '';
export const fmtDate = (iso, lang = 'vi', time = true) => !iso ? '' : noDate(iso) ? (lang === 'en' ? 'Date sent by email' : 'Lịch gửi qua email') : new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', ...(time && { hour: '2-digit', minute: '2-digit' }) }).format(new Date(iso));

export function productState(p) {
  if (!p.active) return 'hidden';
  if (p.preorder) {
    const t = now();
    if (p.preorder_start && t < p.preorder_start) return 'soon';
    if (p.preorder_end && t > p.preorder_end) return 'closed';
  }
  if (p.stock <= 0) return 'soldout';
  return p.preorder ? 'preorder' : 'ok';
}
export const buyable = p => ['ok', 'preorder'].includes(productState(p));

// Ảnh và ghi âm lưu trong cơ sở dữ liệu để không mất khi deploy lại.
export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 6, fields: 60 } });
const imageType = b => b.length < 12 ? null : b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.subarray(0, 4).toString('latin1') === '\x89PNG' ? 'image/png' : b.subarray(8, 12).toString('latin1') === 'WEBP' ? 'image/webp' : null;
const audioType = b => {
  if (b.length < 12) return null;
  const h = b.subarray(0, 4).toString('latin1');
  return h === 'OggS' ? 'audio/ogg' : h === 'RIFF' ? 'audio/wav' : b.readUInt32BE(0) === 0x1a45dfa3 ? 'audio/webm' : b.subarray(4, 8).toString('latin1') === 'ftyp' ? 'audio/mp4' : h.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ? 'audio/mpeg' : null;
};
export async function saveMedia(db, file, kind, isPrivate = 0) {
  const mime = kind === 'audio' ? audioType(file.buffer) : imageType(file.buffer);
  return mime ? db.insert('media', { mime, data: file.buffer, is_private: isPrivate, created_at: now() }) : null;
}
export async function sendMedia(res, m, cache) {
  if (!m) return res.sendStatus(404);
  res.set({ 'Content-Type': m.mime, 'Cache-Control': cache }).send(Buffer.from(m.data));
}

// Giá trị bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replaceAll('"', '""')}"`; };
export const sendCsv = (res, name, head, rows) => res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}.csv"` }).send('\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n'));

export const ORDER_STATUS = { new: ['Chờ gọi xác nhận', 'Awaiting our call'], confirmed: ['Đã xác nhận', 'Confirmed'], making: ['Đang may', 'Being sewn'], shipping: ['Đang giao', 'On its way'], done: ['Đã giao', 'Delivered'], cancelled: ['Đã hủy', 'Cancelled'] };
export const QUOTE_STATUS = { new: ['Mới'], contacted: ['Đã liên hệ'], quoted: ['Đã báo giá'], deposit: ['Đã nhận cọc'], done: ['Hoàn tất'], declined: ['Từ chối'] };
export const SIGNUP_STATUS = { new: ['Mới'], confirmed: ['Đã xác nhận'], cancelled: ['Đã hủy'] };
export const PACKS = { gon: { price: 180000, vi: 'Gọn', en: 'Simple' }, chuan: { price: 220000, vi: 'Chuẩn', en: 'Standard' }, rieng: { price: 260000, vi: 'May riêng', en: 'Bespoke' } };
export const KINDS = { tet: ['Quà Tết', 'Tết gifts'], event: ['Sự kiện, ra mắt', 'Event or launch'], club: ['CLB, trường học', 'Club or university'], ngo: ['NGO, tổ chức', 'NGO or organisation'], other: ['Dịp khác', 'Something else'] };
export const MOQ = 50;
// Quà doanh nghiệp: ngày nhận sớm nhất sau 14 ngày, xa nhất một năm (tính theo ngày Việt Nam)
export const LEAD = 14;
export const dayVN = (n = 0) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
export const okDay = v => /^\d{4}-\d\d-\d\d$/.test(v) && new Date(v + 'T00:00:00Z').toJSON()?.slice(0, 10) === v && v >= dayVN(LEAD) && v <= dayVN(365);
export const dmy = v => v.split('-').reverse().join('/');
// Workshop chưa chốt ngày: lưu ngày rất xa, web hiện "lịch gửi qua email"
export const NO_DATE = '9999-12-31T00:00:00.000Z';
export const noDate = iso => String(iso).startsWith('9999');
