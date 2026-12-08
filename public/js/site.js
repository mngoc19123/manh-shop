const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Đếm ngược đợt đặt trước
for (const el of $$('[data-countdown]')) {
  const end = +new Date(el.dataset.countdown), units = el.dataset.units.split(',');
  const tick = () => {
    const s = Math.floor((end - Date.now()) / 1000);
    if (s <= 0) { clearInterval(timer); location.reload(); return; }
    el.innerHTML = [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].map((n, i) => `<span><b>${Math.floor(n)}</b>${units[i]}</span>`).join('');
  };
  const timer = end > Date.now() ? setInterval(tick, 1000) : 0;
  if (timer) tick();
}

// Dải vải tách đôi khi cuộn tới
const split = document.querySelector('[data-split]');
if (split) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { split.classList.add('cut'); o.disconnect(); } }), { threshold: .9 }).observe(split);

// Băng chuyền sáu truyện trên màn rộng; điện thoại thì vuốt ngang như thường
const deck = document.querySelector('[data-deck]');
if (deck) {
  const li = [...deck.children], n = li.length, nav = document.querySelector('[data-deck-nav]'), wide = matchMedia('(min-width: 900px)');
  let cur = 0;
  const off = i => (i - cur + n + Math.floor(n / 2)) % n - Math.floor(n / 2);
  const draw = () => li.forEach((x, i) => { x.dataset.d = off(i); });
  const mode = () => { deck.classList.toggle('deck-on', wide.matches); };
  nav.hidden = false;
  nav.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    if (wide.matches) { cur = (cur + +b.dataset.go + n) % n; draw(); } else deck.scrollBy({ left: b.dataset.go * li[0].offsetWidth, behavior: 'smooth' });
  });
  // Bấm ô bên cạnh thì đưa ô đó vào giữa, bấm ô giữa thì mở truyện
  li.forEach((x, i) => x.addEventListener('click', e => { if (e.detail && wide.matches && i !== cur) { e.preventDefault(); cur = i; draw(); } }));
  wide.addEventListener('change', mode); draw(); mode();
}

// Thêm vào giỏ không tải lại trang; nếu lỗi mạng thì gửi form như bình thường
const toast = document.querySelector('[data-toast]');
let hide;
const say = (text, link) => {
  toast.textContent = text;
  if (link) { const a = document.createElement('a'); a.href = toast.dataset.href; a.textContent = toast.dataset.view; toast.append(a); }
  toast.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => toast.classList.remove('on'), 6000);
};
for (const f of $$('[data-add]')) f.addEventListener('submit', async e => {
  e.preventDefault();
  const b = f.querySelector('button'); b.disabled = true;
  try {
    const r = await fetch(f.action, { method: 'POST', body: new URLSearchParams(new FormData(f)), headers: { Accept: 'application/json' } }), d = await r.json();
    if (r.ok) dispatchEvent(new Event('da-them'));
    if (r.ok) $$('[data-cart-count]').forEach(x => { x.textContent = d.count; });
    say(d.text || d.error, r.ok);
  } catch { f.submit(); }
  b.disabled = false;
});

for (const f of $$('[data-autosubmit]')) f.addEventListener('change', () => f.submit());
for (const f of $$('[data-once]')) f.addEventListener('submit', () => { const b = f.querySelector('button:not([type=button])'); setTimeout(() => { b.disabled = true; }); });
addEventListener('pageshow', e => { if (e.persisted) $$('[data-once] button').forEach(b => { b.disabled = false; }); });
document.querySelector('[data-focus]')?.focus();
for (const b of $$('[data-thumb]')) b.addEventListener('click', () => { document.querySelector('[data-main]').src = b.dataset.thumb; });
addEventListener('click', e => { for (const d of $$('.menu[open]')) if (!d.contains(e.target)) d.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape') for (const d of $$('.menu[open]')) { d.open = false; d.firstElementChild.focus(); } });

// Ước tính giá quà doanh nghiệp
const est = document.querySelector('[data-estimate]');
if (est) {
  const run = () => {
    const total = Math.max(0, Math.floor(est.qty.value) || 0) * est.querySelector('[name=pack]:checked').dataset.price, f = n => n.toLocaleString('vi-VN') + 'đ';
    est.querySelector('[data-total]').textContent = f(total); est.querySelector('[data-deposit]').textContent = f(total / 2);
  };
  est.addEventListener('input', run); run();
}

// Thu nhỏ ảnh trước khi gửi (nhanh hơn và bỏ luôn vị trí GPS trong ảnh)
const swap = (input, files) => { const dt = new DataTransfer(); files.forEach(x => dt.items.add(x)); input.files = dt.files; };
for (const input of $$('[data-shrink]')) input.addEventListener('change', async () => {
  const btn = input.form.querySelector('button:not([type=button])'); btn.disabled = true;
  const out = await Promise.all([...input.files].map(async file => {
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      return new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .86))], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
    } catch { return file; }
  }));
  swap(input, out); btn.disabled = false;
});

// Ghi âm ngay trên trang lời nhắn
const rec = document.querySelector('[data-rec]');
if (rec && navigator.mediaDevices && window.MediaRecorder) {
  rec.hidden = false;
  const label = rec.textContent, msg = document.querySelector('[data-rec-msg]'), play = document.querySelector('[data-preview]'), input = document.getElementById('audio');
  let m, timer;
  rec.addEventListener('click', async () => {
    if (m?.state === 'recording') return m.stop();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { msg.textContent = rec.dataset.denied; return; }
    const parts = []; m = new MediaRecorder(stream);
    m.ondataavailable = e => parts.push(e.data);
    m.onstop = () => {
      clearInterval(timer); stream.getTracks().forEach(t => t.stop()); rec.textContent = label; msg.textContent = '';
      const type = m.mimeType.split(';')[0], file = new File(parts, 'ghi-am.' + (type.split('/')[1] || 'webm'), { type });
      swap(input, [file]); play.src = URL.createObjectURL(file); play.hidden = false;
    };
    m.start(); rec.textContent = rec.dataset.stop;
    let s = 0; timer = setInterval(() => { msg.textContent = `${++s}/60`; if (s >= 60) m.stop(); }, 1000);
  });
}

for (const b of $$('[data-confirm]')) b.addEventListener('click', e => { if (!confirm(b.dataset.confirm)) e.preventDefault(); });

// Ngày nhận quà: bấm là mở lịch, không gõ tay; giới hạn tính theo hôm nay (bản tĩnh được xuất từ trước)
for (const i of $$('input[data-lead]')) {
  const day = n => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10), open = () => { try { i.showPicker(); } catch { } };
  i.min = day(+i.dataset.lead); i.max = day(365);
  if (!i.showPicker) continue;
  i.addEventListener('click', open);
  i.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key.startsWith('Arrow')) { e.preventDefault(); open(); } else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); i.value = ''; } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) e.preventDefault(); });
}

// Đọc mã QR từ ảnh ngay trên máy khách, ảnh không gửi đi đâu. Thư viện jsQR (Apache 2.0) chỉ tải khi cần
const qr = document.querySelector('[data-qr]');
if (qr) {
  const base = document.querySelector('script[src*="js/site.js"]').src, input = qr.querySelector('input'), out = qr.querySelector('[role=status]'), form = document.querySelector('#ma').form;
  const lib = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('jsqr.js', base); s.onload = ok; s.onerror = no; document.head.append(s); });
  const scan = async file => {
    if (!file) return;
    out.className = 'hint'; out.textContent = qr.dataset.doc;
    const fail = text => { out.className = 'err'; out.textContent = text; };
    try {
      await lib();
      const pic = await createImageBitmap(file), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      let hit;
      for (const size of [1000, 1800, 500]) { // ảnh chụp to nhỏ khác nhau nên thử vài cỡ
        const k = Math.min(1, size / Math.max(pic.width, pic.height)), m = 20;
        c.width = Math.round(pic.width * k) + 2 * m; c.height = Math.round(pic.height * k) + 2 * m;
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, m, m, c.width - 2 * m, c.height - 2 * m);
        hit = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        if (hit) break;
      }
      if (!hit) return fail(qr.dataset.hong);
      const text = hit.data.trim(), code = /nguon-goc\/([\w%-]+)/.exec(text)?.[1] || (/^[\w-]{3,30}$/.test(text) ? text : '');
      if (!code) return fail(qr.dataset.la);
      out.textContent = ''; form.elements.ma.value = decodeURIComponent(code).toUpperCase(); form.requestSubmit();
    } catch { fail(qr.dataset.hong); }
  };
  input.addEventListener('change', () => { scan(input.files[0]); input.value = ''; });
  for (const n of ['dragover', 'dragleave', 'drop']) qr.addEventListener(n, e => { e.preventDefault(); qr.classList.toggle('keo', n === 'dragover'); if (n === 'drop') scan(e.dataTransfer.files[0]); });
}

// Trang NFC: điện thoại áp vào thẻ, lời nhắn ví dụ mở ra
const tap = document.querySelector('[data-cham]');
if (tap) tap.addEventListener('click', () => {
  const box = document.querySelector('[data-nfc]'), wait = box.querySelector('.may-cho'), letter = box.querySelector('.may-thu');
  wait.hidden = false; letter.hidden = true; box.classList.remove('cham'); void box.offsetWidth; box.classList.add('cham'); tap.disabled = true;
  if (innerWidth < 860) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  setTimeout(() => { wait.hidden = true; letter.hidden = false; navigator.vibrate?.(60); tap.disabled = false; tap.textContent = tap.dataset.lai; }, 1300);
});
