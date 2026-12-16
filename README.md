# Class 360

Dashboard nilai rapor per kelas dan per siswa, dibuat dari ledger rapor. HTML, CSS, dan JavaScript biasa, tanpa proses build.

Data siswa di `assets/data.js` terenkripsi (AES-256-GCM, kunci dari password dengan PBKDF2 600.000 iterasi). Tanpa password, isinya tidak bisa dibaca.

## Publikasi

Repository ini terhubung ke Vercel. Setiap perubahan di branch `main` otomatis diperbarui di website.

Repository ini **Public**, jadi `assets/data.js` bisa diunduh siapa saja. Yang melindungi isinya hanya password, maka pakai password yang panjang dan acak.

## Mengganti password atau memakai ledger lain

```
pip install openpyxl cryptography
python tools/build_data.py "path/ke/ledger.xlsx"
```

Masukkan password baru (minimal 12 karakter), lalu unggah ulang `assets/data.js`. Ledger kelas lain dengan format kolom yang sama bisa langsung dipakai. Versi data lama yang pernah tersimpan di GitHub tetap bisa dibuka dengan password lama.

## Aturan yang dipakai

- KKM tidak ada di ledger. Nilai awal 75 dan bisa digeser di halaman kelas. Untuk mengubah nilai awalnya, ganti `KKM = 75` di `assets/app.js`.
- Absensi: merah 10+ hari atau 3+ alpa, kuning 5-9 hari atau ada alpa.
- Capaian: merah 3+ mapel di bawah KKM, kuning 1-2 mapel.
- Ujian: merah 4+ nilai SAS di bawah KKM, kuning 2-3 nilai.
- Status siswa = yang terberat antara Absensi dan Capaian.
- NISN tidak dimasukkan ke website.

## Keamanan

Jangan mengunggah file ledger `.xlsx`. File itu sudah masuk `.gitignore`, tetapi unggah manual lewat situs GitHub tidak memeriksa `.gitignore`. Jangan menulis password di repository.
