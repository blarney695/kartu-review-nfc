# HERO Review × NFC — Integrasi prototipe

Perubahan ini menghubungkan halaman aktivasi/reset kartu NFC ke HERO Review V3 melalui tombol **Cari nama tempat otomatis (demo)**. Pengelola mengetik nama bisnis, memilih Google Places suggestion, dan URL direct review diisi tanpa menyalin Place ID.

## Batasan penting

- HERO Review saat ini menggunakan **Maps Demo Key**, bukan API produksi. Tidak boleh digunakan sebagai layanan publik/komersial. Website pencarian memerlukan kode akses uji, yang tidak boleh dijadikan otorisasi permanen.
- Backend **Google Apps Script** dari `config.js` tidak disertakan dalam repo. Keamanan PIN, rate limit, aktivasi kartu, pembaruan kartu dan penyimpanan belum bisa diverifikasi. **Jangan merge ke produksi sebelum audit backend dan testing.**
- Link Google Review dari pilihan tempat tidak menjamin bisnis memiliki profil review yang bisa menerima ulasan. Tes secara manual sebelum menulis NFC.
- Link direct review bersifat tujuan kartu yang bisa berubah di backend, tetapi NFC/QR tidak akan dinamis apabila yang disimpan langsung adalah URL Google. NFC harus menampung URL kartu stabil `https://<domain-kartu>/?c=KARTU001` agar perubahannya tidak memerlukan cetak ulang.

## Arsitektur

1. `index.html?c=KARTU001` / `reset.html?c=KARTU001` tetap berkomunikasi dengan Apps Script sesuai `config.js`.
2. `place-picker.js` menampilkan HERO Review V3 melalui iframe pada dialog.
3. Pemilih V3 menggunakan Google Places API di Cloudflare Workers. API key disimpan sebagai **Cloudflare secret**, bukan di frontend.
4. Iframe mengirim pesan `HERO_PLACE_SELECTED` berisi `placeId` dan `name` ke halaman induk. Induk memvalidasi `origin`, `source` dan pola ID.
5. Induk menyusun `https://search.google.com/local/writereview?placeid=...`; backend NFC tetap menjadi penyimpan data kartu.

## Checklist sebelum merge

- [ ] Tes endpoint Apps Script `get`, `activate` dan `resetReview` (berbagai respons HTTP, JSON invalid, timeout, server down).
- [ ] Pastikan `get` gagal **tidak** menampilkan form aktivasi.
- [ ] Audit Apps Script: password/PIN hash bersalt, anti-brute-force, otorisasi aktivasi/reset, tidak boleh overwrite card aktif, validasi server-side, logging, backup.
- [ ] Buktikan database/Sheets existing dan NFC/QR tidak berubah ketika deployment baru.
- [ ] Pastikan review link resmi Google teruji untuk bisnis tujuan.
- [ ] Tes semua rating 1–5 dapat menuju ulasan publik **tanpa penyaringan rating**; WhatsApp sebagai feedback tambahan.
- [ ] Uji Android, iPhone, Microsoft Edge/Chrome, keyboard mobile dan koneksi lambat.
- [ ] Migrasikan Google Maps Demo Key menjadi API produksi berlisensi, lakukan pembatasan kuota dan rate limiting berbasis server.
- [ ] Putar API key jika pernah muncul di screenshot/chat.
- [ ] Setelah lulus, merge PR dan lakukan deployment web kartu terkontrol.

## Catatan privasi

Jangan memasukkan PIN, token, API key, kredensial atau nomor telepon pelanggan dalam screenshot yang dibagikan. Secrets Cloudflare perlu dibatasi aksesnya. Kode akses V3 sebelumnya pernah dibagikan lewat chat dan tidak cocok untuk keamanan publik.

## Alur terbaru (tanpa WhatsApp)

- Form aktivasi berisi nama bisnis (terisi otomatis), direct Google Review Link (terisi otomatis), dan PIN.
- Setelah aktivasi sukses, halaman menampilkan tautan **Buka Google Review**. Scan NFC/QR selanjutnya dengan `?c=KARTU001` akan mengarahkan langsung ke Google Review setelah data kartu dibaca dari backend.
- Untuk melihat status kartu dan tombol mengubah tujuan, gunakan `?c=KARTU001&manage=1`; halaman reset tetap memerlukan PIN.
- **Belum dipastikan kompatibel dengan Apps Script lama:** backend bisa saja masih mensyaratkan WhatsApp pada aksi `activate`. Backend perlu disesuaikan untuk menyimpan record tanpa WhatsApp dan memvalidasi tautan Google sebelum klaim aktivasi berfungsi penuh.
- Jika hasil Google Places salah, jangan lakukan aktivasi. Verifikasi bisnis terlebih dahulu.

## V4 — prototipe mandiri aktif di Cloudflare

URL pengujian: https://hero-review-v2.blarney695-qr.workers.dev/?c=KARTUTEST1500

- Source Worker: `cloudflare/hero-nfc-v4.worker.js`; schema: `cloudflare/schema.sql`.
- Database D1: `hero-nfc-v4`, terpisah dari Google Apps Script lama. Tidak ada migrasi kartu lama.
- Aktivasi baru hanya menerima kode kartu yang telah diprovisikan; demo memuat `KARTUTEST1500`.
- Input aktivasi hanya nama tempat (Google Places autocomplete) dan PIN 4–8 digit. Tanpa WhatsApp dan tanpa layar rating perantara.
- Setelah kartu aktif, kunjungan `/?c=KARTUTEST1500` mengembalikan redirect HTTP 302 ke Google Review. Untuk ubah tujuan gunakan `/?c=KARTUTEST1500&manage=1` dan PIN lama.
- PIN tidak disimpan plaintext: PBKDF2-SHA256 120.000 iterasi + salt acak. Lima PIN salah mengunci reset selama 15 menit.
- Google Places Demo Key dipanggil server-side. Batas aplikasi 40 lookup per hari UTC yang meliputi autocomplete serta verifikasi saat aktivasi dan reset. Bukan jaminan batas penagihan dari Google.
- Akses demo memakai Secret TEST_ACCESS_CODE; pengujian tertutup, tidak ditujukan untuk publik. Kode akses yang pernah dibagikan di chat harus dirotasi sebelum penggunaan eksternal.
- Pengujian live end-to-end belum terverifikasi. Jangan menggunakan kartu fisik pelanggan atau menggabungkan kode legacy GitHub ke main sebelum audit serta tes.
