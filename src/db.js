// Một lớp mỏng cho hai loại cơ sở dữ liệu:
//  - Hostinger: MySQL (khi có DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)
//  - Máy cá nhân: SQLite có sẵn trong Node, lưu ở data/manh.db, không cần cài gì
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const TABLES = {
  settings: `name VARCHAR(60) PRIMARY KEY, value TEXT`,
  media: `id ID, mime VARCHAR(60) NOT NULL, data LONGBLOB NOT NULL, is_private INTEGER NOT NULL DEFAULT 0, created_at VARCHAR(30) NOT NULL`,
  products: `id ID, slug VARCHAR(120) NOT NULL UNIQUE, tale VARCHAR(40) NOT NULL, name_vi VARCHAR(160) NOT NULL, name_en VARCHAR(160),
    desc_vi TEXT, desc_en TEXT, material_vi TEXT, material_en TEXT, size VARCHAR(160), price INTEGER NOT NULL, stock INTEGER NOT NULL DEFAULT 0,
    twin INTEGER NOT NULL DEFAULT 0, preorder INTEGER NOT NULL DEFAULT 0, preorder_start VARCHAR(30), preorder_end VARCHAR(30), ships_vi VARCHAR(160), ships_en VARCHAR(160),
    art VARCHAR(80), images VARCHAR(200), featured INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at VARCHAR(30) NOT NULL`,
  orders: `id ID, code VARCHAR(20) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(160), province VARCHAR(120) NOT NULL,
    address VARCHAR(300) NOT NULL, note TEXT, admin_note TEXT, status VARCHAR(20) NOT NULL, has_preorder INTEGER NOT NULL DEFAULT 0,
    subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, total INTEGER NOT NULL, lang VARCHAR(2) NOT NULL, created_at VARCHAR(30) NOT NULL`,
  order_items: `id ID, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, name VARCHAR(160) NOT NULL, price INTEGER NOT NULL, qty INTEGER NOT NULL, preorder INTEGER NOT NULL DEFAULT 0`,
  quotes: `id ID, code VARCHAR(20) NOT NULL UNIQUE, company VARCHAR(160) NOT NULL, contact VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(160) NOT NULL,
    kind VARCHAR(20) NOT NULL, pack VARCHAR(20) NOT NULL, qty INTEGER NOT NULL, estimate INTEGER NOT NULL, needed_by VARCHAR(30), message TEXT, admin_note TEXT, status VARCHAR(20) NOT NULL, created_at VARCHAR(30) NOT NULL`,
  workshops: `id ID, title_vi VARCHAR(160) NOT NULL, title_en VARCHAR(160), desc_vi TEXT, desc_en TEXT, starts_at VARCHAR(30) NOT NULL, place VARCHAR(200) NOT NULL,
    price INTEGER NOT NULL, capacity INTEGER NOT NULL, booked INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at VARCHAR(30) NOT NULL`,
  signups: `id ID, workshop_id INTEGER NOT NULL, name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(160), seats INTEGER NOT NULL, status VARCHAR(20) NOT NULL, created_at VARCHAR(30) NOT NULL`,
  origins: `id ID, code VARCHAR(30) NOT NULL UNIQUE, product_id INTEGER, batch VARCHAR(120), fabric_vi TEXT, fabric_en TEXT, source VARCHAR(200), maker VARCHAR(160), maker_group VARCHAR(200),
    story_vi TEXT, story_en TEXT, made_at VARCHAR(30), images VARCHAR(200), is_sample INTEGER NOT NULL DEFAULT 0, scans INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at VARCHAR(30) NOT NULL`,
  tags: `id ID, code VARCHAR(30) NOT NULL UNIQUE, origin_id INTEGER, pin VARCHAR(12), pin_hash VARCHAR(100) NOT NULL, from_name VARCHAR(80), to_name VARCHAR(80), message TEXT,
    photo_id INTEGER, audio_id INTEGER, claimed_at VARCHAR(30), created_at VARCHAR(30) NOT NULL`
};

export const usesMysql = () => Boolean(process.env.DB_HOST && process.env.DB_NAME);

export async function openDb(file = 'data/manh.db') {
  const db = usesMysql() ? await openMysql() : await openSqlite(file);
  for (const [name, cols] of Object.entries(TABLES)) {
    await db.run(`CREATE TABLE IF NOT EXISTS ${name} (${cols.replace(/\bID\b/, db.mysql ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT')})${db.mysql ? ' DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : ''}`);
  }
  // Viết tắt cho thêm / sửa một dòng. Tên cột luôn do code đặt, không lấy từ người dùng.
  return withHelpers(db);
}

function withHelpers(q) {
  q.get = async (sql, p) => (await q.all(sql, p))[0];
  q.insert = (table, row) => { const k = Object.keys(row); return q.run(`INSERT INTO ${table} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`, Object.values(row)).then(r => r.id); };
  q.update = (table, id, row) => { const k = Object.keys(row); return q.run(`UPDATE ${table} SET ${k.map(c => c + '=?').join(',')} WHERE id=?`, [...Object.values(row), id]); };
  return q;
}

async function openMysql() {
  const mysql = (await import('mysql2/promise')).default;
  const pool = mysql.createPool({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME, charset: 'utf8mb4', connectionLimit: 5
  });
  const wrap = c => ({
    all: async (sql, p = []) => (await c.query(sql, p))[0],
    run: async (sql, p = []) => { const [r] = await c.query(sql, p); return { id: r.insertId, changes: r.affectedRows }; }
  });
  return {
    mysql: true, ...wrap(pool), close: () => pool.end(),
    async tx(fn) {
      const c = await pool.getConnection();
      try { await c.beginTransaction(); const r = await fn(withHelpers(wrap(c))); await c.commit(); return r; }
      catch (e) { await c.rollback(); throw e; }
      finally { c.release(); }
    }
  };
}

async function openSqlite(file) {
  const { DatabaseSync } = await import('node:sqlite');
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  if (file !== ':memory:') raw.exec('PRAGMA journal_mode=WAL');
  const db = {
    mysql: false, close: () => raw.close(),
    all: async (sql, p = []) => raw.prepare(sql).all(...p),
    run: async (sql, p = []) => { const r = raw.prepare(sql).run(...p); return { id: Number(r.lastInsertRowid), changes: Number(r.changes) }; }
  };
  let queue = Promise.resolve(); // SQLite chỉ có một kết nối nên các giao dịch xếp hàng
  db.tx = fn => {
    const job = queue.then(async () => {
      raw.exec('BEGIN');
      try { const r = await fn(db); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; }
    });
    queue = job.catch(() => {});
    return job;
  };
  return db;
}
