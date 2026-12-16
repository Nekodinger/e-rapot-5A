# Class 360

Dashboard nilai rapor per kelas dan per siswa, dibuat dari ledger rapor. HTML, CSS, dan JavaScript biasa, tanpa proses build.

Data siswa di `assets/data.js` terenkripsi (AES-256-GCM) dengan kunci acak. Kunci itu hanya ada di Vercel dan dikirim oleh `api/unlock.js` setelah password benar. Website hanya berjalan di Vercel.

## Publikasi

Repository ini terhubung ke Vercel. Setiap perubahan di branch `main` otomatis diperbarui di website.

Repository ini **Public**. Jangan menulis `LEDGER_KEY`, `LEDGER_PASS`, atau password di sini.

## Mengganti password

```
python tools/build_data.py --password
```

Salin hasilnya ke variabel `LEDGER_PASS` di Vercel (Project > Settings > Environment Variables), lalu Redeploy. File di GitHub tidak perlu diubah.

## Memakai ledger lain

```
pip install openpyxl cryptography
python tools/build_data.py "path/ke/ledger.xlsx"
```

Untuk menyertakan catatan wali kelas, tambahkan halaman Catatan Walas SmartSchool yang disimpan sebagai HTML: `python tools/build_data.py ledger.xlsx catatan.html`. Jangan unggah file HTML itu ke GitHub.

Unggah `assets/data.js` yang baru, simpan `LEDGER_KEY` yang tercetak ke Vercel, lalu Redeploy. Format kolom ledger harus sama.

## Aturan yang dipakai

- KKM tidak ada di ledger. Nilai awal 75 dan bisa digeser di halaman kelas. Untuk mengubah nilai awalnya, ganti `KKM = 75` di `assets/app.js`.
- Absensi: merah 10+ hari atau 3+ alpa, kuning 5-9 hari atau ada alpa.
- Capaian: merah 3+ mapel di bawah KKM, kuning 1-2 mapel.
- Ujian: merah 4+ nilai SAS di bawah KKM, kuning 2-3 nilai.
- Status siswa = yang terberat antara Absensi dan Capaian.
- NISN tidak dimasukkan ke website.

## Keamanan

Jangan mengunggah file ledger `.xlsx`. File itu sudah masuk `.gitignore`, tetapi unggah manual lewat situs GitHub tidak memeriksa `.gitignore`. Jangan menulis password di repository.
