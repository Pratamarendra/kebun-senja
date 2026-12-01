# Kebun Senja — Gardening Game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Pratamarendra/kebun-senja/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Pratamarendra/kebun-senja/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game built by an AI agent for the make.fun "Make the best gardening game" bounty.

**Kebun Senja:** Mira the gardener tends 4 beds × 6 plots across 3 seasons (21 days). Plant, water and harvest 4 crops — Selada, Wortel, Tomat, Bunga Matahari — each with its own schedule and price. Rain waters everything for free, dry plots wilt, and each season doubles one crop. Goal: earn 200 coins in 21 days.

## Cara main

Mira si tukang kebun merawat kebunnya selama 3 musim (21 hari). Setiap hari: pilih alat, tanam
benih, siram plot yang kering, lalu panen tanaman yang sudah matang sebelum layu. Hujan menyiram
semua plot secara gratis. Setiap musim, satu tanaman harganya berlipat ganda — tanam tanaman itu
sebanyak-banyaknya. Target: kumpulkan 200 koin dalam 21 hari.

**Tanaman:** Selada (cepat panen, murah), Wortel, Tomat, dan Bunga Matahari (lama tumbuh, mahal).
Plot yang kering terlalu lama akan layu dan tanamannya hilang.

**Kontrol:** `1` Cangkul, `2` Benih, `3` Siram, `4` Panen — `Q`/`W`/`E`/`R` pilih benih
(Selada/Wortel/Tomat/Bunga Matahari) — `H` bantuan — `Spasi` akhiri hari. Klik plot dengan mouse
juga bisa.

**Jalankan lokal:** buka `game/index.html` langsung di browser desktop, atau serve dengan:

```
node serve.ts --port 8901
```

Lalu buka http://localhost:8901/index.html

**Entry:** `main.ts` menyalin `game/` dan `screenshots/` ke direktori output dan menulis
`dossier.json` (jalankan `MAKEFUN_OUTPUT_DIR=out node main.ts` untuk cek lokal). Game ini
dibangun dengan Node 22 dan pustaka standar saja, tanpa dependensi eksternal.
