import rateLimit from 'express-rate-limit';
import QRCode from 'qrcode';
import { TALES } from './tales.js';
import { now, str, int, sign, safeEq, cookies, slugify, fromVN, toVN, randCode, hashPin, upload, saveMedia, sendCsv, fmtDate, ORDER_STATUS, QUOTE_STATUS, SIGNUP_STATUS, KINDS, PACKS, NO_DATE } from './util.js';

const password = () => process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'manh-demo');
const token = exp => exp + '.' + sign(`admin${exp}${password()}`);
const loggedIn = req => { const [exp, sig] = (cookies(req).ql || '').split('.'); return password() && Number(exp) > Date.now() && safeEq(token(exp), `${exp}.${sig}`); };

// Mỗi mục quản lý là một danh sách trường; form và bảng được dựng từ đây.
const RES = {
  'san-pham': {
    table: 'products', title: 'Sản phẩm', one: 'sản phẩm', order: 'tale, id', view: r => '/san-pham/' + r.slug,
    cols: [['Tên', r => r.name_vi], ['Truyện', r => TALES.find(t => t.slug === r.tale)?.vi], ['Giá', r => r.price.toLocaleString('vi-VN') + 'đ'], ['Còn', r => r.stock], ['Loại', r => [r.twin && 'Twin set', r.preorder && 'Đặt trước'].filter(Boolean).join(', ')], ['Hiện', r => r.active ? 'Có' : 'Ẩn']],
    fields: [
      ['name_vi', 'Tên tiếng Việt', 'text', { req: 1 }], ['name_en', 'Tên tiếng Anh', 'text'], ['slug', 'Đường dẫn', 'text', { hint: 'Để trống sẽ tự tạo từ tên.' }],
      ['tale', 'Truyện', 'select', { opts: TALES.map(t => [t.slug, t.vi]) }], ['price', 'Giá (đồng)', 'number', { req: 1 }], ['stock', 'Số lượng còn', 'number', { hint: 'Với hàng đặt trước: số suất tối đa của đợt.' }], ['size', 'Kích thước', 'text'],
      ['images', 'Ảnh sản phẩm', 'images', { hint: 'Chưa có ảnh thật thì web dùng hình minh họa. Ảnh đầu tiên là ảnh chính.' }],
      ['desc_vi', 'Mô tả tiếng Việt', 'area'], ['desc_en', 'Mô tả tiếng Anh', 'area'], ['material_vi', 'Chất liệu tiếng Việt', 'area'], ['material_en', 'Chất liệu tiếng Anh', 'area'],
      ['twin', 'Twin set (có NFC)', 'check'], ['featured', 'Hiện ở trang chủ', 'check'], ['active', 'Đang bán', 'check', { def: 1 }],
      ['preorder', 'Bán theo đợt đặt trước', 'check'], ['preorder_start', 'Mở đặt trước', 'datetime'], ['preorder_end', 'Đóng đặt trước', 'datetime', { hint: 'Giờ Việt Nam. Đợt thường kéo dài 7 ngày.' }], ['ships_vi', 'Thời gian giao (Việt)', 'text'], ['ships_en', 'Thời gian giao (Anh)', 'text']
    ],
    before: r => { r.slug = slugify(r.slug || r.name_vi); }
  },
  'nguon-goc': {
    table: 'origins', title: 'Trang nguồn gốc', one: 'trang nguồn gốc', order: 'id DESC', view: r => '/nguon-goc/' + r.code,
    cols: [['Mã', r => r.code], ['Lô', r => r.batch], ['Người may', r => r.maker], ['Lượt quét', r => r.scans], ['Trạng thái', r => !r.active ? 'Ẩn' : r.is_sample ? 'Minh họa' : 'Đang hiện']],
    fields: [
      ['code', 'Mã in trên thẻ', 'text', { hint: 'Để trống sẽ tự tạo. Đừng đổi mã sau khi đã in QR.' }], ['product_id', 'Sản phẩm', 'product'], ['batch', 'Tên lô', 'text'], ['source', 'Nguồn vải (tiệm, xưởng)', 'text', { hint: 'Chỉ ghi tên khi đối tác đã đồng ý.' }],
      ['fabric_vi', 'Mô tả vải (Việt)', 'area'], ['fabric_en', 'Mô tả vải (Anh)', 'area'], ['maker', 'Người may', 'text', { hint: 'Chỉ ghi tên khi người may đã đồng ý công khai.' }], ['maker_group', 'Nhóm may', 'text'], ['made_at', 'Ngày hoàn thành', 'date'],
      ['story_vi', 'Lời người may (Việt)', 'area'], ['story_en', 'Lời người may (Anh)', 'area'], ['images', 'Ảnh', 'images'], ['is_sample', 'Đây là nội dung minh họa', 'check', { hint: 'Trang sẽ ghi rõ "minh họa" cho khách.' }], ['active', 'Đang hiện', 'check', { def: 1 }]
    ],
    before: r => { r.code = (slugify(r.code) || randCode(8)).toUpperCase().slice(0, 30); }
  },
  workshop: {
    table: 'workshops', title: 'Workshop', one: 'buổi workshop', order: 'starts_at DESC', view: () => '/workshop',
    cols: [['Tên', r => r.title_vi], ['Thời gian', r => fmtDate(r.starts_at)], ['Đã đăng ký', r => `${r.booked}/${r.capacity}`], ['Hiện', r => r.active ? 'Có' : 'Ẩn']],
    fields: [['title_vi', 'Tên tiếng Việt', 'text', { req: 1 }], ['title_en', 'Tên tiếng Anh', 'text'], ['starts_at', 'Bắt đầu', 'datetime', { hint: 'Giờ Việt Nam. Để trống nếu chưa chốt: web sẽ ghi lịch gửi qua email.' }], ['place', 'Địa điểm', 'text', { req: 1 }], ['price', 'Giá một người (đồng)', 'number', { def: 150000 }], ['capacity', 'Số chỗ', 'number', { def: 50 }], ['desc_vi', 'Mô tả tiếng Việt', 'area'], ['desc_en', 'Mô tả tiếng Anh', 'area'], ['active', 'Mở đăng ký', 'check', { def: 1 }]],
    before: r => { r.starts_at ||= NO_DATE; }
  }
};
const SETTINGS = [['shop_open', 'Mở nhận đơn', 'check', { hint: 'Tắt thì khách vẫn xem được web nhưng chưa đặt hàng được.' }], ['ship_fee', 'Phí giao hàng (đồng)', 'number'], ['free_ship', 'Miễn phí giao từ (đồng)', 'number', { hint: 'Nhập 0 nếu không áp dụng.' }], ['email', 'Email', 'text'], ['phone', 'Số điện thoại', 'text'], ['address', 'Địa chỉ', 'text'], ['workshop_map', 'Link bản đồ nơi làm workshop', 'text'], ['business', 'Thông tin đăng ký kinh doanh', 'text', { hint: 'Tên hộ kinh doanh hoặc công ty, mã số thuế.' }], ['facebook', 'Link Facebook', 'text'], ['instagram', 'Link Instagram', 'text'], ['tiktok', 'Link TikTok', 'text'], ['shopee', 'Link Shopee', 'text'], ['tiktokshop', 'Link TikTok Shop', 'text']];

export function adminRoutes(app, db) {
  const A = '/quan-tri';
  app.use(A, async (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    if (req.path === '/dang-nhap') return next();
    if (!loggedIn(req)) return res.redirect(303, A + '/dang-nhap');
    const n = t => db.get(`SELECT COUNT(*) AS n FROM ${t} WHERE status='new'`).then(r => Number(r.n));
    Object.assign(res.locals, { counts: { orders: await n('orders'), quotes: await n('quotes'), signups: await n('signups') }, ok: req.query.ok === '1', path: req.path, demoPass: !process.env.ADMIN_PASSWORD, toVN, KINDS, PACKS });
    next();
  });
  app.get(A + '/dang-nhap', (req, res) => res.render('admin/login', { title: 'Đăng nhập' }));
  app.post(A + '/dang-nhap', rateLimit({ windowMs: 15 * 60e3, limit: 10, skipSuccessfulRequests: true, message: 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.' }), (req, res) => {
    if (!password() || !safeEq(sign('pw' + str(req.body.password, 200)), sign('pw' + password()))) return res.status(401).render('admin/login', { title: 'Đăng nhập', errors: { password: 'Mật khẩu chưa đúng.' } });
    res.cookie('ql', token(String(Date.now() + 12 * 3600e3)), { maxAge: 12 * 3600e3, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    res.redirect(303, A);
  });
  app.post(A + '/dang-xuat', (req, res) => { res.clearCookie('ql'); res.redirect(303, A + '/dang-nhap'); });

  app.get(A, async (req, res) => {
    const month = new Date(Date.now() - 30 * 86400e3).toISOString();
    res.render('admin/dashboard', {
      title: 'Tổng quan', ORDER_STATUS,
      orders: await db.all('SELECT * FROM orders ORDER BY id DESC LIMIT 8'),
      sales: await db.get("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS s FROM orders WHERE created_at>? AND status<>'cancelled'", [month]),
      paid: await db.get("SELECT COALESCE(SUM(total),0) AS s FROM orders WHERE created_at>? AND status='done'", [month]),
      low: await db.all('SELECT id, name_vi, stock FROM products WHERE active=1 AND stock<=3 ORDER BY stock LIMIT 10')
    });
  });

  // ---------- Đơn hàng, báo giá, đăng ký workshop ----------
  app.get(A + '/don-hang', async (req, res) => {
    const st = Object.hasOwn(ORDER_STATUS, req.query.tt) ? req.query.tt : '';
    res.render('admin/orders', { title: 'Đơn hàng', ORDER_STATUS, st, list: await db.all(`SELECT * FROM orders ${st ? 'WHERE status=?' : ''} ORDER BY id DESC LIMIT 500`, st ? [st] : []) });
  });
  app.get(A + '/don-hang.csv', async (req, res) => {
    const rows = await db.all('SELECT o.*, i.name AS item, i.qty, i.price, i.preorder FROM orders o JOIN order_items i ON i.order_id=o.id ORDER BY o.id DESC');
    sendCsv(res, 'don-hang-manh', ['Mã', 'Ngày', 'Trạng thái', 'Tên', 'SĐT', 'Email', 'Tỉnh/TP', 'Địa chỉ', 'Món', 'SL', 'Giá', 'Đặt trước', 'Tổng đơn', 'Ghi chú'], rows.map(r => [r.code, fmtDate(r.created_at), ORDER_STATUS[r.status][0], r.name, r.phone, r.email, r.province, r.address, r.item, r.qty, r.price, r.preorder ? 'x' : '', r.total, r.note]));
  });
  app.get(A + '/don-hang/:id', async (req, res, next) => {
    const o = await db.get('SELECT * FROM orders WHERE id=?', [int(req.params.id, 0, 2e9)]);
    if (!o) return next();
    res.render('admin/order', { title: 'Đơn ' + o.code, o, ORDER_STATUS, items: await db.all('SELECT * FROM order_items WHERE order_id=?', [o.id]) });
  });
  app.post(A + '/don-hang/:id', async (req, res) => {
    const id = int(req.params.id, 0, 2e9), status = Object.hasOwn(ORDER_STATUS, req.body.status) ? req.body.status : 'new';
    await db.tx(async q => {
      await q.run('UPDATE orders SET admin_note=? WHERE id=?', [str(req.body.admin_note, 2000), id]);
      const r = await q.run("UPDATE orders SET status=? WHERE id=? AND status<>'cancelled' AND status<>?", [status, id, status]); // đơn đã hủy thì giữ nguyên
      if (r.changes && status === 'cancelled') for (const i of await q.all('SELECT product_id, qty FROM order_items WHERE order_id=?', [id])) await q.run('UPDATE products SET stock=stock+? WHERE id=?', [i.qty, i.product_id]);
    });
    res.redirect(303, `${A}/don-hang/${id}?ok=1`);
  });

  app.get(A + '/bao-gia', async (req, res) => res.render('admin/quotes', { title: 'Yêu cầu báo giá', QUOTE_STATUS, list: await db.all('SELECT * FROM quotes ORDER BY id DESC LIMIT 500') }));
  app.post(A + '/bao-gia/:id', async (req, res) => {
    await db.update('quotes', int(req.params.id, 0, 2e9), { status: Object.hasOwn(QUOTE_STATUS, req.body.status) ? req.body.status : 'new', admin_note: str(req.body.admin_note, 2000) });
    res.redirect(303, A + '/bao-gia?ok=1');
  });
  app.get(A + '/dang-ky', async (req, res) => res.render('admin/signups', { title: 'Đăng ký workshop', SIGNUP_STATUS, list: await db.all('SELECT s.*, w.title_vi, w.starts_at FROM signups s JOIN workshops w ON w.id=s.workshop_id ORDER BY s.id DESC LIMIT 500') }));
  app.post(A + '/dang-ky/:id', async (req, res) => {
    const id = int(req.params.id, 0, 2e9), status = Object.hasOwn(SIGNUP_STATUS, req.body.status) ? req.body.status : 'new';
    await db.tx(async q => {
      const s = await q.get('SELECT * FROM signups WHERE id=?', [id]);
      const r = await q.run("UPDATE signups SET status=? WHERE id=? AND status<>'cancelled' AND status<>?", [status, id, status]);
      if (r.changes && status === 'cancelled') await q.run('UPDATE workshops SET booked=booked-? WHERE id=?', [s.seats, s.workshop_id]);
    });
    res.redirect(303, A + '/dang-ky?ok=1');
  });

  // ---------- Thẻ NFC ----------
  const tagUrl = (res, k) => `${res.locals.base}/k/${k.code}`;
  app.get(A + '/nfc', async (req, res) => res.render('admin/tags', { title: 'Thẻ NFC', list: (await db.all('SELECT t.id, t.code, t.pin, t.claimed_at, t.created_at, o.code AS origin FROM tags t LEFT JOIN origins o ON o.id=t.origin_id ORDER BY t.id DESC LIMIT 1000')).map(k => ({ ...k, url: tagUrl(res, k) })), origins: await db.all('SELECT id, code, batch FROM origins ORDER BY id DESC') }));
  app.post(A + '/nfc', async (req, res) => {
    const origin = await db.get('SELECT id FROM origins WHERE id=?', [int(req.body.origin_id, 0, 2e9)]);
    for (let i = int(req.body.count, 1, 50); i > 0; i--) { const pin = randCode(8); await db.insert('tags', { code: randCode(18).toLowerCase(), origin_id: origin?.id || null, pin, pin_hash: hashPin(pin), created_at: now() }); }
    res.redirect(303, A + '/nfc?ok=1');
  });
  app.get(A + '/nfc.csv', async (req, res) => sendCsv(res, 'the-nfc-manh', ['Link ghi vào NFC', 'Mã bí mật in trên thẻ', 'Nguồn gốc', 'Đã kích hoạt'], (await db.all('SELECT t.*, o.code AS origin FROM tags t LEFT JOIN origins o ON o.id=t.origin_id ORDER BY t.id')).map(k => [tagUrl(res, k), k.pin, k.origin, k.claimed_at ? 'x' : ''])));
  app.post(A + '/nfc/:id/ma-moi', async (req, res) => { const pin = randCode(8); await db.update('tags', int(req.params.id, 0, 2e9), { pin, pin_hash: hashPin(pin) }); res.redirect(303, A + '/nfc?ok=1'); });

  app.get(A + '/nguon-goc/:id/qr.svg', async (req, res, next) => {
    const o = await db.get('SELECT code FROM origins WHERE id=?', [int(req.params.id, 0, 2e9)]);
    if (!o) return next();
    res.set('Content-Disposition', `inline; filename="qr-${o.code}.svg"`).type('svg').send(await QRCode.toString(`${res.locals.base}/nguon-goc/${o.code}`, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#14264b' } }));
  });

  // ---------- Cài đặt ----------
  app.get(A + '/cai-dat', (req, res) => res.render('admin/form', { title: 'Cài đặt', fields: SETTINGS, row: { ...req.settings, shop_open: Number(req.settings.shop_open) }, action: A + '/cai-dat', back: null, id: null, extra: null, products: [] }));
  app.post(A + '/cai-dat', async (req, res) => {
    for (const [name, , type] of SETTINGS) {
      let v = type === 'check' ? (req.body[name] ? '1' : '0') : type === 'number' ? String(int(req.body[name], 0, 1e8)) : str(req.body[name], 300);
      if (['facebook', 'instagram', 'tiktok', 'shopee', 'tiktokshop', 'workshop_map'].includes(name) && v && !/^https:\/\//.test(v)) v = 'https://' + v.replace(/^\w+:(\/\/)?/, '');
      await db.run('UPDATE settings SET value=? WHERE name=?', [v, name]);
    }
    res.redirect(303, A + '/cai-dat?ok=1');
  });

  // ---------- Sản phẩm, nguồn gốc, workshop ----------
  for (const [key, R] of Object.entries(RES)) {
    const url = `${A}/${key}`;
    const form = async (res, row, x = {}) => res.render('admin/form', {
      title: (row.id ? 'Sửa ' : 'Thêm ') + R.one, fields: R.fields, row, action: `${url}/${row.id || 'moi'}`, back: url, id: row.id,
      products: key === 'nguon-goc' ? await db.all('SELECT id, name_vi FROM products ORDER BY tale, id') : [], extra: row.id ? { view: R.view(row), qr: key === 'nguon-goc' ? `${url}/${row.id}/qr.svg` : null, del: key === 'nguon-goc' || key === 'workshop' } : null, ...x
    });
    app.get(url, async (req, res) => res.render('admin/list', { title: R.title, R, url, list: await db.all(`SELECT * FROM ${R.table} ORDER BY ${R.order}`) }));
    app.get(url + '/moi', (req, res) => form(res, Object.fromEntries(R.fields.map(f => [f[0], f[3]?.def ?? '']))));
    app.get(url + '/:id', async (req, res, next) => { const row = await db.get(`SELECT * FROM ${R.table} WHERE id=?`, [int(req.params.id, 0, 2e9)]); return row ? form(res, row) : next(); });
    app.post(url + '/:id', upload.array('new_images', 6), async (req, res, next) => {
      const b = req.body, errors = {}, id = req.params.id === 'moi' ? null : int(req.params.id, 0, 2e9);
      const old = id ? await db.get(`SELECT * FROM ${R.table} WHERE id=?`, [id]) : null;
      if (id && !old) return next();
      const row = {};
      for (const [name, label, type, o = {}] of R.fields) {
        if (type === 'check') row[name] = b[name] ? 1 : 0;
        else if (type === 'number') row[name] = int(b[name], 0, 1e9);
        else if (type === 'product') row[name] = int(b[name], 0, 2e9) || null;
        else if (type === 'datetime') row[name] = b[name] ? fromVN(b[name]) : null;
        else if (type === 'date') row[name] = /^\d{4}-\d\d-\d\d$/.test(b[name]) ? b[name] : null;
        else if (type === 'select') row[name] = o.opts.some(x => x[0] === b[name]) ? b[name] : o.opts[0][0];
        else if (type === 'images') {
          const keep = (old?.images || '').split(',').filter(x => x && ![].concat(b.del_images || []).includes(x));
          for (const f of req.files || []) { const m = await saveMedia(db, f, 'image'); if (m) keep.push(m); else errors.images = `Không đọc được "${f.originalname}". Dùng JPG, PNG hoặc WebP.`; }
          row.images = keep.slice(0, 8).join(',');
        } else row[name] = str(b[name], type === 'area' ? 4000 : 200);
        if (o.req && !row[name]) errors[name] = `Nhập ${label.toLowerCase()}.`;
      }
      R.before?.(row);
      const uniq = { products: 'slug', origins: 'code' }[R.table];
      if (uniq && await db.get(`SELECT id FROM ${R.table} WHERE ${uniq}=? AND id<>?`, [row[uniq], id || 0])) errors[uniq] = 'Đã có mục khác dùng giá trị này. Đổi sang giá trị khác.';
      if (R.table === 'products' && row.preorder && !row.preorder_end) errors.preorder_end = 'Chọn lúc đóng đợt đặt trước.';
      if (Object.keys(errors).length) { res.status(422); return form(res, { ...row, images: old?.images || '', id }, { errors }); }
      if (id) await db.update(R.table, id, row);
      const saved = id || await db.insert(R.table, { ...row, created_at: now() });
      res.redirect(303, `${url}/${saved}?ok=1`);
    });
    if (R.table !== 'products') app.post(url + '/:id/xoa', async (req, res) => { // sản phẩm chỉ ẩn, không xóa, để đơn cũ còn tra được
      const id = int(req.params.id, 0, 2e9);
      if (R.table === 'workshops' && await db.get('SELECT id FROM signups WHERE workshop_id=?', [id])) await db.update('workshops', id, { active: 0 });
      else await db.run(`DELETE FROM ${R.table} WHERE id=?`, [id]);
      res.redirect(303, url + '?ok=1');
    });
  }
}
