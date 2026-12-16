(() => {
'use strict';
/* ---------- util ---------- */
const app = document.getElementById('app'), tipBox = document.getElementById('tip');
const COMP = ['Sumatif', 'STS', 'SAS', 'Rapor'], CV = ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)'];
const ST = ['Aman', 'Pantau', 'Perlu tindak lanjut'], SC = ['g', 'o', 'r'];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const f1 = x => x.toFixed(1).replace('.', ',');
const f0 = x => Number.isInteger(x) ? String(x) : f1(x);
const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + f1(Math.abs(x));
const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* diblokir */ } }, del(k) { try { sessionStorage.removeItem(k); } catch { /* diblokir */ } } };

function h(tag, p, ...kids) {
  const e = document.createElement(tag);
  for (const k in p || {}) {
    const v = p[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'tip') tip(e, v);
    else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c);
  return e;
}
function ic(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = window.ICONS[n]; // ikon statis bawaan, bukan data
  return s;
}
/* tooltip: fn mengembalikan {b: judul, rows: [[warna, label, nilai]]} */
function tip(e, fn) {
  const show = (x, y) => {
    const t = fn(); tipBox.replaceChildren(h('b', null, t.b), ...(t.rows || []).map(r => h('div', null, r[0] && h('i', { cls: 'dot', style: '--c:' + r[0] }), r[1], r[2] != null && h('strong', null, String(r[2])))));
    tipBox.hidden = false;
    const w = tipBox.offsetWidth, g = tipBox.offsetHeight;
    tipBox.style.left = Math.max(6, Math.min(x + 14, innerWidth - w - 8)) + 'px';
    tipBox.style.top = (y + g + 22 > innerHeight ? y - g - 12 : y + 16) + 'px';
  };
  e.addEventListener('pointermove', v => show(v.clientX, v.clientY));
  e.addEventListener('pointerleave', hideTip);
  e.addEventListener('focus', () => { if (e.matches(':focus-visible')) { const b = e.getBoundingClientRect(); show(b.left + b.width / 2, b.bottom); } });
  e.addEventListener('blur', hideTip);
}
const hideTip = () => { tipBox.hidden = true; };

/* ---------- state ---------- */
let D = null, KKM = 75, mask = false, present = false, cur = 0;
const ui = { filter: 'all', q: '', sort: 'no', dir: 1, subj: 3, comp: 3, heat: 3, hsort: 'name', cmp: [0, 1] };

const nm = s => mask ? 'Siswa ' + String(s.no).padStart(2, '0') : s.name;
const first = s => mask ? nm(s) : s.name.split(' ').slice(0, 2).join(' ');
const ini = s => mask ? String(s.no).padStart(2, '0') : s.name.split(' ').slice(0, 2).map(w => w[0].toUpperCase()).join('');
const av = s => h('span', { cls: 'av', 'aria-hidden': 'true' }, ini(s));
const go = s => { location.hash = '#/siswa/' + s.no; };
const link = (s, t) => h('a', { href: '#/siswa/' + s.no }, t || nm(s));
const col = (j, k) => D.students.map(s => s.v[j][k]);
const absn = s => s.s + s.i + s.a;
const below = (s, k = 3) => D.subjects.map((_, j) => j).filter(j => s.v[j][k] < KKM);
const lvC = s => { const n = below(s).length; return n >= 3 ? 2 : n ? 1 : 0; };
const lvA = s => absn(s) >= 10 || s.a >= 3 ? 2 : absn(s) >= 5 || s.a ? 1 : 0;
const lvU = s => { const n = below(s, 2).length; return n >= 4 ? 2 : n >= 2 ? 1 : 0; };
const lv = s => Math.max(lvC(s), lvA(s));
const raw = s => mean(s.v.map(v => v[3]));
const ties = s => D.students.filter(o => o !== s && o.total === s.total);
const needSAS = v => { for (let u = 0; u <= 100; u++) if (Math.round(+(0.6 * v[0] + 0.2 * v[1] + 0.2 * u).toFixed(4)) >= KKM) return u; return null; };
function corr(a, b) { const x = mean(a), y = mean(b); let n = 0, p = 0, q = 0; a.forEach((v, i) => { n += (v - x) * (b[i] - y); p += (v - x) ** 2; q += (b[i] - y) ** 2; }); return n / Math.sqrt(p * q); }

/* ---------- potongan UI ---------- */
const card = (id, icon, title, right, ...kids) => h('section', { cls: 'card', id, 'data-slide': title }, h('div', { cls: 'ch' }, h('span', { cls: 'ib' }, ic(icon)), h('h2', null, title), right), kids);
const tile = (l, v, d, c) => h('div', { cls: 'tile' }, h('div', { cls: 'l' }, l), h('div', { cls: 'v ' + (c || '') }, v), h('div', { cls: 'd' }, d));
const note = (...t) => h('div', { cls: 'note' }, ic('info'), h('div', null, t));
const pill = (t, on, fn) => h('button', { cls: 'pill', 'aria-pressed': String(on), onclick: fn }, t);
const li = (icon, c, ...t) => h('li', null, h('span', { cls: 'ib ' + c }, ic(icon)), h('div', null, t));
const chip = (t, c) => h('span', { cls: 'chip ' + (c || '') }, t);
const legC = ks => h('div', { cls: 'leg' }, ks.map(k => h('span', null, h('i', { cls: 'dot', style: '--c:' + CV[k] }), COMP[k])), h('span', null, h('i', { cls: 'kk' }), 'KKM ' + KKM));
const LO = 35, X = v => (v - LO) / (100 - LO) * 100;
const axis = () => h('div', { cls: 'axis' }, [40, 50, 60, 70, 80, 90, 100].map(v => h('span', { style: `left:${X(v)}%` }, v)));
const kline = () => h('i', { cls: 'kline', style: `left:${X(KKM)}%` });
const pt = (v, c, t, o = {}) => h(o.on ? 'button' : 'span', { cls: 'pt ' + (o.cls || ''), style: `left:${X(v)}%;--c:${c}`, tip: t, onclick: o.on, 'aria-label': o.label, tabindex: o.cls === 'ghost' ? '-1' : null }, h('i'));
/* baris grafik batang 0-100: bars = [[nilai, warna, teks]], avg = garis rata-rata kelas */
const gbar = (label, bars, t, o = {}) => h('div', { cls: 'grow' + (o.right == null ? '' : ' wr'), tip: t }, h('span', { cls: 'n' }, label),
  h('div', { cls: 'plot' + (bars.length > 1 ? ' multi' : '') }, h('i', { cls: 'kline', style: `left:${KKM}%` }), bars.map(([v, c, x]) => h('div', { cls: 'gb' }, h('i', { style: `width:${v}%;--c:${c}` }), x === '' ? null : h('b', { style: `left:${v}%` }, x == null ? f0(v) : x))), o.avg != null && h('span', { cls: 'tick', style: `left:${o.avg}%` })), o.right != null && h('span', { cls: 'v num' }, o.right));
const gaxis = right => h('div', { cls: 'grow ax' + (right ? ' wr' : '') }, h('span'), h('div', { cls: 'axis' }, [0, 20, 40, 60, 80, 100].map(v => h('span', { style: `left:${v}%` }, v))), right && h('span'));
const lets = s => h('span', { cls: 'lets' }, [['A', lvA(s), `Absensi: ${absn(s)} hari`], ['C', lvC(s), `Capaian: ${below(s).length} mapel di bawah KKM`], ['U', lvU(s), `Ujian SAS: ${below(s, 2).length} mapel di bawah KKM`]].map(([l, n, t]) => h('span', { cls: 'let l' + n, title: t }, l)));
const spark = s => h('span', { style: 'display:inline-flex;gap:2px;align-items:flex-end;height:26px' }, s.v.map((v, j) => h('i', { style: `width:5px;border-radius:2px 2px 0 0;height:${Math.max(3, (v[3] - 50) / 50 * 26)}px;background:${v[3] < KKM ? 'var(--red)' : 'var(--c0)'}`, tip: () => ({ b: String(v[3]), rows: [[null, D.subjects[j].name]] }) })));

/* ---------- halaman kelas ---------- */
function notes(s, exam = true) {
  const b = below(s), o = [];
  if (b.length) o.push([`${b.length} mapel < KKM`, b.length >= 3 ? 'r' : 'o']);
  if (lvA(s)) o.push([`${absn(s)} hari absen`, SC[lvA(s)]]);
  if (s.a) o.push([`Alpa ${s.a}`, 'r']);
  const dr = mean(s.v.map(v => v[2] - v[1])); if (exam && dr <= -10) o.push([`SAS ${sg(dr)} dari STS`, 'o']);
  return o;
}
function hero() {
  return h('section', { cls: 'card hero' }, h('div', { cls: 'badge' }, D.kelas.split(' ')[0]),
    h('div', { cls: 'mid' }, h('div', { cls: 'muted sm' }, `Class 360 · Tahun Ajaran ${D.year} · Semester ${D.semester}`), h('h1', null, 'Kelas ' + D.kelas),
      h('div', { cls: 'chips' }, chip(D.school, 'b'), chip(D.students.length + ' siswa'), chip(D.subjects.length + ' mata pelajaran'), chip('KKM ' + KKM))), kkmBox());
}
function kkmBox() {
  const out = h('span', null, String(KKM));
  return h('label', { cls: 'kkm' }, h('span', { cls: 'row' }, 'Batas KKM', out),
    h('input', { type: 'range', min: 60, max: 90, value: KKM, 'aria-label': 'Batas KKM', oninput: e => { out.textContent = e.target.value; }, onchange: e => { KKM = +e.target.value; render(); } }),
    h('span', { cls: 'muted sm' }, 'Tidak tercantum di ledger. Geser sesuai KKM sekolah.'));
}
function findings() {
  const J = D.subjects.map((_, j) => j), m = (j, k) => mean(col(j, k)), n = D.students.length, o = [];
  const byR = [...J].sort((a, b) => m(b, 3) - m(a, 3)), hi = byR[0], lo = byR.at(-1);
  o.push(['up', 'g', `Rata-rata rapor tertinggi: ${D.subjects[hi].short} (${f1(m(hi, 3))}). Terendah: ${D.subjects[lo].short} (${f1(m(lo, 3))}).`]);
  const dr = [...J].sort((a, b) => (m(a, 2) - m(a, 1)) - (m(b, 2) - m(b, 1))).slice(0, 2);
  o.push(['down', 'r', `Penurunan STS ke SAS terbesar: ${dr.map(j => `${D.subjects[j].short} ${f1(m(j, 1))} ke ${f1(m(j, 2))} (${sg(m(j, 2) - m(j, 1))})`).join(' dan ')}.`]);
  const su = J.map(j => [j, col(j, 2).filter(v => v < KKM).length]).sort((a, b) => b[1] - a[1]).filter(x => x[1]).slice(0, 2);
  if (su.length) o.push(['file', 'o', `SAS di bawah KKM paling banyak: ${su.map(([j, c]) => `${D.subjects[j].short} (${c} dari ${n} siswa)`).join(' dan ')}.`]);
  const ru = J.map(j => [j, col(j, 3).filter(v => v < KKM).length]).sort((a, b) => b[1] - a[1])[0];
  if (ru[1]) o.push(['target', 'o', `Nilai rapor di bawah KKM paling banyak di ${D.subjects[ru[0]].short}: ${ru[1]} siswa.`]);
  const s = [...D.students].sort((a, b) => b.total - a.total);
  o.push(['swap', '', `Jarak rata-rata siswa tertinggi dan terendah ${f1(raw(s[0]) - raw(s.at(-1)))} poin (${f1(raw(s[0]))} dan ${f1(raw(s.at(-1)))}).`]);
  return o;
}
function pageClass() {
  const S = D.students, n = S.length, g = [2, 1, 0].map(l => S.filter(s => lv(s) === l));
  const all = S.flatMap(s => s.v.map(v => v[3])), sts = mean(S.flatMap(s => s.v.map(v => v[1]))), sas = mean(S.flatMap(s => s.v.map(v => v[2])));
  const cnt = fn => [2, 1, 0].map(l => S.filter(s => fn(s) === l).length);
  const abc = (l, t, c, d) => h('div', null, h('h3', null, h('span', { cls: 'let' }, l), t), h('div', { cls: 'tri' }, c.map(x => h('b', null, x))), h('div', { cls: 'muted sm' }, d));
  const status = card('ringkasan', 'gauge', 'Status kelas', chip(`${g[0].length} dari ${n} perlu tindak lanjut`, 'r'),
    h('div', { cls: 'seg' }, g.map((x, i) => x.length ? h('button', { cls: 's' + (2 - i), style: `flex:${x.length}`, title: 'Tampilkan di tabel siswa', onclick: () => { if (present) return; ui.filter = String(2 - i); render(); jump('siswa'); } }, h('b', null, x.length), h('span', null, ST[2 - i])) : null)),
    h('div', { cls: 'abc' },
      abc('A', 'Absensi', cnt(lvA), '10+ hari atau 3+ alpa / 5–9 hari atau ada alpa / di bawahnya'),
      abc('C', 'Capaian rapor', cnt(lvC), '3+ mapel / 1–2 mapel / tidak ada mapel di bawah KKM'),
      abc('U', 'Ujian SAS', cnt(lvU), '4+ mapel / 2–3 mapel / 0–1 mapel di bawah KKM')),
    h('p', { cls: 'sub' }, 'Temuan'), h('ul', { cls: 'list' }, findings().map(x => li(...x))),
    note('Status siswa diambil dari yang terberat antara A (absensi) dan C (capaian rapor). U adalah peringatan dini dan tidak mengubah status. Ambang hari absen dipakai karena ledger tidak memuat jumlah hari efektif.'));
  const fu = card('tindak-lanjut', 'bell', 'Perlu tindak lanjut', chip(g[0].length, 'r'),
    g[0].length ? h('ul', { cls: 'list' }, g[0].map(s => h('li', null, av(s), h('div', null, link(s, h('b', null, nm(s))), h('div', { cls: 'chips', style: 'margin-top:4px' }, notes(s).map(x => chip(...x))))))) : h('p', { cls: 'muted' }, 'Tidak ada siswa di kategori ini.'));
  const same = D.subjects.filter((_, j) => S.every(s => s.v[j][1] === s.v[j][2])), tied = S.filter(s => ties(s).length);
  const rec = h('section', { cls: 'card noshow' }, h('div', { cls: 'ch' }, h('span', { cls: 'ib' }, ic('id')), h('h2', null, 'Catatan data')),
    h('dl', { cls: 'dl' }, [['Sekolah', D.school], ['Kelas', D.kelas], ['Semester', `${D.semester} ${D.year}`], W && ['Bobot rapor', 'Sumatif 60%, STS 20%, SAS 20%']].filter(Boolean).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    W && h('p', { cls: 'muted sm', style: 'margin-top:10px' }, `Bobot dihitung balik dari ledger dan cocok untuk ${n * D.subjects.length} nilai.`),
    same.length > 0 && h('div', { cls: 'note' }, ic('alert'), h('div', null, `${same.map(x => x.short).join(', ')}: nilai STS dan SAS sama persis untuk semua siswa. Perlu dicek ke guru mapel.`)),
    tied.length > 0 && h('div', { cls: 'note' }, ic('alert'), h('div', null, `Rata-rata sama tetapi peringkat berbeda: ${tied.sort((a, b) => a.rank - b.rank).map(s => `${first(s)} (${s.rank})`).join(', ')}.`)));
  const under = all.filter(v => v < KKM).length, top = S.filter(s => s.rank === 1)[0];
  const kpi = h('div', { cls: 'tiles kpi noshow', style: 'margin-top:20px' },
    tile('Rata-rata kelas', f1(mean(S.map(raw))), `Tertinggi ${f1(raw(top))}, ${first(top)}`),
    tile('Nilai rapor di bawah KKM', under, `dari ${all.length} nilai, ${S.filter(s => below(s).length).length} siswa`, under ? 'r' : 'g'),
    tile('Rata-rata STS', f1(sts), 'semua mata pelajaran'),
    tile('Rata-rata SAS', f1(sas), `${sg(sas - sts)} poin dari STS`, sas < sts ? 'r' : 'g'),
    tile('Total hari absen', S.reduce((a, s) => a + absn(s), 0), `${S.filter(s => !absn(s)).length} siswa tanpa absen`));
  return [hero(), tabs([['ringkasan', 'gauge', 'Ringkasan'], ['siswa', 'users', 'Siswa'], ['mapel', 'file', 'Mata pelajaran'], ['peta', 'grid', 'Peta nilai'], ['ujian', 'activity', 'STS dan SAS'], ['kehadiran', 'cal', 'Kehadiran'], ['ekskul', 'trophy', 'Ekstrakurikuler'], ['banding', 'swap', 'Perbandingan']]),
    h('div', { cls: 'cols' }, h('div', null, status, kpi), h('div', null, fu, rec)), secStudents(), secSubjects(), secHeat(), secExam(), secAtt(), secEks(), secCmp()];
}
const tabs = a => h('nav', { cls: 'tabs', 'aria-label': 'Bagian halaman' }, a.map(([id, i, t]) => h('a', { href: '#' + id, 'data-to': id, onclick: e => { e.preventDefault(); jump(id); } }, ic(i), t)));
const jump = id => document.getElementById(id)?.scrollIntoView();
/* ganti satu bagian saja supaya posisi gulir dan fokus tidak hilang */
function redraw(id, fn) { hideTip(); const o = document.getElementById(id), n = fn(); if (o.classList.contains('cur')) n.classList.add('cur'); o.replaceWith(n); spy(); }

function secStudents() {
  const body = h('tbody'), J = s => s.v.map((v, j) => [v[3], j]).sort((a, b) => a[0] - b[0]);
  const keys = { no: s => s.no, rank: s => s.rank, name: s => nm(s).toLowerCase(), avg: s => s.total, below: s => below(s).length, sas: s => mean(s.v.map(v => v[2])), abs: absn, status: s => lv(s) * 100 + below(s).length };
  const fill = () => {
    const k = keys[ui.sort], q = ui.q.toLowerCase();
    const rows = D.students.filter(s => (ui.filter === 'all' || lv(s) === +ui.filter) && nm(s).toLowerCase().includes(q)).sort((a, b) => { const x = k(a), y = k(b); return (x < y ? -1 : x > y ? 1 : a.no - b.no) * ui.dir; });
    body.replaceChildren(...rows.map(s => {
      const w = J(s), lo = w[0], l = lv(s), sa = mean(s.v.map(v => v[2]));
      return h('tr', { cls: 'click', onclick: e => { if (!e.target.closest('a')) go(s); } }, h('td', { cls: 'num r' }, s.no),
        h('td', null, h('div', { cls: 'who' }, av(s), h('div', null, link(s), !mask && h('div', { cls: 'muted sm' }, 'NIS ' + s.nis)))),
        h('td', { cls: 'num r' }, h('b', null, f1(raw(s)))), h('td', { cls: 'num r' }, s.rank), h('td', null, spark(s)), h('td', { cls: 'num r' }, below(s).length),
        h('td', null, D.subjects[lo[1]].short, ' ', h('b', null, lo[0])), h('td', { cls: 'num r' }, f1(sa)), h('td', { cls: 'num r' }, absn(s)), h('td', null, lets(s)), h('td', null, chip(ST[l], SC[l])));
    }));
    if (!rows.length) body.append(h('tr', null, h('td', { colspan: 11, cls: 'muted' }, 'Tidak ada siswa yang cocok.')));
  };
  const th = (t, k, c) => h('th', { cls: c, 'aria-sort': ui.sort === k ? (ui.dir > 0 ? 'ascending' : 'descending') : null }, k ? h('button', { onclick: () => { if (ui.sort === k) ui.dir *= -1; else { ui.sort = k; ui.dir = ['no', 'rank', 'name'].includes(k) ? 1 : -1; } redraw('siswa', secStudents); } }, t, ui.sort === k ? (ui.dir > 0 ? ' ▲' : ' ▼') : '') : t);
  const c = l => D.students.filter(s => lv(s) === l).length;
  fill();
  return card('siswa', 'users', 'Siswa di kelas ini', null,
    h('div', { cls: 'ctl' }, [['all', 'Semua ' + D.students.length], ['2', `${ST[2]} ${c(2)}`], ['1', `${ST[1]} ${c(1)}`], ['0', `${ST[0]} ${c(0)}`]].map(([v, t]) => pill(t, ui.filter === v, () => { ui.filter = v; redraw('siswa', secStudents); })),
      h('input', { cls: 'fld', type: 'search', placeholder: 'Cari siswa', 'aria-label': 'Cari siswa', value: ui.q, oninput: e => { ui.q = e.target.value; fill(); } })),
    h('div', { cls: 'tw' }, h('table', null, h('thead', null, h('tr', null, th('No', 'no', 'r'), th('Siswa', 'name'), th('Rata-rata', 'avg', 'r'), th('Peringkat', 'rank', 'r'), th('12 mapel'.replace('12', D.subjects.length)), th('< KKM', 'below', 'r'), th('Terendah'), th('Rata-rata SAS', 'sas', 'r'), th('Absen', 'abs', 'r'), th('A C U'), th('Status', 'status'))), body)),
    note('Klik baris untuk membuka halaman siswa. Grafik kecil menunjukkan nilai rapor per mapel mulai dari 50; merah berarti di bawah KKM.'));
}

function secSubjects() {
  const k = ui.comp, j = ui.subj, re = () => redraw('mapel', secSubjects), vals = col(j, k), sb = D.subjects[j];
  const ord = D.subjects.map((_, i) => i).sort((a, b) => mean(col(b, k)) - mean(col(a, k)));
  const lo = Math.min(60, Math.floor(Math.min(...vals) / 5) * 5), bins = [];
  for (let b = lo; b < 100; b += 5) bins.push([b, b === 95 ? 100 : b + 4]);
  const inB = b => D.students.filter(s => s.v[j][k] >= b[0] && s.v[j][k] <= b[1]), mx = Math.max(...bins.map(b => inB(b).length));
  const rk = [...D.students].sort((a, b) => b.v[j][k] - a.v[j][k]), row = s => h('li', null, av(s), h('div', null, link(s)), h('b', { cls: 'num' }, s.v[j][k])), u = vals.filter(v => v < KKM).length;
  return card('mapel', 'file', 'Nilai per mata pelajaran', null,
    h('div', { cls: 'ctl' }, [3, 0, 1, 2].map(c => pill(COMP[c], k === c, () => { ui.comp = c; re(); }))),
    h('div', { cls: 'two' },
      h('div', null, h('p', { cls: 'sub' }, `Rata-rata ${COMP[k]} per mapel`), ord.map(i => {
        const m = mean(col(i, k));
        return h('button', { cls: 'brow', 'aria-pressed': String(i === j), onclick: () => { ui.subj = i; re(); }, tip: () => ({ b: D.subjects[i].name, rows: COMP.map((c, q) => [CV[q], c, f1(mean(col(i, q)))]).concat([[null, COMP[k] + ' di bawah KKM', col(i, k).filter(v => v < KKM).length + ' siswa']]) }) },
          h('span', { cls: 'n' }, D.subjects[i].short), h('span', { cls: 'bar' }, h('i', { style: `width:${m}%` }), h('span', { cls: 'tick', style: `left:${KKM}%` })), h('span', { cls: 'v' }, f1(m)));
      }), h('p', { cls: 'muted sm', style: 'margin-top:8px' }, `Garis hitam = KKM ${KKM}. Klik mapel untuk melihat sebarannya.`)),
      h('div', null, h('p', { cls: 'sub' }, `Sebaran ${COMP[k]} ${sb.short}`),
        h('div', { cls: 'hist' }, bins.map(b => { const x = inB(b); return h('button', { 'aria-label': `${b[0]} sampai ${b[1]}: ${x.length} siswa`, tip: () => ({ b: `${x.length} siswa`, rows: [[null, `Nilai ${b[0]}–${b[1]}`], ...x.slice(0, 10).map(s => [null, first(s), s.v[j][k]]), ...(x.length > 10 ? [[null, `dan ${x.length - 10} lainnya`]] : [])] }) }, x.length || '', h('i', { style: `height:${x.length / mx * 100}%;--c:${b[1] < KKM ? 'var(--red)' : 'var(--c0)'}` })); })),
        h('div', { cls: 'hx' }, bins.map(b => h('span', null, b[0]))),
        h('div', { cls: 'chips', style: 'margin:14px 0' }, chip(`Rata-rata ${f1(mean(vals))}`, 'b'), chip(`Tertinggi ${Math.max(...vals)}`), chip(`Terendah ${Math.min(...vals)}`), chip(`${u} siswa di bawah KKM`, u ? 'r' : 'g')),
        h('div', { cls: 'two', style: 'gap:20px' }, h('div', null, h('p', { cls: 'sub' }, '3 tertinggi'), h('ul', { cls: 'list' }, rk.slice(0, 3).map(row))), h('div', null, h('p', { cls: 'sub' }, '3 terendah'), h('ul', { cls: 'list' }, rk.slice(-3).reverse().map(row)))))));
}

const BL = ['#cce3fd', '#9dc8f7', '#6aabf1', '#2370cd', '#0f4a96'];
function heatC(v) { if (v < KKM) return ['#fbc4bf', '#7a160e']; const i = Math.min(4, Math.floor((v - KKM) / (101 - KKM) * 5)); return [BL[i], i > 2 ? '#fff' : '#12233b']; }
function secHeat() {
  const k = ui.heat, re = () => redraw('peta', secHeat), so = ui.hsort;
  const S = [...D.students].sort((a, b) => so === 'rank' ? a.rank - b.rank : so === 'name' ? a.no - b.no : b.v[so][k] - a.v[so][k] || a.no - b.no);
  return card('peta', 'grid', 'Peta nilai siswa dan mapel', null,
    h('div', { cls: 'ctl' }, [3, 0, 1, 2].map(c => pill(COMP[c], k === c, () => { ui.heat = c; re(); })), pill('Urut nomor absen', so === 'name', () => { ui.hsort = 'name'; re(); }), pill('Urut peringkat', so === 'rank', () => { ui.hsort = 'rank'; re(); })),
    h('div', { cls: 'leg' }, h('span', null, h('i', { cls: 'dot', style: '--c:#fbc4bf' }), 'Di bawah KKM'), BL.map((c, i) => h('span', null, h('i', { cls: 'dot', style: '--c:' + c }), i ? (i === 4 ? 'Paling tinggi' : '') : 'Tepat di atas KKM'))),
    h('div', { cls: 'tw' }, h('table', { cls: 'heat' }, h('thead', null, h('tr', null, h('th', { cls: 'nm' }, 'Siswa'), D.subjects.map((s, j) => h('th', null, h('button', { title: 'Urutkan menurut ' + s.name, onclick: () => { ui.hsort = j; re(); } }, s.short, so === j ? ' ▼' : ''))))),
      h('tbody', null, S.map(s => h('tr', null, h('td', { cls: 'nm' }, h('span', { cls: 'muted num', style: 'display:inline-block;width:24px' }, s.no), link(s, first(s))), s.v.map((v, j) => { const c = heatC(v[k]); return h('td', null, h('button', { style: `background:${c[0]};color:${c[1]}`, onclick: () => go(s), 'aria-label': `${nm(s)}, ${D.subjects[j].short}: ${v[k]}`, tip: () => ({ b: first(s), rows: [[null, D.subjects[j].short], ...COMP.map((c, q) => [CV[q], c, v[q]])] }) }, v[k])); })))))),
    note('Klik nama mapel untuk mengurutkan, klik sel untuk membuka halaman siswa.'));
}

function secExam() {
  const J = D.subjects.map((_, j) => j), m = (j, k) => mean(col(j, k)), ord = [...J].sort((a, b) => (m(a, 2) - m(a, 1)) - (m(b, 2) - m(b, 1)));
  const dd = D.students.map(s => [s, mean(s.v.map(v => v[2] - v[1]))]).sort((a, b) => a[1] - b[1]);
  return card('ujian', 'activity', 'Perubahan dari STS ke SAS', null, legC([1, 2]), h('div', { cls: 'two' },
    h('div', null, h('p', { cls: 'sub' }, 'Rata-rata kelas per mapel, penurunan terbesar di atas'), ord.map(j => { const a = m(j, 1), b = m(j, 2), t = () => ({ b: sg(b - a) + ' poin', rows: [[null, D.subjects[j].name], [CV[1], 'STS', f1(a)], [CV[2], 'SAS', f1(b)], [null, 'SAS di bawah KKM', col(j, 2).filter(v => v < KKM).length + ' siswa']] });
      return h('div', { cls: 'srow', tip: t }, h('span', { cls: 'n' }, D.subjects[j].short), h('div', { cls: 'strip' }, kline(), h('i', { cls: 'link', style: `left:${X(Math.min(a, b))}%;width:${X(Math.max(a, b)) - X(Math.min(a, b))}%` }), pt(a, CV[1], t), pt(b, CV[2], t)), h('span', { cls: 'v num' }, sg(b - a))); }),
      h('div', { cls: 'srow' }, h('span'), axis(), h('span'))),
    h('div', null, h('p', { cls: 'sub' }, 'Siswa dengan penurunan rata-rata terbesar'), h('ul', { cls: 'list' }, dd.slice(0, 8).map(([s, x]) => h('li', null, av(s), h('div', null, link(s), h('div', { cls: 'muted sm' }, `STS ${f1(mean(s.v.map(v => v[1])))}, SAS ${f1(mean(s.v.map(v => v[2])))}`)), chip(sg(x), x <= -10 ? 'r' : x < -5 ? 'o' : '')))))));
}

const AC = ['var(--c0)', 'var(--c1)', 'var(--c2)'], AN = ['Sakit', 'Izin', 'Alpa'];
function secAtt() {
  const S = D.students, t = ['s', 'i', 'a'].map(k => S.reduce((x, s) => x + s[k], 0)), tot = t[0] + t[1] + t[2], mxA = Math.max(...S.map(absn), 1);
  const x = S.map(absn), y = S.map(raw), r = corr(x, y), y0 = 5 * Math.floor(Math.min(...y) / 5), y1 = 5 * Math.ceil(Math.max(...y) / 5), st = Math.abs(r) < .3 ? 'lemah' : Math.abs(r) < .6 ? 'sedang' : 'kuat';
  const grid = []; for (let v = y0; v <= y1; v += 5) grid.push(h('i', { cls: 'gl', style: `bottom:${(v - y0) / (y1 - y0) * 100}%;font-style:normal` }, h('span', null, v)));
  const xm = mxA + 1, xt = []; for (let v = 0; v <= xm; v += 2) xt.push(h('span', { cls: 'xl', style: `left:${v / xm * 100}%` }, v));
  return card('kehadiran', 'cal', 'Kehadiran', null, h('div', { cls: 'two' },
    h('div', null, h('div', { cls: 'tiles t4' }, tile('Sakit', t[0], 'hari'), tile('Izin', t[1], 'hari'), tile('Alpa', t[2], 'hari', t[2] ? 'r' : ''), tile('Tanpa absen', S.filter(s => !absn(s)).length, 'siswa', 'g')),
      h('div', { cls: 'stack', style: 'margin:18px 0 8px' }, t.map((v, i) => v ? h('i', { style: `flex:${v};--c:${AC[i]}`, tip: () => ({ b: v + ' hari', rows: [[AC[i], AN[i], f1(v / tot * 100) + '%']] }) }) : null)),
      h('div', { cls: 'leg' }, t.map((v, i) => h('span', null, h('i', { cls: 'dot', style: '--c:' + AC[i] }), AN[i], h('b', null, v)))),
      h('p', { cls: 'sub', style: 'margin-top:20px' }, 'Hari absen dan rata-rata rapor'),
      h('div', { cls: 'sc' }, grid, xt, S.map(s => h('button', { cls: 'pt', style: `left:${absn(s) / xm * 100}%;top:auto;bottom:${(raw(s) - y0) / (y1 - y0) * 100}%;margin-bottom:-12px;--c:var(--c0)`, onclick: () => go(s), 'aria-label': `${nm(s)}: ${absn(s)} hari absen, rata-rata ${f1(raw(s))}`, tip: () => ({ b: first(s), rows: [[null, 'Rata-rata rapor', f1(raw(s))], ...AN.map((n, i) => [AC[i], n, s['sia'[i]] + ' hari'])] }) }, h('i')))),
      h('p', { cls: 'muted sm', style: 'margin:26px 0 0' }, `Sumbu datar: hari absen. Sumbu tegak: rata-rata rapor. Korelasi r = ${r.toFixed(2).replace('-', '−').replace('.', ',')} (${st}), dan bukan bukti sebab-akibat.`)),
    h('div', null, h('p', { cls: 'sub' }, 'Paling banyak absen'), h('ul', { cls: 'list' }, [...S].sort((a, b) => absn(b) - absn(a)).slice(0, 8).map(s => h('li', null, av(s), h('div', null, link(s), h('div', { cls: 'stack', style: 'height:8px;margin-top:6px', tip: () => ({ b: absn(s) + ' hari', rows: AN.map((n, i) => [AC[i], n, s['sia'[i]]]) }) }, ['s', 'i', 'a'].map((k, i) => s[k] ? h('i', { style: `width:${s[k] / mxA * 100}%;--c:${AC[i]}` }) : null))), chip(absn(s) + ' hari', SC[lvA(s)])))))));
}

function secEks() {
  const m = {}; D.students.forEach(s => s.eks.forEach(e => (m[e.n] = m[e.n] || []).push([s, e.v])));
  const L = Object.entries(m).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])), mx = L[0][1].length, sel = m[ui.eks] ? ui.eks : L[0][0];
  return card('ekskul', 'trophy', 'Ekstrakurikuler', null, h('div', { cls: 'two' },
    h('div', null, h('p', { cls: 'sub' }, 'Jumlah peserta'), L.map(([n, a]) => h('button', { cls: 'brow', 'aria-pressed': String(n === sel), onclick: () => { ui.eks = n; redraw('ekskul', secEks); }, tip: () => ({ b: n, rows: [[null, 'Peserta', a.length], [null, 'Rata-rata nilai', f1(mean(a.map(x => x[1])))]] }) }, h('span', { cls: 'n' }, n), h('span', { cls: 'bar' }, h('i', { style: `width:${a.length / mx * 100}%` })), h('span', { cls: 'v' }, a.length)))),
    h('div', null, h('p', { cls: 'sub' }, `Peserta ${sel}, rata-rata nilai ${f1(mean(m[sel].map(x => x[1])))}`), h('ul', { cls: 'list' }, m[sel].map(([s, v]) => h('li', null, av(s), h('div', null, link(s)), h('b', { cls: 'num' }, v)))))));
}

function secCmp() {
  const re = () => redraw('banding', secCmp), A = D.students[ui.cmp[0]], B = D.students[ui.cmp[1]], c = ['var(--c0)', 'var(--c1)'];
  const sel = i => h('select', { cls: 'fld', 'aria-label': `Siswa ${i + 1}`, onchange: e => { ui.cmp[i] = +e.target.value; re(); } }, D.students.map((s, q) => h('option', { value: q, selected: q === ui.cmp[i] }, nm(s))));
  return card('banding', 'swap', 'Bandingkan dua siswa', null,
    h('div', { cls: 'ctl' }, h('i', { cls: 'dot', style: '--c:' + c[0] }), sel(0), h('span', { cls: 'muted' }, 'dan'), h('i', { cls: 'dot', style: '--c:' + c[1] }), sel(1)),
    h('div', { cls: 'tiles', style: 'margin-bottom:18px' }, [A, B].map(s => tile(first(s), f1(raw(s)), `Peringkat ${s.rank}, absen ${absn(s)} hari`)), tile('Selisih rata-rata', sg(raw(A) - raw(B)), 'siswa pertama dikurangi kedua')),
    D.subjects.map((sb, j) => { const a = A.v[j][3], b = B.v[j][3], t = () => ({ b: sb.name, rows: [[c[0], first(A), a], [c[1], first(B), b]] }); return h('div', { cls: 'srow', tip: t }, h('span', { cls: 'n' }, sb.short), h('div', { cls: 'strip' }, kline(), h('i', { cls: 'link', style: `left:${X(Math.min(a, b))}%;width:${X(Math.max(a, b)) - X(Math.min(a, b))}%` }), pt(a, c[0], t), pt(b, c[1], t)), h('span', { cls: 'v num' }, sg(a - b).replace(',0', ''))); }),
    h('div', { cls: 'srow' }, h('span'), axis(), h('span')), h('p', { cls: 'muted sm' }, `Nilai rapor. Garis putus-putus = KKM ${KKM}. Angka kanan = selisih.`));
}

/* ---------- halaman siswa ---------- */
function pageStudent(s) {
  const S = D.students, i = S.indexOf(s), l = lv(s), b = below(s), J = D.subjects.map((_, j) => j), cm = J.map(j => mean(col(j, 3)));
  const ca = mean(S.map(raw));
  const best = [...J].sort((a, c) => s.v[c][3] - s.v[a][3]).slice(0, 3), low = [...J].sort((a, c) => s.v[a][3] - s.v[c][3]).slice(0, 3), drop = [...J].sort((a, c) => (s.v[a][2] - s.v[a][1]) - (s.v[c][2] - s.v[c][1]))[0], dv = s.v[drop][2] - s.v[drop][1];
  const nav = (d, t, icn) => h('button', { cls: 'btn', disabled: !S[i + d], onclick: () => go(S[i + d]), 'aria-label': t }, d < 0 && ic(icn), t, d > 0 && ic(icn));
  const names = a => a.map(j => `${D.subjects[j].short} (${s.v[j][3]})`).join(', ');
  return [
    h('div', { cls: 'ctl noprint noshow', style: 'margin:18px 0 -6px' }, h('a', { cls: 'btn', href: '#/' }, ic('home'), 'Kelas ' + D.kelas), h('select', { cls: 'fld', 'aria-label': 'Pilih siswa', onchange: e => go(S[+e.target.value]) }, S.map((o, q) => h('option', { value: q, selected: o === s }, nm(o)))), nav(-1, 'Sebelumnya', 'left'), nav(1, 'Berikutnya', 'right'), h('button', { cls: 'btn', onclick: () => print() }, ic('print'), 'Cetak / PDF')),
    h('section', { cls: 'card hero' }, h('div', { cls: 'badge' }, ini(s)), h('div', { cls: 'mid' }, h('div', { cls: 'muted sm' }, `Student 360 · ${D.school} · Semester ${D.semester} ${D.year}`), h('h1', null, nm(s)), h('div', { cls: 'chips' }, chip('Kelas ' + D.kelas, 'b'), !mask && chip('NIS ' + s.nis), chip(ST[l], SC[l]), notes(s, false).map(x => chip(...x)))), h('div', null, lets(s), h('div', { cls: 'muted sm', style: 'margin-top:6px' }, 'Absensi, Capaian, Ujian'))),
    tabs([['profil', 'gauge', 'Ringkasan'], ['posisi', 'target', 'Nilai rapor'], ['komponen', 'activity', 'Sumatif, STS, SAS'], ['rincian', 'file', 'Rincian nilai'], ...(s.notes ? [['catatan', 'book', 'Catatan']] : [])]),
    card('profil', 'gauge', 'Ringkasan ' + first(s), null,
      h('div', { cls: 'tiles' }, tile('Rata-rata rapor', f1(raw(s)), `Rata-rata kelas ${f1(ca)}`, raw(s) < KKM ? 'r' : ''), tile('Di bawah KKM', b.length, `dari ${J.length} mapel`, b.length ? 'r' : 'g'), tile('Absen', absn(s) + ' hari', `Sakit ${s.s}, izin ${s.i}, alpa ${s.a}`)),
      h('div', { cls: 'two', style: 'margin-top:22px' }, h('div', null, h('p', { cls: 'sub' }, 'Kekuatan dan area perbaikan'), h('ul', { cls: 'list' },
        li('star', 'g', 'Nilai tertinggi: ' + names(best) + '.'),
        li('target', b.length ? 'r' : 'o', `Nilai terendah: ${names(low)}.`),
        dv <= -5 && li('down', 'o', `Penurunan ujian terbesar di ${D.subjects[drop].short}: STS ${s.v[drop][1]}, SAS ${s.v[drop][2]}.`))),
      h('div', null, h('p', { cls: 'sub' }, 'Ekstrakurikuler'), s.eks.length ? h('ul', { cls: 'list' }, s.eks.map(e => h('li', null, h('span', { cls: 'ib' }, ic('trophy')), h('div', null, e.n), h('b', null, e.v)))) : h('p', { cls: 'muted' }, 'Tidak tercatat.'),
        W && b.length > 0 && [h('p', { cls: 'sub', style: 'margin-top:20px' }, `SAS yang dibutuhkan agar rapor mencapai ${KKM}`), h('ul', { cls: 'list' }, b.map(j => { const u = needSAS(s.v[j]); return h('li', null, h('span', { cls: 'ib o' }, ic('book')), h('div', null, D.subjects[j].short, h('div', { cls: 'muted sm' }, `Rapor ${s.v[j][3]}, SAS sekarang ${s.v[j][2]}`)), h('b', null, u == null ? 'Tidak cukup dari SAS' : u)); }))]))),
    card('posisi', 'target', 'Nilai rapor per mata pelajaran', null, h('div', { cls: 'leg' }, h('span', null, h('i', { cls: 'sq', style: '--c:var(--c0)' }), 'Nilai ' + first(s)), b.length > 0 && h('span', null, h('i', { cls: 'sq', style: '--c:var(--red)' }), 'Di bawah KKM'), h('span', null, h('i', { cls: 'tk' }), 'Rata-rata kelas'), h('span', null, h('i', { cls: 'kk' }), 'KKM ' + KKM)),
      J.map(j => { const v = s.v[j][3]; return gbar(D.subjects[j].short, [[v, v < KKM ? 'var(--red)' : 'var(--c0)', '']], () => ({ b: String(v), rows: [[null, D.subjects[j].name], [null, 'Rata-rata kelas', f1(cm[j])]] }), { avg: cm[j], right: v }); }), gaxis(true)),
    card('komponen', 'activity', 'Sumatif, STS, dan SAS', null, legC([0, 1, 2]), J.map(j => { const v = s.v[j], a = v.slice(0, 3), mi = Math.min(...a), ma = Math.max(...a), t = () => ({ b: D.subjects[j].name, rows: COMP.map((c, q) => [CV[q], c, v[q]]) }); return h('div', { cls: 'srow', tip: t }, h('span', { cls: 'n' }, D.subjects[j].short), h('div', { cls: 'strip' }, kline(), h('i', { cls: 'link', style: `left:${X(mi)}%;width:${X(ma) - X(mi)}%` }), a.map((x, q) => pt(x, CV[q], t))), h('span', { cls: 'v num', title: 'Rapor' }, v[3])); }), h('div', { cls: 'srow' }, h('span'), axis(), h('span')), h('p', { cls: 'muted sm' }, 'Angka kanan = nilai rapor. Titik yang berimpit berarti nilainya sama.')),
    card('rincian', 'file', 'Rincian nilai', null, h('div', { cls: 'tw' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Mata pelajaran'), [...COMP, 'Rata-rata kelas'].map(c => h('th', { cls: 'r' }, c)), h('th', null, 'Keterangan'))), h('tbody', null, J.map(j => { const v = s.v[j]; return h('tr', null, h('td', null, D.subjects[j].name), v.map((x, q) => h('td', { cls: 'r num' }, q === 3 ? h('b', null, x) : x)), h('td', { cls: 'r num' }, f1(cm[j])), h('td', null, v[3] < KKM ? chip('Di bawah KKM', 'r') : v[3] < KKM + 5 ? chip('Tipis di atas KKM', 'o') : chip('Tercapai', 'g'))); }), h('tr', null, h('td', null, h('b', null, 'Jumlah')), h('td', { colspan: 3 }), h('td', { cls: 'r num' }, h('b', null, s.total)), h('td', { colspan: 2 })))))),
    s.notes && card('catatan', 'book', 'Catatan wali kelas', null, s.notes.map(([t, x]) => h('div', { cls: 'cmt' }, h('p', { cls: 'sub' }, t), h('p', null, x))))
  ];
}

/* ---------- rangka, presentasi, login ---------- */
let maskWas = false, W = false, io = null, lastView = '';
function spy() {
  if (io) io.disconnect();
  io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) document.querySelectorAll('.tabs a').forEach(a => { const on = a.dataset.to === e.target.id; if (on && !a.classList.contains('on')) a.parentNode.scrollTo({ left: a.offsetLeft - 60 }); a.classList.toggle('on', on); }); }, { rootMargin: '-80px 0px -65% 0px' });
  document.querySelectorAll('.tabs a').forEach(a => { const e = document.getElementById(a.dataset.to); if (e) io.observe(e); });
}
const slides = () => [...document.querySelectorAll('main [data-slide]')];
function slide(d = 0) {
  const a = slides(); cur = Math.max(0, Math.min(a.length - 1, cur + d)); hideTip();
  a.forEach((e, i) => e.classList.toggle('cur', i === cur)); a[cur].scrollTop = 0;
  document.querySelector('.pbar .t').textContent = `${cur + 1}/${a.length}  ${a[cur].dataset.slide}`;
}
function setPresent(on) {
  if (on === present) return;
  present = on; document.body.classList.toggle('present', on);
  if (on) { cur = 0; maskWas = mask; mask = true; document.documentElement.requestFullscreen?.().catch(() => {}); }
  else { mask = maskWas; if (document.fullscreenElement) document.exitFullscreen(); }
  render();
}
function render() {
  if (!D) return login();
  hideTip();
  const m = location.hash.match(/^#\/siswa\/(\d+)/), s = m && D.students.find(x => x.no === +m[1]), view = s ? 's' + s.no : 'k', y = scrollY;
  const bt = (i, t, fn, p) => h('button', { cls: 'tbtn', onclick: fn, 'aria-pressed': p, 'aria-label': t, title: t }, ic(i), h('span', null, t));
  app.replaceChildren(h('header', { cls: 'top' }, h('div', { cls: 'wrap' }, h('a', { cls: 'brand', href: '#/' }, h('span', { cls: 'logo' }, ic('school')), D.school), bt('play', 'Presentasi', () => setPresent(true)), bt(mask ? 'eyeoff' : 'eye', 'Samarkan nama', () => { mask = !mask; render(); }, String(mask)), bt('lock', 'Kunci', () => { store.del('k360'); D = null; location.hash = '#/'; render(); }))),
    h('main', { cls: 'wrap' }, (s ? pageStudent(s) : pageClass()).filter(Boolean)),
    h('footer', { cls: 'wrap' }, `Sumber: ledger nilai rapor ${D.school}, kelas ${D.kelas}, semester ${D.semester} ${D.year}. Data siswa bersifat rahasia.`),
    h('div', { cls: 'pbar' }, h('span', { cls: 't' }), s && h('button', { onclick: () => { location.hash = '#/'; } }, ic('home'), 'Kelas'), h('button', { cls: 'opt', onclick: () => { mask = !mask; render(); } }, ic(mask ? 'eyeoff' : 'eye'), mask ? 'Nama disamarkan' : 'Nama tampil'), h('button', { onclick: () => slide(-1), 'aria-label': 'Sebelumnya' }, ic('left')), h('button', { onclick: () => slide(1), 'aria-label': 'Berikutnya' }, ic('right')), h('button', { onclick: () => setPresent(false), 'aria-label': 'Keluar' }, ic('x'), h('span', { cls: 'opt' }, 'Keluar'))));
  document.title = s ? `${nm(s)} · Student 360` : `${D.kelas} · Class 360`;
  if (view !== lastView) { cur = 0; scrollTo({ top: 0, behavior: 'instant' }); } else scrollTo({ top: y, behavior: 'instant' });
  lastView = view; spy(); if (present) slide();
}
addEventListener('hashchange', render);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && present) setPresent(false); });
addEventListener('keydown', e => {
  if (!D || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (present) { if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); slide(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); slide(-1); } else if (e.key === 'Escape') setPresent(false); }
});

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function open(rawKey) {
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']), E = window.LEDGER_ENC;
  D = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(E.iv) }, key, b64(E.ct))));
  W = D.students.every(s => s.v.every(v => Math.round(+(0.6 * v[0] + 0.2 * v[1] + 0.2 * v[2]).toFixed(4)) === v[3]));
}
async function unlock(pw) {
  const r = await fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
  if (r.status === 401) throw new Error('Password salah. Periksa huruf besar dan kecil.');
  if (!r.ok) throw new Error('Server belum bisa memeriksa password. Coba lagi sebentar.');
  return b64((await r.json()).key);
}
function login() {
  document.title = 'Class 360';
  const inp = h('input', { type: 'password', id: 'pw', autocomplete: 'current-password', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', required: true }), err = h('div', { cls: 'err', role: 'alert' }), btn = h('button', { cls: 'go' }, 'Buka');
  const see = h('button', { cls: 'see', type: 'button', 'aria-label': 'Tampilkan password', title: 'Tampilkan password', onclick: () => {
    const on = inp.type === 'password', t = on ? 'Sembunyikan password' : 'Tampilkan password';
    inp.type = on ? 'text' : 'password'; see.replaceChildren(ic(on ? 'eyeoff' : 'eye')); see.setAttribute('aria-label', t); see.title = t; inp.focus();
  } }, ic('eye'));
  app.replaceChildren(h('div', { cls: 'login' }, h('form', { onsubmit: async e => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Membuka…';
    try { const k = await unlock(inp.value); await open(k); store.set('k360', btoa(String.fromCharCode(...k))); lastView = ''; render(); }
    catch (x) { D = null; err.textContent = x.message.startsWith('Password') || x.message.startsWith('Server') ? x.message : 'Server tidak bisa dihubungi. Muat ulang halaman dengan Ctrl+Shift+R, lalu coba lagi.'; btn.disabled = false; btn.textContent = 'Buka'; inp.select(); }
  } }, h('span', { cls: 'logo' }, ic('school')), h('h1', null, 'Class 360'), h('p', { cls: 'muted' }, 'Khusus guru. Masukkan password untuk membuka data kelas.'), h('label', { for: 'pw' }, 'Password'), h('div', { cls: 'pwbox' }, inp, see), btn, err)));
  inp.focus();
}
(async () => { const k = store.get('k360'); if (k) try { await open(b64(k)); } catch { D = null; store.del('k360'); } render(); })();
})();
