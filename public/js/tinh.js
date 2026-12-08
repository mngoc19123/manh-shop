// Giỏ hàng, đặt mua, giữ chỗ workshop, báo giá, tra cứu đơn cho bản GitHub Pages (không có máy chủ Node).
// Chỉ các trang do xuat-tinh.js tạo ra mới nạp file này. Đơn được gửi tới window.NOI_NHAN_DON (Google Sheet của Mảnh).
(() => {
  const ROOT = document.currentScript.dataset.goc, M = window.MANH, en = document.documentElement.lang === 'en';
  const t = (vi, e) => en ? e : vi, vnd = n => Number(n).toLocaleString('vi-VN') + 'đ';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const page = p => `${ROOT}web${en ? '/en' : ''}${p}/index.html`, one = (s, r = document) => r.querySelector(s);
  const name = p => (en && p.en) || p.vi;
  const live = () => /^https:\/\//.test(window.NOI_NHAN_DON || '') || /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(window.NOI_NHAN_DON || '');

  // ---------- Lưu trên máy khách ----------
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const cart = () => Object.fromEntries(Object.entries(read('manh-gio')).filter(([id, q]) => M.products[id] && Number.isInteger(q) && q > 0).map(([id, q]) => [id, Math.min(q, M.max)]));
  const count = () => { const n = Object.values(cart()).reduce((a, b) => a + b, 0); document.querySelectorAll('[data-cart-count]').forEach(x => { x.textContent = n; }); };
  const setCart = c => { const ok = write('manh-gio', c); count(); return ok; };

  const buyable = p => { const now = new Date().toISOString(); return p.stock > 0 && !(p.preorder && ((p.start && now < p.start) || (p.end && now > p.end))); };
  const lines = () => Object.entries(cart()).map(([id, qty]) => { const p = M.products[id]; return { id, p, qty, ok: buyable(p) && p.stock >= qty }; });
  const totals = ls => { const subtotal = ls.reduce((a, l) => a + l.p.price * l.qty, 0), shipping = !ls.length || (M.free && subtotal >= M.free) ? 0 : M.ship; return { subtotal, shipping, total: subtotal + shipping }; };
  const sumHtml = s => `<dl><dt>${t('Tiền hàng', 'Subtotal')}</dt><dd>${vnd(s.subtotal)}</dd><dt>${t('Giao hàng', 'Delivery')}</dt><dd>${s.shipping ? vnd(s.shipping) : t('Miễn phí', 'Free')}</dd><dt class="big">${t('Tổng', 'Total')}</dt><dd class="big">${vnd(s.total)}</dd></dl>`;

  // ---------- Kiểm tra ô nhập, cùng quy tắc với src/shop.js ----------
  const phone = v => { const p = String(v || '').trim().replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0'); return /^0\d{9}$/.test(p) ? p : ''; };
  const mail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
  const day = n => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
  const E = {
    name: d => d.name.length < 2 && t('Nhập họ và tên.', 'Enter a full name.'),
    phone: d => !phone(d.phone) && t('Nhập số điện thoại Việt Nam 10 số, ví dụ 0901234567.', 'Enter a 10-digit Vietnamese phone number, e.g. 0901234567.'),
    email: d => d.email && !mail(d.email) && t('Email chưa đúng dạng ten@example.com.', 'Use the format name@example.com.'),
    province: d => !d.province && t('Nhập tỉnh hoặc thành phố.', 'Enter a province or city.'),
    address: d => d.address.length < 6 && t('Nhập số nhà, đường, phường hoặc xã.', 'Enter the house number, street and ward.'),
    company: d => !d.company && t('Nhập tên công ty, câu lạc bộ hoặc tổ chức.', 'Enter your company, club or organisation.'),
    contact: d => !d.contact && t('Nhập tên người liên hệ.', 'Enter a contact name.'),
    mail: d => !mail(d.email) && t('Nhập email để nhận báo giá.', 'Enter an email so we can send the quote.'),
    hen: d => !mail(d.email) && t('Nhập email để nhận lịch và xác nhận giữ chỗ.', 'Enter an email so we can send the schedule and confirmation.'),
    ngay: d => d.needed_by && !(d.needed_by >= day(M.lead) && d.needed_by <= day(365)) && t(`Chọn ngày cách hôm nay từ ${M.lead} ngày đến 1 năm.`, `Choose a date between ${M.lead} days and 1 year from today.`),
    qty: d => !(Number.isInteger(+d.qty) && +d.qty >= M.moq && +d.qty <= 5000) && t(`Nhập số lượng từ ${M.moq} đến 5.000 set.`, `Enter a quantity from ${M.moq} to 5,000 sets.`)
  };
  const check = (d, keys) => Object.fromEntries(keys.map(k => [({ mail: 'email', hen: 'email', ngay: 'needed_by' })[k] || k, E[k](d)]).filter(x => x[1]));
  const showErrors = (f, errors) => {
    f.querySelectorAll('.loi-tinh').forEach(x => x.remove());
    f.querySelectorAll('.field.bad').forEach(x => { x.classList.remove('bad'); const i = one('input,select,textarea', x); i.removeAttribute('aria-invalid'); if (i.dataset.mo !== undefined) i.setAttribute('aria-describedby', i.dataset.mo); });
    let first;
    for (const [k, text] of Object.entries(errors)) {
      const i = f.elements[k], p = document.createElement('p');
      p.className = 'err loi-tinh'; p.textContent = text;
      if (k === 'form' || !i) { p.className = 'err-box loi-tinh'; p.setAttribute('role', 'alert'); p.tabIndex = -1; one('button:not([type=button])', f).before(p); first ||= p; continue; }
      p.id = 'loi-' + k; i.closest('.field').classList.add('bad'); i.closest('.field').append(p);
      i.dataset.mo ??= i.getAttribute('aria-describedby') || ''; i.setAttribute('aria-describedby', `${p.id} ${i.dataset.mo}`.trim()); i.setAttribute('aria-invalid', 'true'); first ||= i;
    }
    first?.focus();
  };

  // ---------- Gửi ----------
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const newCode = c => c + new Date(Date.now() + 7 * 3600e3).toISOString().slice(2, 10).replaceAll('-', '') + [...crypto.getRandomValues(new Uint32Array(4))].map(n => ALPHA[n % ALPHA.length]).join('');
  // Kiểu text/plain để trình duyệt gửi thẳng, Google Apps Script không trả lời bước hỏi trước (CORS preflight)
  const post = async data => {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 45e3);
    try { return await (await fetch(window.NOI_NHAN_DON, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: stop.signal })).json(); } finally { clearTimeout(timer); }
  };
  const REASON = {
    het: x => { const p = M.products[x.id]; return p ? t(`${p.vi} chỉ còn ${x.con} món. Sửa lại giỏ hàng rồi đặt tiếp nhé.`, `Only ${x.con} left of ${name(p)}. Please update your cart.`) : ''; },
    cho: x => t(`Buổi này chỉ còn ${x.con} chỗ. Giảm số chỗ hoặc chọn buổi khác.`, `Only ${x.con} seats left. Choose fewer seats or another session.`),
    dong: () => t('Phần này vừa đóng, không nhận thêm nữa.', 'This has just closed.'),
    gia: () => t('Giá vừa được cập nhật. Tải lại trang để xem tổng mới rồi đặt tiếp nhé.', 'Prices have just changed. Reload the page to see the new total, then order again.')
  };
  // Mã được giữ nguyên khi bấm gửi lại, để mạng chập chờn không tạo hai đơn
  async function send(f, letter, data, done) {
    const b = one('button:not([type=button])', f), label = b.textContent;
    f.dataset.ma ||= newCode(letter);
    showErrors(f, {}); b.disabled = true; b.textContent = t('Đang gửi…', 'Sending…');
    const reset = text => { b.disabled = false; b.textContent = label; showErrors(f, { form: text }); };
    if (!live()) return done(f.dataset.ma, true);
    try {
      const r = await post({ ...data, code: f.dataset.ma, lang: en ? 'en' : 'vi' });
      if (r.ok) return done(f.dataset.ma, false);
      reset(REASON[r.loi]?.(r) || t('Thông tin chưa được nhận. Kiểm tra lại các ô rồi gửi lại nhé.', 'We could not accept this. Check the fields and try again.'));
    } catch { reset(t('Chưa gửi được, có thể do mạng. Thông tin bạn nhập vẫn còn, bấm gửi lại nhé.', 'Could not send, possibly a network problem. Your details are still here, so please try again.')); }
  }
  // Chưa nối nơi nhận đơn: không báo "đã nhận", mà để khách chép nội dung rồi nhắn cho Mảnh
  const byHand = rows => {
    const text = rows.filter(Boolean).join('\n'), { facebook: fb, email: to, phone: tel } = M.lien, chep = `data-chep="${esc(text)}"`;
    return `<p>${fb ? t('Bấm nút bên dưới: nội dung được chép sẵn và trang Facebook của Mảnh mở ra. Bạn chọn Nhắn tin, dán vào rồi gửi để được xác nhận.', 'Press the button below. Your details are copied and our Facebook page opens. Choose Message, paste and send so we can confirm.') : t('Bấm nút để chép nội dung, rồi nhắn cho Mảnh để được xác nhận.', 'Copy the details, then message them to Mảnh so we can confirm.')}</p><pre class="noi-dung">${esc(text)}</pre>
      <div class="btns nhan">${fb ? `<a class="btn" href="${esc(fb)}" target="_blank" rel="noopener" ${chep}>${t('Chép và nhắn Mảnh ngay', 'Copy and message Mảnh')}</a>` : ''}${to ? `<a class="btn btn-2" href="mailto:${esc(to)}?subject=${encodeURIComponent(rows[0])}&amp;body=${encodeURIComponent(text)}">${t('Gửi qua email', 'Send by email')}</a>` : ''}${tel ? `<a class="btn btn-2" href="tel:${esc(tel)}">${t('Gọi', 'Call')} ${esc(tel)}</a>` : ''}<button type="button" class="${fb ? 'link' : 'btn'}" ${chep}>${t('Chỉ chép nội dung', 'Just copy the details')}</button></div>`;
  };
  const chat = () => M.lien.facebook ? `<p><a class="btn btn-2" href="${esc(M.lien.facebook)}" target="_blank" rel="noopener">${t('Nhắn Mảnh ngay', 'Message Mảnh')}</a></p>` : '';
  document.addEventListener('click', async e => {
    const b = e.target.closest?.('[data-chep]'); if (!b) return;
    // Chép ngay lập tức (trước khi link mở tab mới); không được thì thử cách của trình duyệt mới
    const x = document.createElement('textarea'); x.value = b.dataset.chep; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select();
    let ok = document.execCommand('copy'); x.remove(); b.focus({ preventScroll: true });
    if (!ok) try { await navigator.clipboard.writeText(b.dataset.chep); ok = true; } catch { }
    say(ok ? t('Đã chép. Dán vào tin nhắn gửi Mảnh nhé.', 'Copied. Paste it into a message to Mảnh.') : t('Trình duyệt không cho chép. Bạn chụp màn hình gửi Mảnh nhé.', 'Your browser blocked copying. Please send Mảnh a screenshot.'));
  });

  const ACT = {
    them(f, d) {
      const p = M.products[d.id], c = cart();
      if (!p || !buyable(p)) return say(t('Món này vừa hết hoặc đã đóng đặt trước.', 'This item has just sold out or its pre-order has closed.'));
      const want = (c[d.id] || 0) + Math.max(1, Math.floor(+d.qty) || 1), qty = Math.min(want, M.max, p.stock);
      if (!setCart({ ...c, [d.id]: qty })) return say(t('Trình duyệt đang chặn lưu dữ liệu nên chưa thêm được vào giỏ.', 'Your browser is blocking storage, so the cart cannot be saved.'));
      dispatchEvent(new Event('da-them'));
      say(qty < want ? t(`Giỏ đang có tối đa ${qty} món này.`, `Your cart now holds the maximum of ${qty}.`) : t('Đã thêm vào giỏ.', 'Added to your cart.'), true);
    },
    'dat-hang'(f, d) {
      const errors = check(d, ['name', 'phone', 'email', 'province', 'address']), ls = lines();
      if (!ls.length || ls.some(l => !l.ok)) return location.assign(page('/gio-hang'));
      if (Object.keys(errors).length) return showErrors(f, errors);
      d.phone = phone(d.phone);
      const sum = totals(ls);
      send(f, 'M', { loai: 'don-hang', ...d, items: Object.fromEntries(ls.map(l => [l.id, l.qty])), total: sum.total }, (code, thu) => {
        write('manh-don', { ...read('manh-don'), [code]: { ...d, ...sum, code, thu, status: 'new', pre: ls.some(l => l.p.preorder), items: ls.map(l => ({ id: l.id, vi: l.p.vi, en: l.p.en, price: l.p.price, qty: l.qty })) } });
        setCart({}); location.assign(page('/don-hang') + '?ma=' + code);
      });
    },
    workshop(f, d) {
      const errors = check(d, ['name', 'phone', 'hen']), w = M.workshops[d.workshop_id];
      if (Object.keys(errors).length) return showErrors(f, errors);
      if (!w || w.at < new Date().toISOString()) return showErrors(f, { form: REASON.dong() });
      if (!(Number.isInteger(+d.seats) && +d.seats >= 1 && +d.seats <= w.cho)) return showErrors(f, { seats: t(`Nhập số chỗ từ 1 đến ${w.cho}.`, `Enter between 1 and ${w.cho} seats.`) });
      send(f, 'W', { loai: 'workshop', ...d, phone: phone(d.phone) }, (code, thu) => {
        const box = document.createElement('div'), what = `${esc(d.seats)} ${t('chỗ', 'seat(s)')}, ${esc(f.elements.workshop_id.selectedOptions[0].text.replace(' · ', ', '))}.`;
        box.className = 'sum'; box.tabIndex = -1;
        box.innerHTML = thu ? `<h2>${t('Còn một bước nữa', 'One more step')}</h2><p>${what}</p>` + byHand([`${t('Giữ chỗ workshop', 'Workshop booking')} ${code}`, `${f.elements.workshop_id.selectedOptions[0].text}`, `${d.seats} ${t('chỗ', 'seat(s)')}`, `${d.name}, ${phone(d.phone)}`, d.email])
          : `<h2>${t('Đã giữ chỗ cho bạn', 'Your seats are held')}</h2><p>${t('Mã', 'Code')} <b class="code">${code}</b></p><p>${what} ${t('Mảnh sẽ gửi email xác nhận kèm ngày giờ, địa điểm, chủ đề và hoạt động. Bạn trả tiền tại buổi học.', 'We will email you a confirmation with the date, place, theme and activities. You pay at the session.')}</p>${chat()}`;
        f.replaceWith(box); box.focus();
      });
    },
    'bao-gia'(f, d) {
      const errors = check(d, ['qty', 'ngay', 'company', 'contact', 'mail', 'phone']);
      if (Object.keys(errors).length) return showErrors(f, errors);
      send(f, 'B', { loai: 'bao-gia', ...d, phone: phone(d.phone) }, (code, thu) => {
        const box = document.createElement('div'); box.className = 'narrow'; box.tabIndex = -1;
        box.innerHTML = `<h2>${thu ? t('Còn một bước nữa', 'One more step') : t('Đã nhận yêu cầu ', 'We have your request ') + code}</h2>${thu ? byHand([`${t('Yêu cầu báo giá', 'Quote request')} ${code}`, `${+d.qty} set, ${t('hộp', 'box')} ${name(M.packs[d.pack])}, ${M.kinds[d.kind][en ? 1 : 0]}`, d.needed_by && `${t('Cần trước', 'Needed by')} ${d.needed_by.split('-').reverse().join('/')}`, d.company, `${d.contact}, ${phone(d.phone)}, ${d.email}`, d.message]) : `<p class="lead">${t(`Mảnh sẽ liên hệ ${esc(d.contact)} qua ${esc(d.email)} trong 2 ngày làm việc.`, `We will write to ${esc(d.contact)} at ${esc(d.email)} within 2 working days.`)}</p>${chat()}`}<p>${+d.qty} set, ${t('ước tính', 'estimated at')} <b>${vnd(d.qty * M.packs[d.pack].price)}</b>. ${t('Giá chính thức nằm trong báo giá.', 'The final price will be in your quote.')}</p>`;
        const top = f.closest('section'); f.previousElementSibling?.remove(); f.replaceWith(box); box.focus({ preventScroll: true }); top.scrollIntoView();
      });
    },
    async 'tra-cuu'(f, d) {
      const code = d.code.toUpperCase().replace(/\s/g, ''), tel = phone(d.phone), mine = read('manh-don')[code], own = mine?.phone === tel ? mine : null;
      const none = { code: t('Không có đơn nào khớp mã và số điện thoại này. Kiểm tra lại từng ký tự nhé.', 'No order matches this code and phone number. Check each character and try again.') };
      if (own && (own.thu || !live())) return showOrder(own);
      if (!live()) return showErrors(f, none);
      const b = one('button', f); b.disabled = true;
      try {
        const r = await post({ loai: 'tra-cuu', code, phone: tel });
        if (r.ok) showOrder({ ...own, ...r.don, phone: tel }); else showErrors(f, none);
      } catch { showErrors(f, { form: t('Chưa tra được, có thể do mạng. Thử lại sau ít phút nhé.', 'Could not look this up. Please try again in a few minutes.') }); }
      b.disabled = false;
    },
    async 'nguon-goc'(f, d) {
      const code = d.ma.toUpperCase().trim(), url = page('/nguon-goc/' + encodeURIComponent(code));
      let r; try { r = await fetch(url); } catch { }
      if (r?.ok) return location.assign(url);
      f.parentNode.querySelectorAll('.loi-tinh').forEach(x => x.remove());
      const p = document.createElement('p'); p.className = 'err loi-tinh'; p.setAttribute('role', 'alert');
      p.textContent = r ? t(`Không tìm thấy mã ${code}. Kiểm tra lại từng ký tự trên thẻ.`, `We could not find ${code}. Check each character on the card.`) : t('Chưa tra được, có thể do mạng. Thử lại nhé.', 'Could not look this up. Please try again.');
      f.after(p);
    }
  };
  // Bắt ở document (capture) nên chạy trước các xử lý gửi form của site.js
  document.addEventListener('submit', e => {
    const f = e.target, act = ACT[f.dataset.gui]; if (!act) return;
    e.preventDefault(); e.stopPropagation();
    act(f, Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()])));
  }, true);

  // ---------- Trang giỏ hàng ----------
  const cartBox = one('[data-gio]'), emptyCart = cartBox?.innerHTML;
  function drawCart() {
    const ls = lines(), title = `<h1>${t('Giỏ hàng', 'Cart')}</h1>`;
    if (!ls.length) { cartBox.innerHTML = emptyCart; return; }
    cartBox.innerHTML = title + `<div class="two"><ul class="panel lines">${ls.map(({ id, p, qty, ok }) => `<li class="${ok ? '' : 'bad'}"><img src="${ROOT}${esc(p.img)}" width="110" height="110" alt=""><div><a href="${page('/san-pham/' + p.slug)}"><b>${esc(name(p))}</b></a><span>${vnd(p.price)}${p.preorder ? ' · ' + t('đặt trước', 'pre-order') : ''}</span>${ok ? '' : `<p class="err">${buyable(p) ? t(`Chỉ còn ${p.stock} món. Giảm số lượng để đặt tiếp.`, `Only ${p.stock} left. Lower the quantity to continue.`) : t('Món này không còn đặt được. Xóa khỏi giỏ để đặt tiếp.', 'This item can no longer be ordered. Remove it to continue.')}</p>`}</div>
      <label class="qty"><span class="sr">${t('Số lượng', 'Quantity')} ${esc(name(p))}</span><select data-sua="${id}">${Array.from({ length: Math.max(qty, Math.min(M.max, p.stock)) }, (_, i) => `<option${i + 1 === qty ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>
      <button type="button" class="link" data-xoa="${id}" aria-label="${t('Xóa ', 'Remove ') + esc(name(p))}">${t('Xóa', 'Remove')}</button></li>`).join('')}</ul>
      <aside class="sum">${sumHtml(totals(ls))}${ls.some(l => !l.ok) ? `<p class="err">${t('Sửa món được đánh dấu trước khi đặt hàng.', 'Fix the marked item before checking out.')}</p>` : `<a class="btn wide" href="${page('/dat-hang')}">${t('Đặt hàng', 'Check out')}</a>`}<p class="hint">${t('Trả tiền khi nhận hàng.', 'Pay on delivery.')}</p></aside></div>`;
  }
  if (cartBox) {
    drawCart();
    const set = (id, q) => { const c = cart(); if (q) c[id] = q; else delete c[id]; setCart(c); drawCart(); (one(`[data-sua="${id}"]`) || one('[data-sua], .btn', cartBox))?.focus(); };
    cartBox.addEventListener('change', e => { if (e.target.dataset.sua) set(e.target.dataset.sua, +e.target.value); });
    cartBox.addEventListener('click', e => { if (e.target.dataset.xoa) set(e.target.dataset.xoa, 0); });
  }

  // ---------- Trang đặt hàng ----------
  const summary = one('[data-tom-tat]');
  if (summary) {
    const ls = lines();
    if (!ls.length || ls.some(l => !l.ok)) location.replace(page('/gio-hang'));
    else summary.innerHTML = `<ul class="mini">${ls.map(({ p, qty }) => `<li><img src="${ROOT}${esc(p.img)}" width="56" height="56" alt=""><span>${esc(name(p))} × ${qty}</span><b>${vnd(p.price * qty)}</b></li>`).join('')}</ul>${sumHtml(totals(ls))}${ls.some(l => l.p.preorder) ? `<p class="note">${t('Giỏ có hàng đặt trước nên cả đơn sẽ giao cùng lúc, sau khi món đặt trước may xong.', 'Your cart has a pre-order item, so everything ships together once it has been sewn.')}</p>` : ''}`;
  }

  // ---------- Xem đơn ----------
  function showOrder(o) {
    const steps = ['new', 'confirmed', 'making', 'shipping', 'done'], at = steps.indexOf(o.status), main = one('main');
    main.innerHTML = `<section class="wrap pad-s order"><h1 tabindex="-1">${o.thu ? t('Còn một bước nữa', 'One more step') : o.status === 'new' ? t('Mảnh đã nhận đơn của bạn', 'We have your order') : t('Đơn hàng của bạn', 'Your order')}</h1><p class="lead">${t('Mã đơn', 'Order code')} <b class="code">${esc(o.code)}</b></p>
      ${o.thu ? byHand([`${t('Đơn hàng', 'Order')} ${o.code}`, ...o.items.map(i => `${name(i)} × ${i.qty}`), `${t('Tổng', 'Total')} ${vnd(o.total)}`, `${o.name}, ${o.phone}`, `${o.address}, ${o.province}`, o.email, o.note]) : `${o.status === 'new' ? `<p>${t('Mảnh sẽ gọi số', 'We will call')} <b>${esc(o.phone)}</b> ${o.pre ? t('để xác nhận trước khi cắt vải.', 'to confirm before we cut the fabric.') : t('để xác nhận trước khi gửi hàng.', 'to confirm before we ship.')} ${t('Giữ lại mã đơn để tra cứu sau nhé.', 'Keep the order code so you can track it later.')}</p>${chat()}` : ''}
      ${o.status === 'cancelled' ? `<p class="note"><b>${t('Đơn này đã hủy.', 'This order was cancelled.')}</b></p>` : `<ol class="steps">${steps.map((s, i) => `<li class="${i < at ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}>${M.status[s][en ? 1 : 0]}</li>`).join('')}</ol>`}`}
      <div class="two"><div class="panel"><ul class="mini">${o.items.map(i => `<li><span>${esc(name(i))} × ${+i.qty}</span><b>${vnd(i.price * i.qty)}</b></li>`).join('')}</ul>${sumHtml(o)}</div><aside class="sum"><p>${t('Trả tiền khi nhận hàng.', 'Pay on delivery.')}${o.address ? ` ${t('Giao tới:', 'Shipping to:')} ${esc(o.name)}, ${esc(o.address)}, ${esc(o.province)}` : ''}</p><a class="btn" href="${page('/cua-hang')}">${t('Xem thêm sản phẩm', 'Keep browsing')}</a></aside></div></section>`;
    scrollTo(0, 0); one('h1', main).focus({ preventScroll: true });
  }
  const track = one('[data-gui="tra-cuu"]');
  if (track) {
    const code = new URLSearchParams(location.search).get('ma'), o = code && read('manh-don')[code];
    if (o) {
      showOrder(o);
      if (!o.thu && live()) post({ loai: 'tra-cuu', code: o.code, phone: o.phone }).then(r => { if (r.ok && r.don.status !== o.status) showOrder({ ...o, ...r.don }); }).catch(() => { });
    }
  }

  // ---------- Workshop: bỏ buổi đã qua, cập nhật số chỗ còn ----------
  const book = one('[data-gui="workshop"]');
  if (book) {
    const sel = book.elements.workshop_id, seats = () => {
      for (const [id, w] of Object.entries(M.workshops)) {
        const past = w.at < new Date().toISOString(), tag = one(`[data-con="${id}"]`), opt = [...sel.options].find(o => o.value === id);
        if (tag) tag.textContent = past ? t('đã diễn ra', 'finished') : w.cho > 0 ? t(`còn ${w.cho} chỗ`, `${w.cho} seats left`) : t('hết chỗ', 'full');
        if (opt && (past || w.cho <= 0)) opt.remove();
      }
      const w = M.workshops[sel.value]; if (w) book.elements.seats.max = w.cho;
      if (!sel.options.length) book.outerHTML = `<p class="note">${t('Hiện chưa có buổi nào còn chỗ. Lịch mới sẽ hiện ở đây.', 'No sessions have seats right now. New dates will appear here.')}</p>`;
    };
    seats(); sel.addEventListener('change', seats);
    if (live()) fetch(window.NOI_NHAN_DON).then(r => r.json()).then(r => { for (const [id, n] of Object.entries(r.cho || {})) if (M.workshops[id]) M.workshops[id].cho = Math.max(0, M.workshops[id].cho - n); if (book.isConnected) seats(); }).catch(() => { });
  }

  count();
  addEventListener('storage', e => { if (e.key === 'manh-gio') { count(); if (cartBox) drawCart(); } });
  addEventListener('pageshow', e => { if (e.persisted) { count(); if (cartBox) drawCart(); if (summary && !lines().length) location.replace(page('/gio-hang')); } });
})();
