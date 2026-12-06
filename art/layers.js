// Tách một bức tranh thành các lớp để chuyển động trên web
import sharp from 'sharp';

// Một phần động. kind: kiểu chuyển động (xem public/css/dong.css); (ox, oy): tâm xoay trên tranh
// o: a biên độ, d số giây một vòng, s lệch nhịp, z độ sâu khi rê chuột, k2 + o2 chuyển động riêng thứ hai (cánh, chân)
export const mv = (kind, ox, oy, body, o = {}) => ({ kind, ox, oy, body, ...o });
export const flat = list => list.map(x => x.body ?? x).join('');

export async function layered(name, w, h, list, { out, defs, q = 80, base = '' }) {
  const groups = [];
  for (const x of list) typeof x === 'string' && typeof groups.at(-1) === 'string' ? groups.push(groups.pop() + x) : groups.push(x);
  const l = await Promise.all(groups.map(async (g, i) => {
    if (!i && base) return { f: base, x: 0, y: 0, w: 100, h: 100 };
    // Khung trong suốt bằng cả tranh giữ cho đường cắt và thớ vải khớp giữa các lớp
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<g filter="url(#weave)"><g filter="url(#cut)"><rect width="${w}" height="${h}" fill="#000" fill-opacity="0"/>${g.body ?? g}</g></g></svg>`;
    const png = await sharp(Buffer.from(svg), { unlimited: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { data, info } = png;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * info.channels + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, f = `${name}-${i}`, p = (v, t) => +(v / t * 100).toFixed(3);
    await sharp(data, { raw: info }).extract({ left: x0, top: y0, width: cw, height: ch }).webp({ quality: q, alphaQuality: 90 }).toFile(`${out}lop/${f}.webp`);
    const e = { f, x: p(x0, w), y: p(y0, h), w: p(cw, w), h: p(ch, h) };
    if (g.body) {
      Object.assign(e, { k: g.kind, o: [p(g.ox - x0, cw), p(g.oy - y0, ch)] });
      for (const k of ['a', 'd', 's', 'z', 'k2']) if (g[k] !== undefined) e[k] = g[k];
      if (g.o2) e.o2 = [p(g.o2[0] - x0, cw), p(g.o2[1] - y0, ch)];
    }
    return e;
  }));
  return { w, h, l };
}
