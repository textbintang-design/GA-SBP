# GA Maju

## Struktur
    public/                 Frontend (folder yang dipublish)
      index.html            Hanya markup + daftar file CSS/JS
      css/base, css/features
      js/core model views ui excel photos net features data
      js/main.js            Titik start, harus dimuat paling akhir
    netlify/functions/      Endpoint: login, data, photo, presence (tipis)
    netlify/lib/            Logika: auth, rate-limit, validate, *-service, store
    tests/  scripts/        Test dan server uji lokal

File JS adalah script biasa yang berbagi variabel global, BUKAN ES Module.
**Urutan <script> di index.html jangan diubah.** Beberapa file menimpa fungsi dari file sebelumnya.

## SEBELUM DEPLOY KE SITUS YANG SUDAH ADA DATANYA
Backend ini dibuat baru berdasarkan cara frontend memanggil API, tanpa melihat backend lama.
Data disimpan di Netlify Blobs: ga-maju-data, ga-maju-photos, ga-maju-presence, ga-maju-security.
Data dari backend lama TIDAK otomatis muncul, dan foto lama bisa tidak tampil.
Deploy dulu ke **site Netlify baru** untuk mencoba. Jangan menimpa situs lama sebelum datanya dicadangkan dan dipindahkan.

## Deploy
Jangan drag-and-drop ZIP/folder; pakai CLI atau Git supaya Functions ikut dibuild.

1. Install Node.js 22, ekstrak ZIP, buka terminal di folder `ga-maju`.
2. `npm install`
3. `npm install -g netlify-cli`
4. `netlify login`
5. `netlify init` (atau `netlify link` bila site sudah dibuat).
6. Di Netlify: Site configuration > Environment variables, isi:
   - `ADMIN_PIN` : PIN login (minimal 6 digit, jangan 123456)
   - `TOKEN_SECRET` : teks acak minimal 32 karakter. Buat dengan
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
7. `netlify deploy --prod`

Lewat Git: push folder ini ke repo, "Import from Git" di Netlify, isi environment variables, deploy.
Setelah mengubah environment variables, deploy ulang.

## Uji lokal
- `npm test` : test backend (memakai penyimpanan tiruan).
- `npm run dev:mock` : buka http://localhost:8888, PIN 123456. Data hilang saat server mati.
- `netlify dev` : uji dengan lingkungan Netlify.

## Perlu diketahui
- Situs baru mulai dengan data KOSONG. Data contoh hanya tampil di "mode lokal".
- Satu PIN dipakai bersama, belum ada hak akses per pengguna di server.
- Alamat foto bisa dibuka tanpa login oleh siapa pun yang memegang link-nya.
- Daftar tugas, kalender, dan preferensi tersimpan di browser masing-masing.
- Tiap koleksi disimpan sebagai satu berkas; cocok untuk data kecil-menengah. Bila sudah ribuan baris
  dengan banyak pengguna, pindahkan ke database (respons API Netlify dibatasi sekitar 6 MB).
- Ganti `GANTI-DOMAIN-ANDA` di public/index.html dan tambahkan public/og-image.png bila ingin pratinjau link.
