import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { fileURLToPath } from 'node:url';
import { statSync } from 'node:fs';
import { TALES, tale } from './tales.js';
import * as U from './util.js';
import { shopRoutes } from './shop.js';
import { tagRoutes } from './tag.js';
import { adminRoutes } from './admin.js';
import { tranh } from './tranh.js';

const path = p => fileURLToPath(new URL('../' + p, import.meta.url));
const prod = process.env.NODE_ENV === 'production';

export function createApp(db) {
  const app = express();
  const version = Math.max(...['css/site.css', 'js/site.js', 'css/admin.css', 'css/nen-lua.css', 'css/dong.css', 'js/dong.js', 'logo.svg'].map(f => +statSync(path('public/' + f)).mtime)).toString(36);
  app.set('view engine', 'ejs').set('views', path('views')).set('trust proxy', 1).disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: { directives: { 'default-src': ["'self'"], 'script-src': ["'self'"], 'style-src': ["'self'", "'unsafe-inline'"], 'img-src': ["'self'", 'data:', 'blob:'], 'media-src': ["'self'", 'blob:'], 'font-src': ["'self'"], 'upgrade-insecure-requests': prod ? [] : null } },
    strictTransportSecurity: prod ? undefined : false
  }));
  app.use(compression());
  app.use('/fonts', express.static(path('public/fonts'), { maxAge: '1y', immutable: true }));
  app.use(express.static(path('public'), { maxAge: prod ? '7d' : 0 }));
  app.use(express.urlencoded({ extended: false, limit: '60kb' }));

  // Chặn form gửi từ trang web khác
  app.use((req, res, next) => {
    const site = req.get('sec-fetch-site');
    if (req.method === 'POST' && site && site !== 'same-origin' && site !== 'none') return res.sendStatus(403);
    next();
  });

  // /en/... là bản tiếng Anh của cùng một đường dẫn
  app.use(async (req, res, next) => {
    const en = /^\/en(?=\/|\?|$)/.test(req.url);
    if (en) req.url = req.url.slice(3).replace(/^(?!\/)/, '/');
    const lang = en ? 'en' : 'vi', here = req.url;
    req.lang = lang;
    req.cart = readCart(req);
    req.settings = Object.fromEntries((await db.all('SELECT name, value FROM settings')).map(r => [r.name, r.value]));
    const base = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    Object.assign(res.locals, {
      lang, TALES, tale, version, base, here, S: req.settings, U, vnd: U.vnd, errors: {}, old: {}, title: '', desc: '', noindex: false, image: '/art/og.webp', bodyClass: '',
      t: (vi, e) => en ? e : vi,
      L: (o, k) => (en && o[k + '_en']) || o[k + '_vi'] || '',
      u: p => en ? '/en' + (p === '/' ? '' : p) : p,
      alt: en ? here : '/en' + (here === '/' ? '' : here),
      date: (d, time) => U.fmtDate(d, lang, time),
      img: p => { const id = (p.images || '').split(',')[0]; return id ? `/media/${id}` : `/art/${p.art || 'emblem-' + p.tale}.webp`; },
      tranh, state: U.productState,
      // Tên món xuống dòng theo cụm: "Cặp thẻ hành lý" / "Vàng Anh", không cắt giữa từ ghép
      ten: p => { const n = res.locals.L(p, 'name'), m = !en && /^(\S+(?: [\p{Ll}\d]\S*)*) (\p{Lu}.*)$/u.exec(n), e = x => x.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); return m ? `<m-cum>${e(m[1])}</m-cum> <m-cum>${e(m[2])}</m-cum>` : e(n); },
      dich: x => en ? `<small class="dich">${x.sub}</small>` : '',
      cartCount: Object.values(req.cart).reduce((a, b) => a + b, 0)
    });
    next();
  });

  app.get('/media/:id', async (req, res) => U.sendMedia(res, await db.get('SELECT mime, data FROM media WHERE id=? AND is_private=0', [U.int(req.params.id, 0, 2e9)]), 'public, max-age=2592000, immutable'));
  adminRoutes(app, db);
  tagRoutes(app, db);
  shopRoutes(app, db);

  app.use((req, res) => res.status(404).render('message', { title: res.locals.t('Không tìm thấy trang', 'Page not found'), heading: res.locals.t('Mảnh này bị lạc mất rồi', 'This piece has gone missing'), text: res.locals.t('Đường dẫn không đúng hoặc trang đã được gỡ.', 'The link is wrong, or the page has been taken down.'), noindex: true }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const big = err.code === 'LIMIT_FILE_SIZE', status = big ? 413 : err.status || 500, t = res.locals.t || (v => v);
    if (status >= 500) console.error(err);
    if (!res.locals.t) return res.status(status).type('text').send('Lỗi máy chủ. Vui lòng thử lại.');
    res.status(status).render('message', { title: t('Có lỗi', 'Something went wrong'), heading: big ? t('File quá lớn', 'That file is too large') : t('Trang gặp lỗi', 'This page hit an error'), text: big ? t('Mỗi file tối đa 5 MB. Quay lại và chọn file nhỏ hơn.', 'Each file can be up to 5 MB. Go back and choose a smaller one.') : t('Vui lòng tải lại trang. Nếu vẫn lỗi, nhắn cho Mảnh nhé.', 'Please reload. If it keeps happening, send us a message.'), noindex: true });
  });
  return app;
}

// Giỏ hàng nằm trong cookie: "12:1,5:2" (mã sản phẩm : số lượng)
function readCart(req) {
  const out = {};
  for (const part of (U.cookies(req).gio || '').split(',').slice(0, 30)) { const m = /^(\d{1,9}):(\d{1,2})$/.exec(part); if (m && +m[2]) out[m[1]] = +m[2]; }
  return out;
}
export const writeCart = (res, cart) => res.cookie('gio', Object.entries(cart).filter(([, q]) => q > 0).map(e => e.join(':')).join(','), { maxAge: 30 * 86400e3, sameSite: 'lax', httpOnly: true, secure: prod, encode: String });
