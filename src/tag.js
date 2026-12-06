// Trang lời nhắn riêng của twin set. Thẻ NFC mở /k/<mã ngẫu nhiên>; sửa nội dung cần mã bí mật trên thẻ giấy.
import rateLimit from 'express-rate-limit';
import { now, str, sign, safeEq, checkPin, cookies, upload, saveMedia, sendMedia } from './util.js';

export function tagRoutes(app, db) {
  const cookieName = tag => 'k' + tag.id, pass = tag => sign(`tag${tag.id}${tag.pin_hash}`);
  const canEdit = (req, tag) => safeEq(cookies(req)[cookieName(tag)] || '', pass(tag));
  const load = async (req, res, next) => {
    res.set({ 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
    req.tag = await db.get('SELECT * FROM tags WHERE code=?', [req.params.code]);
    next(req.tag ? undefined : 'route');
  };
  const view = async (req, res, x = {}) => {
    const o = req.tag.origin_id && await db.get('SELECT code FROM origins WHERE id=? AND active=1', [req.tag.origin_id]);
    res.render('tag', { title: res.locals.t('Lời nhắn riêng', 'A private message'), k: req.tag, origin: o, edit: false, noindex: true, ...x });
  };
  const tries = rateLimit({ windowMs: 15 * 60e3, limit: 8, skipSuccessfulRequests: true, keyGenerator: req => 'tag' + req.params.code, message: 'Nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút. / Too many attempts. Try again in 15 minutes.' });

  app.get('/k/:code', load, (req, res) => view(req, res));
  app.get('/k/:code/sua', load, (req, res) => canEdit(req, req.tag) ? view(req, res, { edit: true }) : res.redirect(303, res.locals.u('/k/' + req.tag.code) + '#mo'));
  app.post('/k/:code/mo', load, tries, (req, res) => {
    if (!checkPin(str(req.body.pin, 20).toUpperCase().replace(/[\s-]/g, ''), req.tag.pin_hash)) { res.status(403); return view(req, res, { errors: { pin: res.locals.t('Mã chưa đúng. Mã gồm 8 ký tự, in trên thẻ giấy trong hộp.', 'That code is not right. It has 8 characters and is printed on the card in the box.') } }); }
    res.cookie(cookieName(req.tag), pass(req.tag), { maxAge: 3600e3, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    res.redirect(303, res.locals.u(`/k/${req.tag.code}/sua`));
  });
  app.post('/k/:code/sua', load, (req, res, next) => canEdit(req, req.tag) ? next() : res.redirect(303, res.locals.u('/k/' + req.tag.code) + '#mo'),
    upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), async (req, res) => {
      const k = req.tag, b = req.body, { t, u } = res.locals, errors = {};
      const row = { from_name: str(b.from_name, 80), to_name: str(b.to_name, 80), message: str(b.message, 2000), claimed_at: k.claimed_at || now(), pin: null };
      const drop = [];
      for (const kind of ['photo', 'audio']) {
        const file = req.files?.[kind]?.[0], col = kind + '_id';
        if (file?.size) {
          const id = await saveMedia(db, file, kind === 'audio' ? 'audio' : 'image', 1);
          if (!id) { errors[kind] = kind === 'audio' ? t('Không đọc được file ghi âm. Dùng MP3, M4A, WAV hoặc OGG.', 'We could not read that recording. Use MP3, M4A, WAV or OGG.') : t('Không đọc được ảnh. Dùng JPG, PNG hoặc WebP.', 'We could not read that image. Use JPG, PNG or WebP.'); continue; }
          row[col] = id; if (k[col]) drop.push(k[col]);
        } else if (b['del_' + kind] && k[col]) { row[col] = null; drop.push(k[col]); }
      }
      await db.update('tags', k.id, row);
      for (const id of drop) await db.run('DELETE FROM media WHERE id=? AND is_private=1', [id]);
      if (Object.keys(errors).length) { req.tag = { ...k, ...row }; res.status(422); return view(req, res, { edit: true, errors }); }
      res.redirect(303, u('/k/' + k.code));
    });
  app.get('/k/:code/:kind', load, async (req, res, next) => {
    const id = req.params.kind === 'anh' ? req.tag.photo_id : req.params.kind === 'ghi-am' ? req.tag.audio_id : null;
    if (!id) return next();
    sendMedia(res, await db.get('SELECT mime, data FROM media WHERE id=?', [id]), 'private, no-store');
  });
}
