# Lipat Batik (Batik Fold)

Puzzle melipat, memberi malam, dan mencelup kain. Tujuan: rilis di playgama.ai, lalu katalog Playgama dan YouTube Playables.

## Aturan
- Tiru pola target. Aksi: lipat, cap malam, celup. Tiap aksi satu langkah; undo gratis.
- Malam mengunci warna di bawahnya. Warna menumpuk (kuning + biru = hijau, ketiganya = cokelat). Tiap pewarna sekali pakai.
- Bintang: 3 jika langkah = jalur terpendek, 2 jika lebih 1-2 langkah, selain itu 1.

## Isi
Enam bab, masing-masing 10 level: Cap Pertama, Lipatan, Tumpukan, Kain Berwarna, Tiga Warna, Mahakarya.
Tes membuktikan setiap level bisa selesai dan angka terpendeknya benar. Kain yang sudah berwarna tidak boleh memakai warna yang juga ditawarkan di level itu, karena pembuktian solver bergantung padanya.

## Iklan dan petunjuk
- Interstitial: hanya saat menekan Lanjut, mulai setelah level 3. Jeda minimal 60 detik diatur SDK.
- Petunjuk: mulai dengan 3, +3 per bab selesai, +3 dari iklan berhadiah yang sukarela. Jika portal tidak punya iklan berhadiah, petunjuk gratis.
- Iklan yang gagal atau macet lebih dari 6 detik tidak menghentikan game.

## Kode
| Bagian | Isi |
|---|---|
| `src/core/` | Aturan, solver, progres (tanpa tampilan) |
| `src/levels/` | 60 level sebagai resep |
| `src/platform/` | Satu-satunya file yang mengenal Playgama Bridge |
| `src/ui/` | Layar, gambar, suara, teks |
| `vendor/` | Playgama Bridge 2.5.3 (LGPL), tidak diubah |
| `audio/`, `fonts/` | Aset beserta `CREDITS.md` |
| `scripts/` | Server lokal, pembuat level, pembuat ZIP |
| `covers/` | Gambar sampul untuk halaman portal |

## Perintah
- `npm start`: main di http://localhost:5173
- `npm run phone`: main dari HP di Wi-Fi yang sama, buka alamat yang muncul
- `npm test`: tes aturan, level, progres, dan SDK
- `npm run build`: tes, periksa syarat portal, lalu buat `dist/batik-fold.zip`

## Sebelum dikirim
- [ ] Coba di iPhone dan Android asli, termasuk suaranya
- [ ] Gambar diolah oleh orang (syarat Playgama: tidak boleh 100% buatan AI)
- [ ] Akun developer.playgama.com dan perjanjiannya dibaca
- [ ] Cek merek "Batik Fold" dan "Lipat Batik"
- [ ] Rating usia IARC (untuk YouTube)
