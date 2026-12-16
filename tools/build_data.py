#!/usr/bin/env python3
"""Enkripsi ledger rapor (.xlsx) menjadi assets/data.js, atau buat hash password.

    pip install openpyxl cryptography
    python tools/build_data.py ledger.xlsx    # data baru
    python tools/build_data.py ledger.xlsx catatan.html    # + catatan wali kelas (halaman SmartSchool)
    python tools/build_data.py --password     # password baru

Kunci data dibaca dari variabel lingkungan LEDGER_KEY. Bila kosong, kunci baru
dibuat dan harus disimpan di Vercel. File .xlsx asli tidak pernah dipublikasikan.
"""
import base64, getpass, hashlib, html, json, os, re, sys
from pathlib import Path

import openpyxl
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

OUT = Path(__file__).resolve().parent.parent / "assets" / "data.js"
SHORT = {
    "Pendidikan Agama Islam": "PAI", "Pendidikan Pancasila": "Pancasila",
    "Bahasa Indonesia": "B. Indonesia", "Mathematics": "Mathematics",
    "Science": "Science", "Social Studies": "Social Studies",
    "Pendidikan Jasmani, Olahraga, dan Kesehatan": "PJOK",
    "Keterampilan": "Keterampilan", "Musik": "Musik",
    "Bahasa Inggris": "B. Inggris", "Pendidikan Al-Quran": "Al-Quran",
    "Teknologi Informasi dan Komunikasi (TIK)": "TIK",
}


def parse(path):
    ws = openpyxl.load_workbook(path, data_only=True).active
    head = {}
    for c in range(1, ws.max_column + 1):
        v = ws.cell(6, c).value
        if v:
            head[str(v).strip().upper()] = c
    first = head["MATA PELAJARAN"]
    c_total, c_avg, c_rank = head["JUMLAH NA RAPOR"], head["RATA-RATA NA RAPOR"], head["PERINGKAT"]
    c_abs, c_eks = head["KEHADIRAN"], head["EKSTRAKURIKULER"]

    cols = list(range(first, c_total, 4))
    subjects = []
    for c in cols:
        name = str(ws.cell(7, c).value).strip()
        subjects.append({"name": name, "short": SHORT.get(name, name)})

    students = []
    for r in range(9, ws.max_row + 1):
        if not isinstance(ws.cell(r, 1).value, (int, float)):
            break
        cell = lambda c: ws.cell(r, c).value
        eks = [{"n": n.strip(), "v": int(v)}
               for n, v in re.findall(r"([^,(]+)\((\d+)\)", str(cell(c_eks) or ""))]
        students.append({
            "no": int(cell(1)), "name": str(cell(2)).strip(), "nis": str(cell(3)),
            "v": [[cell(c + k) for k in range(4)] for c in cols],
            "total": cell(c_total), "avg": cell(c_avg), "rank": cell(c_rank),
            "s": cell(c_abs) or 0, "i": cell(c_abs + 1) or 0, "a": cell(c_abs + 2) or 0,
            "eks": eks,
        })

    # periksa ulang jumlah dan rata-rata terhadap isi ledger
    for s in students:
        total = sum(v[3] for v in s["v"])
        if total != s["total"] or abs(total / len(cols) - s["avg"]) > 0.006:
            sys.exit(f"Jumlah/rata-rata tidak cocok untuk {s['name']}")

    kelas = re.sub(r"^(\d+)\s+(?=\1)", "", str(ws["C3"].value).strip())
    year = re.search(r"\d{4}/\d{4}", str(ws["A1"].value))
    return {"school": ws["C2"].value, "kelas": kelas, "semester": ws["C4"].value,
            "year": year.group(0) if year else "", "subjects": subjects, "students": students}


NOTES = [("TENGAH_ID", "Tengah semester (Indonesia)"), ("AKHIR_ID", "Akhir semester (Indonesia)"),
         ("TENGAH_EN", "Mid-semester (English)"), ("AKHIR_EN", "End of semester (English)")]


def parse_notes(path, data):
    """Baca catatan dari halaman 'Catatan Walas' yang disimpan, dicocokkan lewat NIS."""
    page, found = Path(path).read_text(encoding="utf8"), {}
    for row in re.findall(r"<tr>(.*?)</tr>", page, re.S):
        nis = re.search(r"NIS</strong>\s*:\s*(\d+)", row)
        if not nis:
            continue
        vals = {f: html.unescape(t).strip() for f, t in
                re.findall(r'value="(\w+)" name="field">.*?<textarea[^>]*>(.*?)</textarea>', row, re.S)}
        found[nis.group(1)] = [[label, vals[k]] for k, label in NOTES if vals.get(k)]
    n = 0
    for s in data["students"]:
        if found.get(s["nis"]):
            s["notes"] = found[s["nis"]]
            n += 1
    if not n:
        sys.exit("Tidak ada catatan yang terisi di file HTML. Periksa pilihan semesternya.")
    print(f"Catatan wali kelas: {n} dari {len(data['students'])} siswa")


b64 = lambda b: base64.b64encode(b).decode()


def main():
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    if sys.argv[1] == "--password":
        pw = os.environ.get("LEDGER_PASSWORD") or getpass.getpass("Password website: ")
        salt = os.urandom(16)
        h = hashlib.scrypt(pw.encode(), salt=salt, n=32768, r=8, p=1, maxmem=64 * 1024 * 1024, dklen=32)
        print(f"LEDGER_PASS={b64(salt)}:{b64(h)}")
        return
    data = parse(sys.argv[1])
    if len(sys.argv) == 3:
        parse_notes(sys.argv[2], data)
    env = os.environ.get("LEDGER_KEY")
    key, iv = base64.b64decode(env) if env else os.urandom(32), os.urandom(12)
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    OUT.write_text("window.LEDGER_ENC=" + json.dumps({"iv": b64(iv), "ct": b64(AESGCM(key).encrypt(iv, raw, None))}) + ";\n")
    print(f"OK: {len(data['students'])} siswa, {len(data['subjects'])} mapel -> {OUT}")
    if not env:
        print(f"LEDGER_KEY={b64(key)}")


if __name__ == "__main__":
    main()
