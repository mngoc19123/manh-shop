// Dữ liệu mẫu, chỉ nạp một lần khi cơ sở dữ liệu còn trống. Sau đó sửa trong trang quản trị.
import { now, hashPin, slugify, NO_DATE } from './util.js';

const MAT = ['Thân canvas mộc, mảnh trang trí từ vải vụn thu lại. Hoa văn vải mỗi món có thể khác ảnh đôi chút.', 'Plain canvas body with panels cut from recovered offcuts. The fabric on yours may differ slightly from the picture.'];
// truyện, hình, tên Việt, tên Anh, giá, kích thước, mô tả Việt, mô tả Anh, tùy chọn
const P = [
  ['tam-cam', 'the2', 'Cặp thẻ hành lý Vàng Anh', 'Golden Oriole luggage tag pair', 240000, '7 × 13 cm mỗi thẻ', 'Hai thẻ hành lý cắt từ cùng một dải vải: một thẻ cho người đi, một thẻ cho người ở lại. Chạm điện thoại vào thẻ để mở lời nhắn riêng của hai người.', 'Two luggage tags cut from one strip of cloth: one for whoever leaves, one for whoever stays. Tap a phone on the tag to open your private message.', { twin: 1, featured: 1 }],
  ['tam-cam', 'sotay', 'Bìa sổ tay Vàng Anh', 'Golden Oriole notebook cover', 180000, 'Vừa sổ A5', 'Bìa vải bọc sổ A5, thay ruột được khi viết hết. Gáy thổ cẩm, mặt trước là chim vàng anh đậu bên quả thị.', 'A cloth cover for A5 notebooks; swap the notebook when it is full. Brocade spine, with the oriole and a thị fruit on the front.', {}],
  ['tam-cam', 'mockhoa', 'Móc khóa Quả Thị', 'Thị Fruit keychain', 69000, 'Đường kính 7 cm', 'Miếng tròn nhồi mỏng có tua rua. Nhỏ, nhẹ, treo chìa khóa hay túi vải đều được.', 'A lightly padded round charm with a tassel, for keys or a tote bag.', { featured: 1 }],
  ['tam-cam', 'cottoc', 'Dây cột tóc Cô Tấm', 'Cô Tấm scrunchie', 59000, 'Vòng ngoài 11 cm', 'Nối từ nhiều mẩu vải khác nhau nên không chiếc nào giống hẳn chiếc nào. Vải đã giặt sạch trước khi may.', 'Joined from several scraps, so no two are quite alike. All fabric is washed before sewing.', {}],
  ['cay-tre-tram-dot', 'sotay2', 'Cặp bìa sổ Khắc Nhập', 'Join Together notebook pair', 380000, 'Vừa sổ A5, 2 bìa', 'Hai bìa sổ, hai nửa của một dải vải. Đặt cạnh nhau, hoa văn ở gáy nối liền.', 'Two notebook covers, two halves of one strip. Set them side by side and the spine pattern joins up.', { twin: 1 }],
  ['cay-tre-tram-dot', 'mockhoa', 'Móc khóa Đốt Tre', 'Bamboo Joint keychain', 69000, 'Đường kính 7 cm', 'Bụi tre xanh trên nền lụa vàng, chân thổ cẩm, có tua rua.', 'Green bamboo on yellow silk, with a brocade base and a tassel.', {}],
  ['cay-tre-tram-dot', 'sticker', 'Bộ sticker vải Trăm Đốt', 'Hundred Joints fabric stickers', 59000, '4 miếng, khoảng 6 cm', 'Bốn sticker vải có keo sau lưng, dán laptop, sổ hoặc bình nước.', 'Four adhesive fabric stickers for laptops, notebooks or bottles.', {}],
  ['cay-tre-tram-dot', 'vi', 'Ví thẻ Bụi Tre', 'Bamboo Grove card wallet', 159000, '11 × 8 cm', 'Ví nhỏ đựng thẻ và ít tiền mặt, đóng bằng cúc bấm.', 'A small wallet for cards and a few notes, with a snap closure.', { featured: 1 }],
  ['thanh-giong', 'vi2', 'Cặp ví thẻ Ngựa Sắt', 'Iron Horse card wallet pair', 320000, '11 × 8 cm, 2 ví', 'Cho hai người cùng bắt đầu một việc khó. Hai ví chung một dải thổ cẩm, có thẻ NFC để gửi lời nhắn.', 'For two people starting something hard together. One brocade strip across two wallets, with NFC for your message.', { twin: 1, featured: 1 }],
  ['thanh-giong', 'mockhoa', 'Móc khóa Ngựa Sắt', 'Iron Horse keychain', 79000, 'Đường kính 7 cm', 'Ngựa sắt phun lửa, chân thổ cẩm đỏ, có tua rua.', 'The fire-breathing iron horse over red brocade, with a tassel.', {}],
  ['thanh-giong', 'lixi', 'Bộ túi lì xì Ngựa Sắt', 'Iron Horse lì xì pouches', 99000, '9 × 17 cm, 2 túi', 'Túi lì xì bằng vải, dùng lại được nhiều năm. Sau Tết có thể đựng trang sức hoặc giấy tờ nhỏ.', 'Cloth lì xì pouches to reuse year after year. After Tết, keep jewellery or small papers in them.', { preorder: 1, featured: 1 }],
  ['thanh-giong', 'sticker', 'Bộ sticker vải Làng Gióng', 'Gióng Village fabric stickers', 59000, '4 miếng, khoảng 6 cm', 'Bốn sticker vải có keo sau lưng, mỗi miếng một nền vải khác nhau.', 'Four adhesive fabric stickers, each on a different cloth.', {}],
  ['tich-chu', 'the2', 'Cặp thẻ hành lý Gọi Bà', 'Call Grandma luggage tag pair', 240000, '7 × 13 cm mỗi thẻ', 'Một thẻ treo vali của bạn, một thẻ để ở nhà. Ghi âm một câu vào đó, người nhà chạm điện thoại là nghe được.', 'One tag for your suitcase, one to leave at home. Record a few words and your family can tap to listen.', { twin: 1 }],
  ['tich-chu', 'kep', 'Kẹp tóc Suối Tiên', 'Fairy Stream hair clip', 89000, 'Ngang 10 cm', 'Nơ vải hai màu trên kẹp kim loại, giữa là chim và bát nước.', 'A two-tone fabric bow on a metal clip, with the bird and the bowl at its centre.', { featured: 1 }],
  ['tich-chu', 'sotay', 'Bìa sổ tay Bát Nước', 'Bowl of Water notebook cover', 180000, 'Vừa sổ A5', 'Bìa vải bọc sổ A5, thay ruột được khi viết hết.', 'A cloth cover for A5 notebooks; swap the notebook when it is full.', {}],
  ['son-tinh-thuy-tinh', 'vi2', 'Cặp ví thẻ Núi và Nước', 'Mountain and Water wallet pair', 320000, '11 × 8 cm, 2 ví', 'Hai tính cách, một dải vải. Có thẻ NFC để hai người để lại lời nhắn cho nhau.', 'Two temperaments, one strip of cloth. NFC inside, so you can leave each other a message.', { twin: 1 }],
  ['son-tinh-thuy-tinh', 'cottoc', 'Dây cột tóc Sóng Nước', 'Waves scrunchie', 59000, 'Vòng ngoài 11 cm', 'Vải hoa văn sóng xen lụa vàng. Vải đã giặt sạch trước khi may.', 'Wave-pattern cloth alternating with yellow silk. All fabric is washed before sewing.', {}],
  ['son-tinh-thuy-tinh', 'treo', 'Dây treo Tết Non Nước', 'Mountains and Water Tết hanging', 129000, 'Dài 45 cm', 'Ba miếng trám nối dây đỏ, treo cành đào, cành mai hoặc cửa sổ.', 'Three diamonds on a red cord, for a peach or mai branch, or a window.', { preorder: 1 }],
  ['son-tinh-thuy-tinh', 'mockhoa', 'Móc khóa Tản Viên', 'Mount Tản Viên keychain', 69000, 'Đường kính 7 cm', 'Ba ngọn núi giữa sóng, nền lụa vàng chữ Thọ.', 'Three peaks among waves on yellow silk.', {}],
  ['chu-cuoi', 'sotay2', 'Cặp bìa sổ Hai Thành Phố', 'Two Cities notebook pair', 380000, 'Vừa sổ A5, 2 bìa', 'Hai người, hai thành phố, cùng một mặt trăng. Hai bìa chung một dải vải, có thẻ NFC để viết cho nhau.', 'Two people, two cities, one moon. Two covers from one strip, with NFC so you can write to each other.', { twin: 1, featured: 1 }],
  ['chu-cuoi', 'longden', 'Lồng đèn vải Cung Trăng', 'Moon Palace fabric lantern', 250000, 'Cao 28 cm', 'Lồng đèn vải gấp gọn được, cất đi để dùng lại mùa sau. Chỉ dùng với đèn LED.', 'A folding cloth lantern to put away and bring out next year. For LED lights only.', { featured: 1 }],
  ['chu-cuoi', 'kep', 'Kẹp tóc Đêm Rằm', 'Full Moon hair clip', 89000, 'Ngang 10 cm', 'Nơ lụa tím và thổ cẩm, giữa là cây đa trên mặt trăng.', 'A bow in purple silk and brocade, with the banyan on the moon.', {}],
  ['chu-cuoi', 'sticker', 'Bộ sticker vải Gốc Đa', 'Banyan fabric stickers', 59000, '4 miếng, khoảng 6 cm', 'Bốn sticker vải có keo sau lưng, dán laptop, sổ hoặc bình nước.', 'Four adhesive fabric stickers for laptops, notebooks or bottles.', {}]
];

const CONTACT = { email: 'manhofficial.ftuhcmc@gmail.com', phone: '0815619796', facebook: 'https://www.facebook.com/profile.php?id=61597328580333', workshop_map: 'https://share.google/EPP9NKCfyOW73QoKd' };
const SEWING = {
  title_vi: 'Tự tay may một Mảnh', title_en: 'Sew a Mảnh of your own', desc_vi: 'Chọn vải, cắt theo rập có sẵn, khâu tay và mang về món đồ của riêng bạn. Không cần biết may trước.', desc_en: 'Pick your scraps, cut from a template, hand-stitch and take your own piece home. No sewing experience needed.',
  starts_at: NO_DATE, place: 'Tầng thượng tòa A, Trường Đại học Ngoại thương cơ sở TP.HCM, 15 đường D5, phường Thạnh Mỹ Tây', price: 150000, capacity: 50, active: 1
};

// Cơ sở dữ liệu tạo từ trước: điền liên hệ còn trống, thay buổi workshop mẫu. Chạy một lần.
async function upgrade(db) {
  if (await db.get("SELECT name FROM settings WHERE name='workshop_map'")) return;
  await db.tx(async q => {
    for (const [name, value] of Object.entries(CONTACT)) {
      const r = await q.get('SELECT value FROM settings WHERE name=?', [name]);
      if (!r) await q.run('INSERT INTO settings (name, value) VALUES (?, ?)', [name, value]);
      else if (!r.value) await q.run('UPDATE settings SET value=? WHERE name=?', [value, name]);
    }
    const old = await q.get("SELECT id FROM workshops WHERE active=1 AND title_vi LIKE '%(buổi mẫu)%'");
    if (old) { await q.run('UPDATE workshops SET active=0 WHERE id=?', [old.id]); await q.insert('workshops', { ...SEWING, created_at: now() }); }
  });
}

export async function seed(db, demo) {
  if (await db.get("SELECT name FROM settings WHERE name='seeded'")) return upgrade(db);
  const t = now(), day = 86400e3, plus = d => new Date(Date.now() + d * day).toISOString();
  await db.tx(async q => {
    const ids = {};
    for (const [tale, art, name_vi, name_en, price, size, desc_vi, desc_en, o] of P) {
      const slug = slugify(name_vi);
      ids[`${tale}-${art}`] = await q.insert('products', {
        slug, tale, name_vi, name_en, desc_vi, desc_en, material_vi: MAT[0], material_en: MAT[1], size, price, stock: o.preorder ? 60 : o.twin ? 12 : 20,
        twin: o.twin || 0, preorder: o.preorder || 0, preorder_start: o.preorder ? t : null, preorder_end: o.preorder ? plus(7) : null,
        ships_vi: o.preorder ? 'May sau khi đóng đợt đặt trước, giao trước Tết' : null, ships_en: o.preorder ? 'Sewn after the pre-order closes, delivered before Tết' : null,
        art: `sp-${tale}-${art}`, featured: o.featured || 0, active: 1, created_at: t
      });
    }
    const origin = await q.insert('origins', {
      code: 'MAU-TAMCAM', product_id: ids['tam-cam-the2'], batch: 'Lô mẫu', fabric_vi: 'Lụa vân mây và vải thổ cẩm dệt máy, phần dư sau khi cắt áo. Đã giặt và phân loại theo màu, độ dày.', fabric_en: 'Cloud-pattern silk and machine-woven brocade left over from cutting garments. Washed, then sorted by colour and weight.',
      source: 'Tên tiệm may đối tác sẽ hiện ở đây', maker: 'Tên người may sẽ hiện ở đây', maker_group: 'Tổ may tại phường, TP.HCM', story_vi: 'Đây là chỗ để người may kể về món này bằng lời của họ: may trong mấy ngày, đoạn nào khó, thích nhất chi tiết nào.', story_en: 'This is where the maker tells you about the piece in their own words: how long it took, which part was hard, which detail they like best.',
      is_sample: 1, active: 1, created_at: t
    });
    if (demo) {
      await q.insert('workshops', { ...SEWING, created_at: t });
      await q.insert('tags', { code: 'demo-vang-anh-2026', origin_id: origin, pin: 'VANGANH2', pin_hash: hashPin('VANGANH2'), created_at: t });
    }
    const set = { seeded: t, shop_open: demo ? '1' : '0', ship_fee: '25000', free_ship: '0', address: '', ...CONTACT, instagram: '', tiktok: '', shopee: '', tiktokshop: '', business: '' };
    for (const [name, value] of Object.entries(set)) await q.run('INSERT INTO settings (name, value) VALUES (?, ?)', [name, value]);
  });
}
