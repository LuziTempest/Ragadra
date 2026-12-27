# Ragadra

Latihan harian sebagai petualangan RPG: setiap latihan adalah quest, target naik mengikuti progresmu. Dibuat dengan Next.js dan tersambung dua arah ke Google Sheets.

Aplikasi langsung bisa dipakai tanpa Google Sheets; datanya tersimpan di browser. Setelah disambungkan, riwayat yang ada ikut terkirim.

## 1. Coba di komputer

Perlu [Node.js](https://nodejs.org) versi 20.9 atau lebih baru. Buka terminal di folder ini:

```
npm install
npm run dev
```

Buka http://localhost:3000.

## 2. Siapkan Google Sheets

1. Buka https://sheets.new dan beri nama, misalnya "Ragadra".
2. Pilih **Ekstensi > Apps Script**. Hapus isi yang ada, lalu tempel seluruh isi `google-sheets/Code.gs`. Simpan.
3. Di bagian atas, pilih fungsi **siapkan**, lalu klik **Jalankan**. Google meminta izin untuk skripmu sendiri: pilih akunmu. Izinnya mencakup spreadsheet, membuat file spreadsheet untuk orang lain, dan mengirim email kode verifikasi. Kalau muncul "Google belum memverifikasi aplikasi ini", klik **Lanjutan**, lalu lanjutkan ke proyekmu.
4. Di log eksekusi muncul **SHEETS_SECRET**. Salin kodenya.
5. Klik **Deploy > Deployment baru**, pilih jenis **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
6. Klik **Deploy**, lalu salin **URL aplikasi web** yang berakhiran `/exec`.

"Siapa saja" diperlukan supaya Vercel bisa memanggil skrip. Skrip menolak semua permintaan tanpa kode rahasia, jadi jangan bagikan kode itu.

## 3. Deploy ke Vercel

Cara paling singkat, dari folder ini:

```
npx vercel
```

Atau unggah folder ini ke repositori GitHub, lalu pilih **Add New > Project** di Vercel. Tidak ada pengaturan build yang perlu diubah.

Setelah itu buka **Settings > Environment Variables** di proyek Vercel dan isi:

| Nama | Isi |
|---|---|
| `SHEETS_URL` | URL dari langkah 2.6 |
| `SHEETS_SECRET` | Kode dari langkah 2.4 |
| `APP_PIN` | PIN pengelola pilihanmu, minimal 8 karakter |

Lalu deploy ulang (`npx vercel --prod`, atau tombol **Redeploy**). Buka alamatnya, tekan **Mulai dan masuk**, masukkan PIN, selesai.

## Sesi, peraga, dan gambar

- **Mulai sesi** di halaman Quest memandu latihan satu per satu: peraga, hitungan set, waktu istirahat, lalu centang otomatis.
- **Kitab** berisi 22 peraga latihan dengan tempo yang bisa diatur, delapan pahlawan, dua belas monster, benda, dan tempat.
- **Atur > Gambar dan tokoh** mengatur apa saja yang tampil dan bergerak. Pilihannya disimpan per perangkat.

## Akun untuk orang lain

- Orang lain membuka alamat yang sama, menekan **Buat PIN baru**, mengisi email, lalu memasukkan kode 6 angka yang dikirim ke email itu. PIN-nya dibuat otomatis dan hanya tampil sekali.
- Lupa PIN: ulangi dengan email yang sama. PIN dan sesi lama langsung mati, progres tetap ada.
- Setiap orang punya file spreadsheet sendiri di Google Drive pengelola, bernama "Ragadra - nama". Pengelola bisa membukanya, dan halaman pendaftaran memberi tahu hal ini.
- Pengelola masuk dengan `APP_PIN`. Di Atur > **Petualang lain**, pengelola bisa memblokir akun dan menutup pendaftaran.
- Batas: 25 orang, 40 email kode per hari, 5 PIN salah mengunci alamat internet itu 15 menit. Angkanya ada di `google-sheets/Code.gs`.
- Yang disimpan di lembar tersembunyi **Pengguna** hanya sidik PIN, bukan PIN aslinya. Jangan ganti `SHEETS_SECRET`, karena semua PIN orang lain ikut tidak berlaku.

## Pasang di HP

Buka alamat `.vercel.app`-mu di HP, lalu:

- Android (Chrome): Atur > **Pasang Ragadra**, atau menu titik tiga > **Tambahkan ke layar utama** > **Instal**
- iPhone (Safari): tombol Bagikan > **Tambahkan ke Layar Utama**

Setelah dibuka sekali dengan internet, aplikasi bisa dibuka dan dicentang tanpa internet. Perubahannya dikirim ke spreadsheet saat online lagi.

## Menyesuaikan latihan

| Yang ingin diubah | Caranya |
|---|---|
| Satu hari saja | Quest > **Ubah**, lalu pilih "Hanya hari ini". Bisa mengganti jenis, target, urutan, menambah, atau menghapus. |
| Seterusnya | Tombol yang sama, pilih "Setiap ...". Atau Atur > **Isi latihan**. |
| Latihan buatan sendiri | **Tambah latihan > Buat sendiri**. "Naik tiap berhasil" mengatur kenaikannya; 0 berarti tetap. |
| Jogging, futsal, atau aktivitas lain di luar to-do | **Catat aktivitas lain**. Isi lama, jarak, dan tanggalnya. |
| Kembali ke awal | Atur > Isi latihan > **Kembalikan ke bawaan** |

Aktivitas di luar to-do sepanjang 20 menit atau lebih membuat hari itu dihitung tercapai.

## Quest, XP, dan emas

- Semua hadiah dihitung dari riwayat centang, jadi selalu cocok di semua perangkat dan spreadsheet. Melepas centang juga menarik kembali XP-nya.
- Setiap minggu ada satu monster. Hari yang tuntas, termasuk istirahat, menyerang 20 HP; 5 hari cukup untuk mengalahkannya. Kalau lolos, tidak ada hukuman.
- Emas ditukar di halaman **Hadiah** dengan hadiah buatanmu sendiri.
- Angka XP, emas, monster, gelar, dan lencana: `lib/rpg.ts`
- Suasana, warna, ukuran tulisan, jenis huruf, ketebalan, jarak, dan animasi: Atur > **Tampilan**, disimpan per perangkat

Halaman **Dasbor** menampilkan angka penting, XP mingguan, pembagian sesi, atribut petualang, jejak harian, tangga latihan, hari terkuat, dan menit aerobik.

## Isi spreadsheet

| Lembar | Isi |
|---|---|
| Harian | To-do dengan kotak centang, hari ini paling atas. Mencentang di sini ikut mengubah aplikasi. |
| Ringkasan | Satu baris per hari: persen selesai, rasa latihan, alasan istirahat, catatan |
| Jadwal | Rencana minggu ini |
| Dasbor | Level, XP, emas, monster, rekap 12 minggu, dan dua grafik |

- Daftar hari ini muncul di spreadsheet setelah aplikasi dibuka hari itu.
- Centang dari spreadsheet muncul di aplikasi dalam satu menit, atau langsung saat aplikasi dibuka kembali.
- Ubah hanya kolom **Selesai**. Kolom lain dikelola aplikasi.
- Tanpa internet, centang tetap tersimpan di perangkat dan dikirim saat tersambung lagi.

## Kalau ada masalah

| Pesan | Perbaikan |
|---|---|
| Google tidak mengizinkan akses | Ulangi langkah 2.5, pastikan aksesnya **Siapa saja** |
| SHEETS_SECRET tidak cocok | Di spreadsheet: menu **Ragadra > Lihat kode rahasia**, salin ke Vercel, deploy ulang |
| Skrip di spreadsheet masih versi lama | Tempel ulang isi `Code.gs`, simpan, lalu **Deploy > Kelola deployment > Edit > Versi baru** |
| Kode verifikasi tidak terkirim | Jalankan lagi fungsi **siapkan** dan setujui izin email, lalu deploy versi baru |
| Mengubah `Code.gs` tapi tidak berpengaruh | **Deploy > Kelola deployment > Edit > Versi baru** |

## Mengubah program

- Gerakan, tangga tingkat, dan jadwal bawaan: `lib/program.ts`
- Aturan naik, istirahat, dan rentetan: `lib/engine.ts`
- Dasar riset setiap aturan: `docs/RISET.md`
- Jalankan `npm test` setelah mengubah aturan.

## Kredit

Gambar tokoh, monster, latihan, benda, dan pemandangan berasal dari paket "Elemen Kesatria" dan tersimpan di `public/aset`. Nama dan daftarnya ada di `lib/aset.ts`. Strip gerakan berisi frame mendatar: pahlawan dan monster 340 × 340, latihan 300 × 300.
