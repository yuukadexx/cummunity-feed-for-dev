# CFD — Community Feed for Developers

Connect. Share. Build Together.

Platform komunitas developer untuk 10–30 anggota: showcase proyek, direktori developer, feed, diskusi, kolaborasi, layanan, acara, dan area admin. Dibuat dengan HTML, CSS, dan JavaScript ES Modules tanpa framework dan tanpa build step.

## Menjalankan

**Utama:** `index.html` (versi modular, source di `js/` dan `css/`). ES Modules tidak jalan lewat `file://`, jadi jalankan lewat server statis:

```bash
cd cfd
python3 -m http.server 8080      # atau: npx serve .
```

**Tanpa server:** klik dua kali `standalone.html` (versi satu file hasil gabungan, hanya untuk pratinjau cepat; tidak ikut berubah kalau `js/` atau `css/` diedit).

Buka http://localhost:8080. Untuk hosting, unggah seluruh folder ini ke hosting statis mana pun (routing memakai hash, tidak perlu konfigurasi server).

## Tiga role

| Role | Cara mendapat akun | Bisa apa | Akun demo |
|---|---|---|---|
| Admin | Dibuat Admin lain | Semua fitur member, buat akun, moderasi, tugaskan permintaan | Arman Hardiansyah, Rizki Mustofa |
| Member | **Hanya dibuat Admin** (Admin → Anggota → Tambah akun) | Komunitas, diskusi, proyek, layanan, menanggapi permintaan | Salman Alfarizi |
| Client | Daftar sendiri (`#/register`) | Cari developer, ajukan website, pantau status, kirim pesan. Tidak bisa masuk komunitas | Dewi Anggraini |

## Pesanan, pembayaran, dan chat proyek

1. Client memilih developer dan mengirim permintaan.
2. Developer mengirim penawaran (harga dan ruang lingkup).
3. Client membayar (**simulasi**, tidak ada uang yang berpindah). Langsung terkonfirmasi.
4. Pengerjaan dimulai dan sesi chat proyek terbuka.
5. Developer menyerahkan hasil lewat **Serahkan hasil** (di halaman pesanan atau chat proyek): tautan/file hasil, tujuan, teknologi, fitur. Client meminta revisi atau mengonfirmasi selesai sambil memberi rating.
6. Chat tetap aktif 7 hari, lalu menjadi arsip hanya-baca.

Chat hanya bisa dibuka client dan developer proyek tersebut (Admin pun tidak). Pesan tidak bisa diubah atau dihapus lewat aplikasi. Lampiran maksimal 400 KB. Aturannya ada di `js/orders.js`.

## Jasa, harga, katalog, dan notifikasi

- Setiap jasa punya nama, deskripsi, kategori, teknologi, harga, **metode harga** (Harga tetap / Negotiable), segmen pasar (pelajar, personal/UMKM, business, professional, enterprise), dan status aktif. Segmen hanya label cakupan; developer bebas menentukan harga.
- Beranda client (`/client`) menampilkan **satu kartu per jasa aktif** dari semua developer, dengan pencarian dan filter (kategori, rentang harga, metode harga, spesialisasi, segmen). Daftar permintaan client ada di `/client/requests`.
- **Harga tetap**: tombol "Pesan sekarang", tanpa tawar-menawar. Pesanan langsung dibuat dengan harga jasa, lalu client membayar.
- **Negotiable**: client mengajukan harga; pihak yang belum menjawab dapat menerima, menawar balik, atau menolak. Setelah sepakat, pesanan dibuat dengan harga itu. Harga selalu diambil dari data jasa/negosiasi, bukan dari isian formulir.
- Lonceng notifikasi (client dan developer) menampilkan jumlah belum dibaca, panel dengan kategori dan waktu, tandai dibaca, dan "lihat semua". Angka ikut berubah setiap data tersimpan.
- Rating yang dikirim client **otomatis** tampil di profil developer (judul, hasil, fitur, teknologi, bintang, ulasan) sebagai "Verified Client", tanpa nama client. Ulasan lama yang dulu tidak dicentang tetap privat.
- Semua tetap simulasi frontend: tidak ada backend, pembayaran sungguhan, atau pengiriman ke server.

## Penyerahan hasil, kolaborasi, dan lain-lain

- Penyerahan hasil: satu formulir pendek yang terisi dari pesanan, draf otomatis tersimpan, wajib tautan atau file. File maksimal **25 MB**; isinya disimpan di IndexedDB browser ini (simulasi, tidak diunggah), hanya nama dan ukurannya yang masuk data aplikasi. File besar hanya bisa dibuka di browser yang sama.
- Kolaborasi: anggota yang diterima masuk **Ruang tim** (anggota, daftar tugas, diskusi). Hanya tim yang melihatnya.
- Follow, like, dan daftar acara hanya membuat satu notifikasi per orang. Tidak bisa mengikuti akun sendiri.

## Verifikasi email, dompet, dan penarikan

- Setiap akun harus memverifikasi email sebelum masuk area member, client, atau admin. Kode 6 digit ditampilkan di layar (simulasi), disimpan di memori saja.
- Member mengatur metode penerimaan di **Dompet**. Hanya 4 digit terakhir nomor yang disimpan.
- Saldo = nilai proyek selesai dikurangi penarikan. Penarikan minimal Rp50.000 diproses di **Penarikan dana** oleh Admin lain (tidak bisa menyetujui penarikan sendiri).

## Selesai otomatis, sengketa, dan biaya platform

- Hasil yang sudah diserahkan otomatis selesai setelah 7 hari tanpa konfirmasi, revisi, atau sengketa. Client tetap bisa memberi rating setelahnya.
- Client atau developer bisa mengajukan sengketa selama pesanan dikerjakan atau diperiksa. Admin yang bukan pihak pesanan memutuskan: refund penuh, sebagian, dana untuk developer, atau lanjut dikerjakan.
- Biaya platform diatur Admin di **Penarikan dana** (bawaan 0%, maksimal 30%), dipotong dari developer, dan dikunci per pesanan saat penawaran dibuat.

## Data akun

`js/data/migrate.js` memperbarui data lama tanpa reset. Sepuluh akun contoh yang memiliki proyek demo digantikan oleh akun di `ROSTER` (peta `REPLACES`), beserta proyek, layanan, dan aktivitasnya. Akun lain tidak diubah. Salinan data sebelum migrasi disimpan di `cfd.data.backup`.

## Struktur

```text
index.html
assets/        favicon dan font (Inter, JetBrains Mono, disertai lisensi)
css/           variables, reset, typography, layout, components, pages, responsive
js/
  app.js       daftar rute, aturan akses, bingkai halaman
  router.js    hash routing
  state.js     store, validasi data, aturan visibilitas
  storage.js   localStorage (namespace cfd.*) dengan fallback memori
  i18n.js      t(), tx(), format Intl
  i18n/dictionary.js   kamus terpusat [id, en, ja]
  theme.js     dark / light / system
  orders.js    aturan pesanan, pembayaran, chat, dan rating
  data/seed.js data fiktif tiga bahasa
  data/migrate.js  pembaruan data tanpa reset
  components/  dom, ui, domain, shell, cover, icons
  pages/       satu modul per area
```

## Menambah teks

Tambahkan satu baris `'kunci': ['Indonesia', 'English', '日本語']` di `js/i18n/dictionary.js`, lalu panggil `t('kunci')`. Nilai di dalam data contoh memakai `{ id, en, ja }` dan dibaca dengan `tx()`.

## Penyimpanan

Kunci yang dipakai: `cfd.data`, `cfd.data.backup`, `cfd.session`, `cfd.prefs`, `cfd.lang`, `cfd.theme`, `cfd.accent`. Tidak ada password, token, atau OTP. Reset lewat **Pengaturan → Reset data demo**.

## Batasan (frontend saja)

- **Verifikasi email, dompet, dan penarikan juga simulasi**: tidak ada email terkirim atau uang berpindah.
- **Pembayaran hanya simulasi.** Tidak ada payment gateway, dana yang ditahan, atau refund.
- **Hak akses chat dan larangan ubah/hapus pesan hanya berlaku di tampilan.** Data tetap bisa dibaca dan diubah lewat alat pengembang browser, dan hilang jika data browser dihapus atau demo direset.
- Client dan developer hanya bisa saling berkirim pesan jika memakai browser yang sama (bergantian akun).
- Selesai otomatis baru diterapkan saat aplikasi dibuka atau dipakai, karena tidak ada server yang berjalan di latar.
- Sengketa tidak bisa diajukan setelah proyek selesai. Refund hanya simulasi.

- **Login dan peran admin hanya simulasi**, bukan keamanan. Siapa pun bisa membaca dan mengubah data di browsernya.
- **Draf dan profil privat hanya disembunyikan di tampilan.** Datanya tetap ada di JavaScript yang diunduh pengunjung.
- Data tidak dibagikan antar pengguna atau perangkat. Ajuan client hanya terlihat oleh developer jika login di browser yang sama.
- Pratinjau dalam bingkai terbatas (sandbox) tidak menyimpan data setelah dimuat ulang dan bisa memblokir tautan eksternal serta `mailto:`.
- Formulir kontak tidak mengirim apa pun ke server; hanya menyiapkan `mailto:`. Alamat email pengirim tidak disimpan.
- Anggota contoh bawaan, proyek, rating berlabel "Data contoh", dan tautan `example.com` bersifat fiktif. Sepuluh akun di daftar akun memakai nama asli, tetapi bio, pengalaman, kontak `example.com`, proyek, dan ratingnya masih data contoh: ganti sebelum dipublikasikan.
- Konten yang ditulis pengguna tidak diterjemahkan otomatis.
- Notifikasi "Sebutan" hanya berisi data contoh; `@nama` belum diurai.
- Kotak pencarian di topbar workspace mencari proyek publik.

Untuk dipakai komunitas sungguhan, diperlukan backend: autentikasi, otorisasi di server, database, penyimpanan berkas, dan pengiriman email.
