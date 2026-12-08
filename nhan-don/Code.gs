// Nhận đơn của bản GitHub Pages vào Google Sheet. Cách cài: xem HUONG-DAN.md cùng thư mục.
// Dán toàn bộ file này vào Tiện ích mở rộng > Apps Script của trang tính.
var TRANG_WEB = 'https://mngoc19123.github.io/manh-shop';

var COT = {
  'Đơn hàng': ['Lúc đặt', 'Mã đơn', 'Trạng thái', 'Họ tên', 'Điện thoại', 'Email', 'Tỉnh, thành', 'Địa chỉ', 'Các món', 'Tiền hàng', 'Phí giao', 'Tổng thu', 'Ghi chú của khách', 'Ngôn ngữ', 'Dữ liệu (đừng sửa)'],
  'Workshop': ['Lúc đăng ký', 'Mã', 'Trạng thái', 'Buổi', 'Họ tên', 'Điện thoại', 'Email', 'Số chỗ', 'Thành tiền', 'Mã buổi (đừng sửa)'],
  'Báo giá': ['Lúc gửi', 'Mã', 'Trạng thái', 'Đơn vị', 'Người liên hệ', 'Điện thoại', 'Email', 'Dịp tặng', 'Mức hộp', 'Số set', 'Ước tính', 'Cần trước ngày', 'Yêu cầu thêm']
};
var TRANG_THAI = {
  'Đơn hàng': ['Chờ gọi xác nhận', 'Đã xác nhận', 'Đang may', 'Đang giao', 'Đã giao', 'Đã hủy'],
  'Workshop': ['Mới', 'Đã xác nhận', 'Đã hủy'],
  'Báo giá': ['Mới', 'Đã liên hệ', 'Đã báo giá', 'Đã nhận cọc', 'Hoàn tất', 'Từ chối']
};
var MA_TRANG_THAI = ['new', 'confirmed', 'making', 'shipping', 'done', 'cancelled'];

// Chạy hàm này một lần sau khi dán: tạo ba trang tính và xin quyền
function caiDat() {
  Object.keys(COT).forEach(trang);
  var d = duLieu(true);
  Logger.log('Đã tạo xong. Đọc được ' + Object.keys(d.products).length + ' sản phẩm từ trang web. Còn gửi được ' + MailApp.getRemainingDailyQuota() + ' email hôm nay.');
}

function doGet() {
  var cho = {};
  dong('Workshop').forEach(function (r) { if (r[2] !== 'Đã hủy') cho[r[9]] = (cho[r[9]] || 0) + Number(r[7]); });
  return tra({ ok: true, cho: cho });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.loai === 'tra-cuu') return tra(traCuu(d));
    lock.waitLock(25000); // từng đơn một, để hai khách không cùng lấy món cuối
    var lam = lay({ 'don-hang': donHang, 'workshop': workshop, 'bao-gia': baoGia }, d.loai);
    if (!lam || !/^[MWB]\d{6}[A-Z2-9]{4}$/.test(d.code)) return tra({ ok: false, loi: 'sai' });
    return tra(lam(d));
  } catch (err) {
    console.error(err);
    return tra({ ok: false, loi: 'may' });
  } finally {
    lock.releaseLock();
  }
}

function donHang(d) {
  var M = duLieu(), o = { name: chu(d.name, 120), phone: sdt(d.phone), email: chu(d.email, 160), province: chu(d.province, 120), address: chu(d.address, 300), note: chu(d.note, 1000) };
  if (daCo('Đơn hàng', d.code)) return { ok: true };
  if (!M.open) return { ok: false, loi: 'dong' };
  if (o.name.length < 2 || !o.phone || !o.province || o.address.length < 6 || (o.email && !laMail(o.email))) return { ok: false, loi: 'sai' };
  var ids = Object.keys(d.items || {}), ban = daBan(), items = [], tien = 0, now = new Date().toISOString();
  if (!ids.length || ids.length > 30) return { ok: false, loi: 'sai' };
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i], p = lay(M.products, id), qty = Number(d.items[id]);
    if (!p || Math.floor(qty) !== qty || qty < 1 || qty > M.max) return { ok: false, loi: 'sai' };
    var con = Math.max(0, p.stock - (ban[id] || 0));
    if (p.preorder && ((p.start && now < p.start) || (p.end && now > p.end))) con = 0;
    if (qty > con) return { ok: false, loi: 'het', id: id, con: con };
    items.push({ id: id, vi: p.vi, en: p.en, price: p.price, qty: qty }); tien += p.price * qty; // giá lấy từ trang web, không lấy từ máy khách
  }
  var ship = M.free && tien >= M.free ? 0 : M.ship;
  if (Number(d.total) !== tien + ship) { duLieu(true); return { ok: false, loi: 'gia' }; }
  var mon = items.map(function (x) { return x.vi + ' × ' + x.qty; }).join('\n');
  ghi('Đơn hàng', [new Date(), d.code, 'Chờ gọi xác nhận', o.name, o.phone, o.email, o.province, o.address, mon, tien, ship, tien + ship, o.note, d.lang === 'en' ? 'en' : 'vi', JSON.stringify(items)]);
  bao('Đơn mới ' + d.code + ', ' + (tien + ship) + 'đ', mon + '\n\n' + o.name + ', ' + o.phone + '\n' + o.address + ', ' + o.province + (o.note ? '\nGhi chú: ' + o.note : ''));
  return { ok: true };
}

function workshop(d) {
  var w = lay(duLieu().workshops, d.workshop_id), seats = Number(d.seats), ten = chu(d.name, 120), tel = sdt(d.phone), mail = chu(d.email, 160), giu = 0;
  if (daCo('Workshop', d.code)) return { ok: true };
  if (!w || w.at < new Date().toISOString()) return { ok: false, loi: 'dong' };
  if (ten.length < 2 || !tel || !laMail(mail) || Math.floor(seats) !== seats || seats < 1 || seats > 50) return { ok: false, loi: 'sai' };
  dong('Workshop').forEach(function (r) { if (String(r[9]) === String(d.workshop_id) && r[2] !== 'Đã hủy') giu += Number(r[7]); });
  if (giu + seats > w.cho) return { ok: false, loi: 'cho', con: Math.max(0, w.cho - giu) };
  var buoi = w.at.indexOf('9999') === 0 ? w.vi + ' (gửi lịch qua email)' : Utilities.formatDate(new Date(w.at), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy') + ', ' + w.vi;
  ghi('Workshop', [new Date(), d.code, 'Mới', buoi, ten, tel, mail, seats, seats * w.price, String(d.workshop_id)]);
  bao('Giữ ' + seats + ' chỗ workshop ' + d.code, buoi + '\n' + ten + ', ' + tel + ', ' + mail + '\nNhớ gửi email xác nhận cho khách: ngày giờ, địa điểm, chủ đề, hoạt động.');
  return { ok: true };
}

function baoGia(d) {
  var M = duLieu(), pack = lay(M.packs, d.pack), qty = Number(d.qty), q = [chu(d.company, 160), chu(d.contact, 120), sdt(d.phone), chu(d.email, 160)];
  if (daCo('Báo giá', d.code)) return { ok: true };
  if (!pack || Math.floor(qty) !== qty || qty < M.moq || qty > 5000 || !q[0] || !q[1] || !q[2] || !laMail(q[3])) return { ok: false, loi: 'sai' };
  var dip = (lay(M.kinds, d.kind) || M.kinds.other)[0], ngay = chu(d.needed_by, 10), som = homNay(M.lead || 14), xa = homNay(365);
  if (ngay && (!/^\d{4}-\d\d-\d\d$/.test(ngay) || ngay < som || ngay > xa)) return { ok: false, loi: 'sai' };
  ngay = ngay.split('-').reverse().join('/');
  ghi('Báo giá', [new Date(), d.code, 'Mới'].concat(q, [dip, pack.vi, qty, qty * pack.price, ngay, chu(d.message, 2000)]));
  bao('Yêu cầu báo giá ' + d.code + ', ' + qty + ' set', q.join('\n') + '\n' + dip + ', hộp ' + pack.vi + '\n' + chu(d.message, 2000));
  return { ok: true };
}

// Khách phải nhập đúng cả mã đơn lẫn số điện thoại. Không trả về tên và địa chỉ.
function traCuu(d) {
  var tel = sdt(d.phone), r = tel && dong('Đơn hàng').filter(function (x) { return x[1] === d.code && sdt(x[4]) === tel; })[0];
  if (!r) return { ok: false, loi: 'khong-co' };
  return { ok: true, don: { code: r[1], status: MA_TRANG_THAI[TRANG_THAI['Đơn hàng'].indexOf(r[2])] || 'new', items: JSON.parse(r[14]), subtotal: r[9], shipping: r[10], total: r[11] } };
}

// ---------- Phần dùng chung ----------
// Giá, tồn kho và số chỗ đọc từ file web/du-lieu.js trên trang web, nhớ tạm 5 phút
function duLieu(moi) {
  var nho = CacheService.getScriptCache(), s = moi ? null : nho.get('du-lieu');
  if (!s) {
    s = UrlFetchApp.fetch(TRANG_WEB + '/web/du-lieu.js?t=' + Date.now()).getContentText('UTF-8').replace(/^\s*window\.MANH\s*=\s*/, '').replace(/;\s*$/, '');
    try { nho.put('du-lieu', s, 300); } catch (err) { console.warn(err); }
  }
  return JSON.parse(s);
}
function daBan() {
  var n = {};
  dong('Đơn hàng').forEach(function (r) { if (r[2] !== 'Đã hủy') JSON.parse(r[14] || '[]').forEach(function (x) { n[x.id] = (n[x.id] || 0) + x.qty; }); });
  return n;
}
function trang(ten) {
  var so = SpreadsheetApp.getActiveSpreadsheet(), s = so.getSheetByName(ten);
  if (s) return s;
  s = so.insertSheet(ten);
  s.getRange(1, 1, 1, COT[ten].length).setValues([COT[ten]]).setFontWeight('bold');
  s.setFrozenRows(1);
  s.getRange(2, 3, s.getMaxRows() - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(TRANG_THAI[ten], true).build());
  return s;
}
function dong(ten) { var s = trang(ten), n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, COT[ten].length).getValues(); }
function daCo(ten, ma) { return dong(ten).some(function (r) { return r[1] === ma; }); }
// Dấu ' ở đầu giữ số 0 của số điện thoại và không cho nội dung khách nhập chạy như công thức
function ghi(ten, r) { trang(ten).appendRow(r.map(function (v) { return typeof v === 'string' && v ? "'" + v : v; })); }
function bao(tieuDe, noiDung) {
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '[Mảnh] ' + tieuDe, noiDung + '\n\n' + SpreadsheetApp.getActiveSpreadsheet().getUrl()); } catch (err) { console.warn(err); } // hết lượt email thì đơn vẫn được ghi
}
function homNay(them) { return new Date(Date.now() + 7 * 3600e3 + them * 86400e3).toISOString().slice(0, 10); }
function lay(o, k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; }
function chu(v, max) { return (typeof v === 'string' ? v : '').trim().slice(0, max); }
function sdt(v) { var p = String(v || '').replace(/[\s.()-]/g, ''); return /^0\d{9}$/.test(p) ? p : ''; }
function laMail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || ''); }
function tra(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
