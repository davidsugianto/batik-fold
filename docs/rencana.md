# Batik Fold

Puzzle melipat, memberi malam, dan mencelup kain. Tujuan: rilis di playgama.ai, lalu katalog Playgama dan YouTube Playables.

## Aturan
- Tiru pola target. Aksi: lipat, cap malam, celup. Tiap aksi satu langkah; undo gratis.
- Malam mengunci warna di bawahnya. Warna menumpuk (kuning + biru = hijau, ketiganya = cokelat). Tiap pewarna sekali pakai.
- Bintang: 3 jika langkah = jalur terpendek, 2 jika lebih 1-2 langkah, selain itu 1.

## Isi
Enam bab, masing-masing 10 level: Cap Pertama, Lipatan, Tumpukan, Kain Berwarna, Tiga Warna, Mahakarya.
Tes membuktikan setiap level bisa selesai dan angka terpendeknya benar. Kain yang sudah berwarna tidak boleh memakai warna yang juga ditawarkan di level itu, karena pembuktian solver bergantung padanya.

## Pemain baru
- Pertama kali membuka game: langsung masuk level 1, tanpa layar judul. Tangan pemandu menunjukkan langkah berikutnya di level 1 dan lipatan pertama di level 11.
- Tombol muncul bertahap: Undo dan Lorod setelah 1 level selesai, Petunjuk setelah 2, Ulang setelah 3. Di level 1, Undo muncul kalau langkahnya buntu dan Lorod muncul kalau polanya sudah cocok.
- Data yang dicatat lewat SDK: `tutorial_completed`, `level_result`, `wrong_reveal`, `daily_result`, `item_earned`, `motif_changed`, dan `screen_opened`. Isinya hanya angka permainan, tanpa data pribadi.

## Pola Harian
- Satu puzzle per tanggal (waktu lokal pemain), sama untuk semua orang. Terbuka setelah 10 level selesai. Senin paling mudah, Minggu paling sulit.
- 371 puzzle (53 per hari) ada di `src/levels/daily-data.js`, dibuat oleh `scripts/make-daily.mjs`. Tidak ada yang berulang dalam setahun, dan tes membuktikan semuanya bisa selesai.
- Hitungan hari tidak pernah hangus. Hari yang terlewat dalam enam hari terakhir bisa dimainkan setelah iklan berhadiah, atau gratis kalau portal tidak punya iklan itu.
- Hadiah: 1 petunjuk per hari yang pertama kali selesai, dan barang Butik setelah 7, 14, dan 30 hari.

## Butik
- Sembilan barang: satu per bab yang tamat (tas, selendang, kemeja, kipas, payung, gaun) dan tiga dari Pola Harian (bantal, lentera, layang-layang).
- Motifnya dari pola yang sudah diselesaikan pemain, dan bisa diganti. Tidak ada koin atau pembelian.
- Kepemilikan dihitung dari bintang dan hari yang tersimpan, jadi pemain lama langsung mendapat barangnya.

## Iklan dan petunjuk
- Interstitial: hanya saat menekan Lanjut, mulai setelah level 3, dan setelah Pola Harian selesai. Jeda minimal 60 detik diatur SDK.
- Petunjuk: mulai dengan 3, +3 per bab selesai, +1 per Pola Harian, +3 dari iklan berhadiah yang sukarela. Jika portal tidak punya iklan berhadiah, petunjuk gratis.
- Iklan yang gagal atau macet lebih dari 6 detik tidak menghentikan game.

## Suara di iPhone
Mode senyap iPhone mematikan Web Audio. `src/ui/sound.js` meminta mode `playback` supaya suara tetap terdengar; pemain bisa mematikannya di Pengaturan.

## Kode
| Bagian | Isi |
|---|---|
| `src/core/` | Aturan, solver, progres (tanpa tampilan) |
| `src/levels/` | 60 level dan paket Pola Harian sebagai resep |
| `src/platform/` | Satu-satunya file yang mengenal Playgama Bridge |
| `src/ui/` | Layar, gambar, suara, teks |
| `vendor/` | Playgama Bridge 2.5.3 (LGPL), tidak diubah |
| `audio/`, `fonts/` | Aset beserta `CREDITS.md` |
| `scripts/` | Server lokal, pembuat level, pembuat ZIP |
| `covers/` | Gambar sampul untuk halaman portal |

## Perintah
- `npm start`: main di http://localhost:5173
- `npm run phone`: main dari HP di Wi-Fi yang sama, buka alamat yang muncul
- `npm test`: tes aturan, level, Pola Harian, Butik, progres, suara, dan SDK
- `npm run build`: tes, periksa syarat portal, lalu buat `dist/batik-fold.zip`

## Sebelum dikirim
- [ ] Coba di iPhone dan Android asli, termasuk suaranya
- [ ] Gambar diolah oleh orang (syarat Playgama: tidak boleh 100% buatan AI)
- [ ] Akun developer.playgama.com dan perjanjiannya dibaca
- [ ] Cek merek "Batik Fold"
- [ ] Rating usia IARC (untuk YouTube)
