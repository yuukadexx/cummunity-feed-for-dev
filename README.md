# CFD — Community Feed for Developers

Connect. Share. Build Together.

Platform komunitas developer untuk 10–30 anggota: showcase proyek, direktori developer, feed, diskusi, kolaborasi, layanan, acara, dan area admin. Dibuat dengan HTML, CSS, dan JavaScript ES Modules tanpa framework dan tanpa build step.

## Menjalankan

ES Modules tidak jalan lewat `file://`, jadi gunakan server statis:

```bash
cd cfd
python3 -m http.server 8080      # atau: npx serve .
```

Buka http://localhost:8080. Untuk hosting, unggah seluruh folder ini ke hosting statis mana pun (routing memakai hash, tidak perlu konfigurasi server).

## Tiga role

| Role | Cara mendapat akun | Bisa apa | Akun demo |
|---|---|---|---|
| Admin | Dibuat Admin lain | Semua fitur member, buat akun, moderasi, tugaskan permintaan | Arman Hardiansyah |
| Member | **Hanya dibuat Admin** (Admin → Anggota → Tambah akun) | Komunitas, diskusi, proyek, layanan, menanggapi permintaan | Rizki Mustofa |
| Client | Daftar sendiri (`#/register`) | Cari developer, ajukan website, pantau status, kirim pesan. Tidak bisa masuk komunitas | Dewi Anggraini |

Alur ajuan: Client mengajukan → developer (atau Admin untuk permintaan tim) menerima notifikasi → status Terkirim → Ditinjau → Dikerjakan → Selesai/Ditolak, dengan percakapan di halaman yang sama.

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
  data/seed.js data fiktif tiga bahasa
  components/  dom, ui, domain, shell, cover, icons
  pages/       satu modul per area
```

## Menambah teks

Tambahkan satu baris `'kunci': ['Indonesia', 'English', '日本語']` di `js/i18n/dictionary.js`, lalu panggil `t('kunci')`. Nilai di dalam data contoh memakai `{ id, en, ja }` dan dibaca dengan `tx()`.

## Penyimpanan

Kunci yang dipakai: `cfd.data`, `cfd.session`, `cfd.prefs`, `cfd.lang`, `cfd.theme`, `cfd.accent`. Tidak ada password, token, atau OTP. Reset lewat **Pengaturan → Reset data demo**.

## Batasan (frontend saja)

- **Login dan peran admin hanya simulasi**, bukan keamanan. Siapa pun bisa membaca dan mengubah data di browsernya.
- **Draf dan profil privat hanya disembunyikan di tampilan.** Datanya tetap ada di JavaScript yang diunduh pengunjung.
- Data tidak dibagikan antar pengguna atau perangkat. Ajuan client hanya terlihat oleh developer jika login di browser yang sama.
- Pratinjau dalam bingkai terbatas (sandbox) tidak menyimpan data setelah dimuat ulang dan bisa memblokir tautan eksternal serta `mailto:`.
- Formulir kontak tidak mengirim apa pun ke server; hanya menyiapkan `mailto:`. Alamat email pengirim tidak disimpan.
- Seluruh anggota, proyek, dan tautan `example.com` bersifat fiktif.
- Konten yang ditulis pengguna tidak diterjemahkan otomatis.
- Notifikasi "Sebutan" hanya berisi data contoh; `@nama` belum diurai.
- Kotak pencarian di topbar workspace mencari proyek publik.

Untuk dipakai komunitas sungguhan, diperlukan backend: autentikasi, otorisasi di server, database, penyimpanan berkas, dan pengiriman email.
