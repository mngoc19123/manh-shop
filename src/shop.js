import rateLimit from 'express-rate-limit';
import { TALES, tale } from './tales.js';
import { writeCart } from './app.js';
import { now, str, int, phone, email, orderCode, sign, safeEq, buyable, productState, PACKS, KINDS, MOQ, LEAD, okDay } from './util.js';

const MAX_QTY = 10;
const limit = (max, minutes = 10) => rateLimit({ windowMs: minutes * 60e3, limit: max, standardHeaders: true, legacyHeaders: false, message: 'Bạn thao tác hơi nhanh. Vui lòng thử lại sau vài phút. / Too many requests, please try again in a few minutes.' });

export function shopRoutes(app, db) {
  const products = (where = '1=1', p = []) => db.all(`SELECT * FROM products WHERE active=1 AND ${where} ORDER BY featured DESC, id`, p);
  async function loadCart(cart) {
    const ids = Object.keys(cart).map(Number);
    const rows = ids.length ? await db.all(`SELECT * FROM products WHERE active=1 AND id IN (${ids.map(() => '?').join(',')})`, ids) : [];
    return rows.map(p => ({ p, qty: cart[p.id], ok: buyable(p) && p.stock >= cart[p.id] }));
  }
  const totals = (lines, s) => {
    const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0), free = Number(s.free_ship) || 0;
    const shipping = !lines.length || (free && subtotal >= free) ? 0 : Number(s.ship_fee) || 0;
    return { subtotal, shipping, total: subtotal + shipping };
  };

  app.get('/', async (req, res) => {
    const all = await products();
    const open = all.filter(p => productState(p) === 'preorder');
    res.render('home', {
      title: '', desc: res.locals.t('Phụ kiện và quà tặng ghép từ vải vụn, kể lại truyện cổ tích Việt Nam.', 'Accessories and gifts pieced from fabric offcuts, retelling Vietnamese folk tales.'),
      picks: all.filter(p => !p.preorder && !p.twin).sort((a, b) => b.featured - a.featured).slice(0, 5), open, twins: all.filter(p => p.twin).slice(0, 3), bodyClass: 'home'
    });
  });

  app.get('/cua-hang', async (req, res) => {
    const { t } = res.locals, f = { tale: tale(req.query.truyen)?.slug || '', kind: ['twin', 'small', 'preorder'].includes(req.query.loai) ? req.query.loai : '' };
    let list = await products(f.tale ? 'tale=?' : '1=1', f.tale ? [f.tale] : []);
    if (f.kind === 'twin') list = list.filter(p => p.twin);
    if (f.kind === 'small') list = list.filter(p => p.price < 100000);
    if (f.kind === 'preorder') list = list.filter(p => p.preorder);
    res.render('shop', { title: t('Cửa hàng', 'Shop'), desc: t('Móc khóa, dây cột tóc, bìa sổ, ví thẻ và twin set từ vải vụn.', 'Keychains, scrunchies, notebook covers, wallets and twin sets from offcuts.'), list, f });
  });

  app.get('/san-pham/:slug', async (req, res, next) => {
    const p = await db.get('SELECT * FROM products WHERE slug=? AND active=1', [req.params.slug]);
    if (!p) return next();
    const more = (await products('tale=? AND id<>?', [p.tale, p.id])).slice(0, 4);
    res.render('product', { title: res.locals.L(p, 'name'), desc: res.locals.L(p, 'desc'), image: res.locals.img(p), p, more, MAX_QTY });
  });

  app.get('/truyen', (req, res) => res.render('tales', { title: res.locals.t('Mảnh truyện', 'Tales'), desc: res.locals.t('Mỗi bộ sưu tập của Mảnh bắt đầu từ một truyện cổ.', 'Every Mảnh collection starts from one folk tale.') }));
  app.get('/truyen/:slug', async (req, res, next) => {
    const x = tale(req.params.slug);
    if (!x) return next();
    const i = TALES.indexOf(x);
    res.render('tale', { title: x[req.lang], desc: res.locals.L(x, 'line'), image: `/art/tale-${x.slug}.webp`, x, list: await products('tale=?', [x.slug]), nextTale: TALES[(i + 1) % TALES.length] });
  });

  // ---------- Giỏ hàng và đặt hàng ----------
  app.post('/gio-hang/them', async (req, res) => {
    const p = await db.get('SELECT * FROM products WHERE id=?', [int(req.body.id, 0, 2e9)]), json = req.get('accept') === 'application/json', { t, u } = res.locals;
    if (!p || !buyable(p)) return json ? res.status(409).json({ error: t('Món này vừa hết hoặc đã đóng đặt trước.', 'This item has just sold out or its pre-order has closed.') }) : res.redirect(303, u('/gio-hang'));
    const want = (req.cart[p.id] || 0) + int(req.body.qty, 1, MAX_QTY), qty = Math.min(want, MAX_QTY, p.stock);
    const cart = { ...req.cart, [p.id]: qty };
    writeCart(res, cart);
    if (json) return res.json({ count: Object.values(cart).reduce((a, b) => a + b, 0), text: qty < want ? t(`Giỏ đang có tối đa ${qty} món này.`, `Your cart now holds the maximum of ${qty}.`) : t('Đã thêm vào giỏ.', 'Added to your cart.') });
    res.redirect(303, u('/gio-hang'));
  });
  app.post('/gio-hang/sua', (req, res) => {
    const id = int(req.body.id, 0, 2e9), cart = { ...req.cart };
    if (cart[id] !== undefined) cart[id] = int(req.body.qty, 0, MAX_QTY);
    writeCart(res, cart);
    res.redirect(303, res.locals.u('/gio-hang'));
  });
  app.get('/gio-hang', async (req, res) => {
    const lines = await loadCart(req.cart);
    res.render('cart', { title: res.locals.t('Giỏ hàng', 'Cart'), lines, sum: totals(lines, req.settings), MAX_QTY, noindex: true });
  });

  const checkoutPage = async (req, res, extra = {}) => {
    const lines = await loadCart(req.cart);
    if (!lines.length || lines.some(l => !l.ok)) return res.redirect(303, res.locals.u('/gio-hang'));
    res.render('checkout', { title: res.locals.t('Đặt hàng', 'Checkout'), lines, sum: totals(lines, req.settings), noindex: true, ...extra });
  };
  app.get('/dat-hang', (req, res) => checkoutPage(req, res));
  app.post('/dat-hang', limit(10), async (req, res) => {
    const { t, u } = res.locals, b = req.body, errors = {};
    const o = { name: str(b.name, 120), phone: phone(b.phone), email: str(b.email, 160), province: str(b.province, 120), address: str(b.address, 300), note: str(b.note, 1000) };
    if (req.settings.shop_open !== '1') return checkoutPage(req, res);
    if (o.name.length < 2) errors.name = t('Nhập tên người nhận.', 'Enter the recipient’s name.');
    if (!o.phone) errors.phone = t('Nhập số điện thoại Việt Nam 10 số, ví dụ 0901234567.', 'Enter a 10-digit Vietnamese phone number, e.g. 0901234567.');
    if (o.email && !email(o.email)) errors.email = t('Email chưa đúng dạng ten@example.com.', 'Use the format name@example.com.');
    if (!o.province) errors.province = t('Nhập tỉnh hoặc thành phố.', 'Enter a province or city.');
    if (o.address.length < 6) errors.address = t('Nhập số nhà, đường, phường hoặc xã.', 'Enter the house number, street and ward.');
    if (Object.keys(errors).length) { res.status(422); return checkoutPage(req, res, { errors, old: b }); }

    const lines = await loadCart(req.cart);
    if (!lines.length) return res.redirect(303, u('/gio-hang'));
    const code = orderCode('M');
    try {
      await db.tx(async q => {
        for (const l of lines) {
          if (!buyable(l.p)) throw new OutOfStock();
          const r = await q.run('UPDATE products SET stock=stock-? WHERE id=? AND active=1 AND stock>=?', [l.qty, l.p.id, l.qty]);
          if (!r.changes) throw new OutOfStock();
        }
        const id = await q.insert('orders', { code, ...o, status: 'new', has_preorder: lines.some(l => l.p.preorder) ? 1 : 0, ...totals(lines, req.settings), lang: req.lang, created_at: now() });
        for (const l of lines) await q.insert('order_items', { order_id: id, product_id: l.p.id, name: l.p.name_vi, price: l.p.price, qty: l.qty, preorder: l.p.preorder });
      });
    } catch (e) {
      if (e instanceof OutOfStock) return res.redirect(303, u('/gio-hang')); // giỏ hàng sẽ chỉ rõ món nào hết
      throw e;
    }
    writeCart(res, {});
    res.redirect(303, u(`/don-hang/${code}/${sign('order' + code)}`));
  });

  app.get('/don-hang', (req, res) => res.render('track', { title: res.locals.t('Tra cứu đơn hàng', 'Track an order') }));
  app.post('/don-hang', limit(20), async (req, res) => {
    const code = str(req.body.code, 20).toUpperCase(), o = await db.get('SELECT phone FROM orders WHERE code=?', [code]);
    if (o && phone(req.body.phone) === o.phone) return res.redirect(303, res.locals.u(`/don-hang/${code}/${sign('order' + code)}`));
    res.status(404).render('track', { title: res.locals.t('Tra cứu đơn hàng', 'Track an order'), old: req.body, errors: { code: res.locals.t('Không có đơn nào khớp mã và số điện thoại này. Kiểm tra lại từng ký tự nhé.', 'No order matches this code and phone number. Check each character and try again.') } });
  });
  app.get('/don-hang/:code/:key', async (req, res, next) => {
    const o = safeEq(sign('order' + req.params.code), req.params.key) && await db.get('SELECT * FROM orders WHERE code=?', [req.params.code]);
    if (!o) return next();
    res.set('Referrer-Policy', 'no-referrer').render('order', { title: res.locals.t('Đơn ', 'Order ') + o.code, o, noindex: true, items: await db.all('SELECT i.*, p.name_en FROM order_items i LEFT JOIN products p ON p.id=i.product_id WHERE i.order_id=?', [o.id]) });
  });

  // ---------- Quà doanh nghiệp ----------
  const b2b = (res, x = {}) => res.render('b2b', { title: res.locals.t('Quà tặng doanh nghiệp', 'Corporate gifts'), desc: res.locals.t('Hộp quà từ vải vụn cho công ty, sự kiện và câu lạc bộ, từ 50 set.', 'Gift boxes made from offcuts for companies, events and clubs, from 50 sets.'), image: '/art/sp-qua-doanh-nghiep.webp', PACKS, KINDS, MOQ, sent: null, ...x });
  app.get('/qua-doanh-nghiep', (req, res) => b2b(res));
  app.post('/qua-doanh-nghiep', limit(8), async (req, res) => {
    const { t } = res.locals, b = req.body, errors = {}, qty = Number(b.qty);
    const q = { company: str(b.company, 160), contact: str(b.contact, 120), phone: phone(b.phone), email: email(b.email), kind: Object.hasOwn(KINDS, b.kind) ? b.kind : 'other', pack: Object.hasOwn(PACKS, b.pack) ? b.pack : 'chuan', needed_by: str(b.needed_by, 20) || null, message: str(b.message, 2000) };
    if (!q.company) errors.company = t('Nhập tên công ty, câu lạc bộ hoặc tổ chức.', 'Enter your company, club or organisation.');
    if (!q.contact) errors.contact = t('Nhập tên người liên hệ.', 'Enter a contact name.');
    if (!q.phone) errors.phone = t('Nhập số điện thoại Việt Nam 10 số.', 'Enter a 10-digit Vietnamese phone number.');
    if (!q.email) errors.email = t('Nhập email để nhận báo giá.', 'Enter an email so we can send the quote.');
    if (q.needed_by && !okDay(q.needed_by)) errors.needed_by = t(`Chọn ngày cách hôm nay từ ${LEAD} ngày đến 1 năm.`, `Choose a date between ${LEAD} days and 1 year from today.`);
    if (!Number.isInteger(qty) || qty < MOQ || qty > 5000) errors.qty = t(`Nhập số lượng từ ${MOQ} đến 5.000 set.`, `Enter a quantity from ${MOQ} to 5,000 sets.`);
    if (Object.keys(errors).length) { res.status(422); return b2b(res, { errors, old: b }); }
    const row = { code: orderCode('B'), ...q, qty, estimate: qty * PACKS[q.pack].price, status: 'new', created_at: now() };
    await db.insert('quotes', row);
    b2b(res, { sent: row });
  });

  // ---------- Workshop ----------
  const workshops = async (res, x = {}) => res.render('workshops', { title: 'Workshop', desc: res.locals.t('Buổi tự may đồ nhỏ từ vải vụn tại TP.HCM.', 'Small sewing sessions with fabric offcuts in Ho Chi Minh City.'), list: await db.all('SELECT * FROM workshops WHERE active=1 AND starts_at>? ORDER BY starts_at', [now()]), sent: null, ...x });
  app.get('/workshop', (req, res) => workshops(res));
  app.post('/workshop', limit(10), async (req, res) => {
    const { t } = res.locals, b = req.body, errors = {}, w = await db.get('SELECT * FROM workshops WHERE id=? AND active=1 AND starts_at>?', [int(b.workshop_id, 0, 2e9), now()]);
    const s = { name: str(b.name, 120), phone: phone(b.phone), email: email(b.email), seats: Number(b.seats) }, left = w ? w.capacity - w.booked : 0;
    if (!w) errors.form = t('Buổi này không còn nhận đăng ký.', 'This session is no longer open.');
    if (s.name.length < 2) errors.name = t('Nhập tên của bạn.', 'Enter your name.');
    if (!s.phone) errors.phone = t('Nhập số điện thoại Việt Nam 10 số.', 'Enter a 10-digit Vietnamese phone number.');
    if (!s.email) errors.email = t('Nhập email để nhận lịch và xác nhận giữ chỗ.', 'Enter an email so we can send the schedule and confirmation.');
    if (w && (!Number.isInteger(s.seats) || s.seats < 1 || s.seats > left)) errors.seats = left > 0 ? t(`Nhập số chỗ từ 1 đến ${left}.`, `Enter between 1 and ${left} seats.`) : t('Buổi này đã hết chỗ.', 'This session is full.');
    if (!Object.keys(errors).length) {
      const ok = await db.tx(async q => {
        const r = await q.run('UPDATE workshops SET booked=booked+? WHERE id=? AND booked+?<=capacity', [s.seats, w.id, s.seats]);
        if (r.changes) await q.insert('signups', { workshop_id: w.id, ...s, status: 'new', created_at: now() });
        return r.changes;
      });
      if (ok) return workshops(res, { sent: { ...s, w } });
      errors.seats = t('Buổi này không đủ số chỗ bạn chọn. Giảm số chỗ hoặc chọn buổi khác.', 'Not enough seats left. Choose fewer seats or another session.');
    }
    res.status(422);
    workshops(res, { errors, old: b });
  });

  // ---------- Nguồn gốc (mã QR trên thẻ câu chuyện) ----------
  app.get('/nguon-goc', async (req, res) => {
    const code = str(req.query.ma, 30).toUpperCase();
    if (code && await db.get('SELECT id FROM origins WHERE code=? AND active=1', [code])) return res.redirect(res.locals.u('/nguon-goc/' + encodeURIComponent(code)));
    res.render('origins', { title: res.locals.t('Kiểm tra nguồn gốc', 'Check the origin'), desc: res.locals.t('Nhập mã trên thẻ câu chuyện để xem vải từ đâu và ai đã may.', 'Enter the code on your story card to see where the fabric came from and who sewed it.'), code, sample: await db.get('SELECT code FROM origins WHERE is_sample=1 AND active=1') });
  });
  app.get('/nguon-goc/:code', async (req, res, next) => {
    const o = await db.get('SELECT * FROM origins WHERE code=? AND active=1', [req.params.code.toUpperCase()]);
    if (!o) return next();
    await db.run('UPDATE origins SET scans=scans+1 WHERE id=?', [o.id]);
    const p = o.product_id && await db.get('SELECT * FROM products WHERE id=?', [o.product_id]);
    res.render('origin', { title: res.locals.t('Nguồn gốc ', 'Origin ') + o.code, o, p, noindex: Boolean(o.is_sample) });
  });

  app.get('/cham-nfc', (req, res) => res.render('nfc', { title: res.locals.t('Chạm NFC', 'Tap the NFC tag'), desc: res.locals.t('Chạm điện thoại vào món đồ để mở lời nhắn của hai người.', 'Tap a phone on the piece to open a message between two people.') }));

  app.get('/ve-manh', (req, res) => res.render('about', { title: res.locals.t('Về Mảnh', 'About Mảnh'), desc: res.locals.t('Mảnh ghép vải vụn, người may và truyện cổ.', 'Mảnh joins offcuts, makers and folk tales.') }));
  app.get('/chinh-sach', (req, res) => res.render('policy', { title: res.locals.t('Giao hàng, đổi trả, bảo mật', 'Delivery, returns, privacy') }));

  app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /quan-tri\nDisallow: /k/\nDisallow: /don-hang/\nSitemap: ${res.locals.base}/sitemap.xml\n`));
  app.get('/sitemap.xml', async (req, res) => {
    const urls = ['/', '/cua-hang', '/truyen', '/qua-doanh-nghiep', '/workshop', '/nguon-goc', '/cham-nfc', '/ve-manh', '/chinh-sach', ...TALES.map(x => '/truyen/' + x.slug), ...(await products()).map(p => '/san-pham/' + p.slug)];
    res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.flatMap(p => [p, '/en' + (p === '/' ? '' : p)]).map(p => `<url><loc>${res.locals.base}${p}</loc></url>`).join('')}</urlset>`);
  });
}
class OutOfStock extends Error {}
