// Chạy Code.gs trên máy với Google Sheet giả, dùng cho kiểm thử (test/nhan-don.test.js)
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function giaLap(layDuLieu) {
  const sheets = {}, mails = [], cache = {};
  const sheet = rows => ({
    rows, getLastRow: () => rows.length, getMaxRows: () => 1000, setFrozenRows() { },
    appendRow: r => rows.push(r.map(v => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v)),
    getRange: (r, c, n, m) => { const x = { setValues(v) { v.forEach((row, i) => { rows[r - 1 + i] = [...row]; }); return x; }, setFontWeight: () => x, setDataValidation: () => x, getValues: () => rows.slice(r - 1, r - 1 + n).map(row => row.slice(c - 1, c - 1 + m)) }; return x; }
  });
  const rule = { requireValueInList: () => rule, build: () => rule };
  const book = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = sheet([])), getUrl: () => 'https://docs.google.com/spreadsheets/thu' };
  const box = vm.createContext({
    console, SpreadsheetApp: { getActiveSpreadsheet: () => book, newDataValidation: () => rule },
    LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) },
    UrlFetchApp: { fetch: () => ({ getContentText: () => layDuLieu() }) },
    MailApp: { sendEmail: (...a) => mails.push(a), getRemainingDailyQuota: () => 100 }, Session: { getEffectiveUser: () => ({ getEmail: () => 'thu@example.com' }) }, Logger: { log() { } },
    Utilities: { formatDate: d => d.toISOString() },
    ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => s }) }
  });
  vm.runInContext(readFileSync(new URL('Code.gs', import.meta.url), 'utf8'), box);
  return { sheets, mails, get: () => JSON.parse(box.doGet()), post: d => JSON.parse(box.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } })), caiDat: () => box.caiDat() };
}
