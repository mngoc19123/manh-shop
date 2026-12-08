// npm run dong-goi → gom riêng phần khách xem vào dist/ (Cloudflare Pages chỉ đăng thư mục này, không đăng code máy chủ).
// Lấy từ bản đã xuất bằng "npm run pages", không cần cài thư viện nào.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const OLD = 'https://mngoc19123.github.io/manh-shop';
// Cloudflare cho biết https://<mã lần đăng>.<tên>.pages.dev, địa chỉ chính thức là phần sau mã. Có tên miền riêng thì đặt PAGES_URL.
const auto = process.env.CF_PAGES_URL?.replace(/^https:\/\/[^.]+\.([^.]+\.pages\.dev).*$/, 'https://$1');
const url = (process.env.PAGES_URL || auto || OLD).replace(/\/$/, '');

rmSync('dist', { recursive: true, force: true });
for (const f of ['index.html', 'web', 'public']) cpSync(f, 'dist/' + f, { recursive: true });
rmSync('dist/public/css/admin.css', { force: true });

const pages = readdirSync('dist', { recursive: true }).map(String).filter(f => f.endsWith('.html'));
if (url !== OLD) for (const f of pages) writeFileSync('dist/' + f, readFileSync('dist/' + f, 'utf8').replaceAll(OLD, url));

// Mã QR in sẵn trên thẻ trỏ tới /nguon-goc/<mã>
writeFileSync('dist/_redirects', '/nguon-goc/* /web/nguon-goc/:splat 302\n/en/nguon-goc/* /web/en/nguon-goc/:splat 302\n');
writeFileSync('dist/404.html', `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Không tìm thấy trang | Mảnh</title>
<link rel="icon" href="/public/favicon.svg"><link rel="stylesheet" href="/public/css/site.css"><link rel="stylesheet" href="/public/css/nen-lua.css">
<body><main class="wrap pad center"><h1>Không tìm thấy trang này</h1><p>Đường dẫn có thể đã đổi.</p><a class="btn" href="/">Về trang chủ</a></main></body></html>
`);
console.log(`dist/: ${pages.length} trang, địa chỉ ${url}`);
