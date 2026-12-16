// Memeriksa password di server. Kunci data hanya dikirim bila password benar.
// Variabel lingkungan di Vercel: LEDGER_KEY (kunci data) dan LEDGER_PASS ("salt:hash" scrypt).
const { scrypt, timingSafeEqual } = require('node:crypto');

const hash = (pw, salt) => new Promise((ok, no) =>
  scrypt(pw, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { LEDGER_KEY, LEDGER_PASS } = process.env;
  if (!LEDGER_KEY || !LEDGER_PASS) return res.status(500).json({ error: 'config' });
  let pw;
  try { pw = req.body && req.body.password; } catch { /* body bukan JSON */ }
  if (typeof pw !== 'string' || !pw || pw.length > 200) return res.status(400).json({ error: 'input' });
  const [salt, want] = LEDGER_PASS.split(':').map(x => Buffer.from(x, 'base64'));
  if (!timingSafeEqual(await hash(pw, salt), want)) {
    await new Promise(r => setTimeout(r, 1500)); // memperlambat tebakan
    return res.status(401).json({ error: 'password' });
  }
  return res.status(200).json({ key: LEDGER_KEY });
};
