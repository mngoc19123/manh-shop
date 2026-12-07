// Chuyển động của trang khách. Không có file này thì trang vẫn hiện đủ, chỉ đứng yên.
(() => {
  const here = document.currentScript.src;
  const root = document.documentElement, all = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches || root.classList.contains('tinh');
  const store = { get: () => { try { return localStorage.getItem('tinh'); } catch { return null; } }, set: v => { try { localStorage.setItem('tinh', v); } catch { } } };
  if (store.get() === '1') root.classList.add('tinh');

  // Nút tắt, bật ở cuối trang
  const btn = document.querySelector('[data-dong]');
  if (btn && !calm.matches) {
    const label = () => { btn.textContent = root.classList.contains('tinh') ? btn.dataset.bat : btn.dataset.tat; };
    btn.hidden = false; label();
    btn.addEventListener('click', () => { store.set(root.classList.toggle('tinh') ? '1' : '0'); label(); wake(); });
  }

  // Dải thổ cẩm và dải lụa vàng trên trang chủ: cắt ảnh thành từng cột mảnh rồi đẩy lên xuống theo sóng
  const ribbons = [];
  let raf = 0;      // khai báo trước vòng lặp: ảnh có sẵn trong bộ nhớ thì init chạy ngay
  for (const lop of all('.k-dai')) {
    const im = lop.querySelector('img'), box = lop.closest('m-tranh');
    const init = () => {
      const c = document.createElement('canvas'), g = c.getContext('2d'), pad = .12;
      const r = { box, draw(t) {
        const w = Math.min(im.naturalWidth, Math.round(lop.offsetWidth * Math.min(2, devicePixelRatio))), k = w / im.naturalWidth, h = im.naturalHeight * k, p = h * pad;
        if (!w) return;
        if (c.width !== w) { c.width = w; c.height = Math.round(h + 2 * p); }
        g.clearRect(0, 0, w, c.height);
        for (let x = 0, n = Math.max(2, Math.round(w / 300)); x < w; x += n) {
          const u = x / w, e = Math.sin(Math.PI * u) ** .8;
          g.drawImage(im, x / k, 0, n / k, im.naturalHeight, x, p + p * .9 * e * Math.sin(u * 11 - t / 520), n + .6, h);
        }
      } };
      c.setAttribute('aria-hidden', 'true'); lop.append(c);
      c.style.setProperty('inset', `${-pad * 100}% 0 auto`, 'important'); c.style.setProperty('height', `${(1 + 2 * pad) * 100}%`, 'important');
      r.draw(0); im.style.visibility = 'hidden'; ribbons.push(r); wake();
    };
    if (im.complete && im.naturalWidth) init(); else im.addEventListener('load', init, { once: true });
  }
  function loop(t) {
    raf = 0;
    const on = ribbons.filter(r => r.box.classList.contains('live') && r.box.offsetWidth);
    if (still() || !on.length) return;
    on.forEach(r => r.draw(t)); raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }

  // Chỉ chạy tranh đang nhìn thấy
  const eye = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('live', e.isIntersecting); wake(); }, { rootMargin: '60px' });
  all('m-tranh').forEach(x => eye.observe(x));

  // Tách chữ: mỗi từ một thẻ, giữ nguyên khoảng trắng
  const words = el => {
    let i = 0;
    const walk = n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        for (const s of n.data.split(/(\s+)/)) if (s.trim()) { const w = document.createElement('m-chu'); w.className = 'chu'; w.style.setProperty('--i', i++); w.textContent = s; f.append(w); } else if (s) f.append(s);
        n.replaceWith(f);
      } else [...n.childNodes].forEach(walk);
    };
    walk(el);
  };

  if (!still()) {
    // Tiêu đề trang. Dòng tô màu chuyển sắc của trang chủ giữ nguyên khối, vì tách chữ sẽ mất màu
    const h1 = document.querySelector('main h1');
    if (h1) {
      words(h1.closest('.hero') ? h1.firstChild : h1); h1.classList.add('song-chu');
    }

    // Phần nằm dưới màn hình thì chờ, cuộn tới mới hiện
    const show = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { show.unobserve(e.target); e.target.classList.replace('cho', 'hien'); } }, { rootMargin: '0px 0px -7% 0px' });
    const below = el => el.getBoundingClientRect().top > innerHeight * .95;
    for (const h of all('main h2')) if (below(h)) { words(h); h.classList.add('co-chu', 'cho'); show.observe(h); }
    for (const x of all('.card, .stagger li, .float, .trio > *, .wall-item, .ticket, .facts-row .panel, .spec .panel, .tale-link, .next-tale, .twin-big, .twin-text p, .compare, .doc .panel, .drop')) {
      if (!below(x)) continue;
      x.style.setProperty('--i', Math.min(5, [...x.parentNode.children].indexOf(x) % 6)); x.classList.add('cho'); show.observe(x);
    }
    addEventListener('beforeprint', () => all('.cho').forEach(x => x.classList.remove('cho')));

    // Lời kể của từng truyện
    const tell = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { tell.unobserve(e.target); words(e.target); e.target.classList.add('ke'); } }, { threshold: .3 });
    all('.tale-story p').forEach(p => tell.observe(p));
  }

  // Nền: rèm lụa, cánh hoa batik rơi, bụi vàng lấp lánh, hai chiếc đèn lồng
  const sky = document.createElement('div'), r = (a, b) => a + Math.random() * (b - a), narrow = innerWidth < 760;
  sky.className = 'dem'; sky.setAttribute('aria-hidden', 'true');
  const art = (f, cls) => sky.append(Object.assign(new Image(), { src: new URL('../art/' + f + '.webp', here), alt: '', className: cls }));
  art('rem-lua', 'rem');
  if (!still()) {
    const bits = (tag, n, make) => { while (n--) { const p = document.createElement(tag); for (const [k, v] of Object.entries(make(n))) p.style.setProperty('--' + k, v); sky.append(p); } };
    const hue = ['linear-gradient(160deg, #ff8a6c, #c3201d)', 'linear-gradient(160deg, #fffaf0, #f0c88a)', 'linear-gradient(160deg, #ffe39a, #f09a2c)'];
    bits('i', narrow ? 9 : 18, i => ({ m: hue[i % 3], x: r(-5, 100) + 'vw', c: r(10, 21) + 'px', d: r(13, 26) + 's', s: r(0, 26) + 's', o: r(.5, .9), gio: r(-6, 16) + 'vw' }));
    bits('b', narrow ? 14 : 34, () => ({ x: r(0, 100) + 'vw', y: r(4, 98) + 'vh', c: r(5, 15) + 'px', d: r(2.6, 6.5) + 's', s: r(0, 6) + 's' }));
  }
  if (innerWidth > 1180) for (const n of [1, 2]) art('den-long', 'den den-' + n);
  document.body.append(sky);

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    // Rê chuột trên tranh lớn: lớp gần dịch nhiều, lớp xa dịch ít
    for (const b of all('.hero, .tale-top, .split-top, .tale-link, .next-tale, .wall-item')) {
      const m = all('m-tranh', b).filter(x => !x.closest('.hero-side')); if (!m.length) continue;
      b.addEventListener('pointermove', e => { if (still()) return; const q = b.getBoundingClientRect(); m.forEach(x => { x.style.setProperty('--mx', ((e.clientX - q.left) / q.width - .5) * -9); x.style.setProperty('--my', ((e.clientY - q.top) / q.height - .5) * -4); }); });
      b.addEventListener('pointerleave', () => m.forEach(x => { x.style.setProperty('--mx', 0); x.style.setProperty('--my', 0); }));
    }
    for (const b of all('.cards:not(.cards-mix) .card-pic, .cards-mix .card:not(.card-twin) .card-pic, .cards-mix .card-twin a, .twin-big, .stagger m-tranh')) {
      b.classList.add('nghieng');
      b.addEventListener('pointermove', e => { if (still()) return; const q = b.getBoundingClientRect(); b.style.setProperty('--rx', ((e.clientX - q.left) / q.width - .5).toFixed(3)); b.style.setProperty('--ry', ((e.clientY - q.top) / q.height - .5).toFixed(3)); b.classList.add('ro'); });
      b.addEventListener('pointerleave', () => b.classList.remove('ro'));
    }
  }

  // Băng chuyền truyện tự lật, dừng hẳn khi người xem chạm vào
  const band = document.querySelector('.tales-band');
  if (band) {
    let seen = false, hover = false;
    new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }, { threshold: .5 }).observe(band);
    const next = band.querySelector('[data-go="1"]'), stop = () => clearInterval(timer);
    const timer = setInterval(() => { if (seen && !hover && !still() && !document.hidden && band.querySelector('.deck-on')) next.click(); }, 4800);
    band.addEventListener('pointerenter', () => { hover = true; }); band.addEventListener('pointerleave', () => { hover = false; });
    band.addEventListener('pointerdown', stop); band.addEventListener('focusin', stop);
  }

  // Thêm vào giỏ: món bay vào giỏ hàng
  addEventListener('da-them', () => {
    const cart = document.querySelector('.cart-link'), from = document.querySelector('.gallery m-tranh, .gallery > img');
    if (still() || !cart || !from) return;
    const a = from.getBoundingClientRect(), b = cart.getBoundingClientRect(), im = new Image(), s = Math.min(a.width, 260);
    im.src = from.dataset.src || from.src; im.className = 'bay-gio'; im.alt = '';
    Object.assign(im.style, { width: s + 'px', height: s + 'px', left: a.left + (a.width - s) / 2 + 'px', top: Math.max(10, a.top + (a.height - s) / 2) + 'px' });
    document.body.append(im);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = Math.max(b.top, 0) + b.height / 2 - (parseFloat(im.style.top) + s / 2);
    im.animate([{ transform: 'none' }, { transform: `translate(${dx * .45}px, ${dy * .5 - 90}px) rotate(14deg) scale(.6)`, offset: .5 }, { transform: `translate(${dx}px, ${dy}px) rotate(30deg) scale(.08)`, opacity: .5 }], { duration: 850, easing: 'cubic-bezier(.4, 0, .5, 1)' })
      .finished.finally(() => { im.remove(); cart.classList.remove('rung'); void cart.offsetWidth; cart.classList.add('rung'); });
  });
})();
