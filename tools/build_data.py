#!/usr/bin/env python3
"""Ubah ledger rapor (.xlsx) menjadi assets/data.js yang terenkripsi.

Pakai:
    pip install openpyxl cryptography
    python tools/build_data.py path/ke/ledger.xlsx

Password diminta saat dijalankan (atau lewat variabel lingkungan LEDGER_PASSWORD).
File .xlsx asli tidak pernah ikut dipublikasikan.
"""
import base64, getpass, json, os, re, sys
from pathlib import Path

import openpyxl
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITER = 600_000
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


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    data = parse(sys.argv[1])
    pw = os.environ.get("LEDGER_PASSWORD") or getpass.getpass("Password website: ")
    if len(pw) < 12:
        sys.exit("Password minimal 12 karakter, karena data terenkripsi bisa diunduh siapa saja.")
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(hashes.SHA256(), 32, salt, ITER).derive(pw.encode())
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    b64 = lambda b: base64.b64encode(b).decode()
    OUT.write_text("window.LEDGER_ENC=" + json.dumps(
        {"iter": ITER, "salt": b64(salt), "iv": b64(iv), "ct": b64(AESGCM(key).encrypt(iv, raw, None))}) + ";\n")
    print(f"OK: {len(data['students'])} siswa, {len(data['subjects'])} mapel -> {OUT}")


if __name__ == "__main__":
    main()
