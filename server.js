import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
process.chdir(root);
if (existsSync('.env')) process.loadEnvFile('.env');

// Chỉ `npm run dev` mới chạy chế độ thử (SQLite, mật khẩu mẫu). Mọi cách chạy khác đều là bản thật.
process.env.NODE_ENV = process.argv.includes('--dev') ? 'development' : 'production';
if (process.env.NODE_ENV === 'production') {
  const missing = ['ADMIN_PASSWORD', 'SESSION_SECRET', 'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].filter(k => !process.env[k]);
  if (missing.length) { console.error('Thiếu biến môi trường: ' + missing.join(', ') + '. Xem HUONG-DAN-DEPLOY.md.'); process.exit(1); }
}

// Không dùng await ở cấp ngoài cùng: một số hosting nạp file này bằng require().
async function main() {
  const { openDb } = await import('./src/db.js');
  const { seed } = await import('./src/seed.js');
  const { createApp } = await import('./src/app.js');
  const db = await openDb();
  await seed(db, !db.mysql);
  const port = process.env.PORT || 3000;
  createApp(db).listen(port, () => console.log(`Mảnh đang chạy ở cổng ${port} (dữ liệu: ${db.mysql ? 'MySQL' : 'SQLite trên máy'})`));
}
main().catch(e => { console.error('Không khởi động được:', e.message || e.code || e); process.exit(1); });
