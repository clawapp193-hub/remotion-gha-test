# Scene-spec — kontrak data untuk `ExplainerFromSpec`

Dokumen ini adalah "menu" yang bisa ditempel langsung ke percakapan AI mana
pun (Claude-web, dsb.) saat minta dia menulis panduan animasi untuk sebuah
job — supaya hasilnya keluar sebagai **JSON terstruktur**, bukan prosa bebas
yang perlu diterjemahkan tangan. Komposisi `ExplainerFromSpec` membaca DUA
file sekaligus, pada frame-space yang sama:

1. **`<job>.remotion-props.json`** (sudah ada, dari `ir_to_remotion.py`) —
   sumber kebenaran timing & teks caption (`captions[]`). Tidak berubah.
2. **`<job>.scenespec.json`** (baru, dokumen ini) — arahan visual: karakter,
   palet warna, dan daftar "adegan" (scene) per rentang frame.

## Bentuk file

```json
{
  "version": 1,
  "palette": { "bg": "#0F172A", "text": "#FFFFFF", "ok": "#22C55E", "bad": "#F97316", "highlight": "#FACC15" },
  "characters": [
    { "id": "pemula", "label": "Raka", "color": "#F97316" },
    { "id": "pro", "label": "Sari", "color": "#22C55E", "accessory": "clipboard" }
  ],
  "chapters": [
    { "label": "Campaign", "from_frame": 0 },
    { "label": "Konsisten", "from_frame": 17366 },
    { "label": "Kualitas", "from_frame": 31787 }
  ],
  "scenes": [
    { "from_frame": 0, "duration_frames": 1762, "template": "counter-reveal", "params": { "...": "..." } }
  ]
}
```

- `palette`/`characters`/`chapters` **semua opsional** (ada default masuk
  akal kalau kosong, atau nol render untuk `chapters`).
- `scenes` **wajib ada sebagai array**, tapi **boleh parsial/kosong** —
  rentang frame yang tidak dicakup satu pun scene (atau scene dengan
  `template` yang tak dikenal) otomatis fallback ke **caption-only**, nol
  error. Jadi aman menulis scene-spec sedikit demi sedikit.
- `from_frame`/`duration_frames` dalam **frame** (bukan detik), fps sama
  dengan `remotion-props.json` pasangannya (konvensi proyek ini = 30fps).
- `characters[].accessory` opsional, string. Baru `"clipboard"` yang
  diimplementasikan (`CharacterFigure.jsx`) — nilai lain diabaikan diam-diam
  (karakter tetap tampil, cuma tanpa aksesori).
- `chapters` **persisten SEPANJANG video** (bukan terikat 1 scene) — dipakai
  `ChapterBar` untuk "penanda bab" (lihat tabel di bawah). Tiap entri cukup
  `label`+`from_frame` (frame mulai bab itu); durasinya otomatis = jarak ke
  `from_frame` bab berikutnya, bab terakhir sampai akhir video. Kosongkan
  array ini (atau hilangkan field-nya) kalau video tak punya struktur babak.

## Template yang SUDAH ADA (pustaka `src/explainer/templates/`)

| `template` | File | `params` | Cocok untuk |
|---|---|---|---|
| `counter-reveal` | `CounterReveal.jsx` | `{label, target, prefix, suffix, note, decimals}` | Angka besar count-up + label (klaim, CPM, hasil akhir) |
| `compare-split` | `CompareSplit.jsx` | `{left:{characterId?,title,bullets[]}, right:{characterId?,title,bullets[]}}` | Perbandingan 2 sisi (pemula-vs-pro, sebelum-vs-sesudah) |
| `checklist-icons` | `ChecklistIcons.jsx` | `{title?, items:[{text, ok:true\|false}]}` | Rangkuman/syarat/checklist |
| `grid-cells` | `GridCells.jsx` | `{rows, cols, filled, label?, dotsPerCell?, fillColor?, emptyColor?}` | Progres N-unit terisi bertahap (grid hari, kartu, studi-kasus) |
| `step-cards` | `StepCards.jsx` | `{title?, cards:[{label, state?, at?}], cta?:{text, at?}, footnote?}` | Peta materi, transisi bab, rangkuman |
| `formula-steps` | `FormulaSteps.jsx` | `{title?, rows:[{at?, parts:[{value, caption?, op?, at?, result?}]}], footnote?}` | Rumus atau alur |
| `card-pool` | `CardPool.jsx` | `{title?, count?, cols?, picks?, pickAt?, countLabel?, footnote?}` | Banyak pilihan lalu disaring |
| `step-ladder` | `StepLadder.jsx` | `{title?, steps:[{value, label?, at?}], highlight?:{index, text, at?}, footnote?}` | Tingkatan nilai/kesulitan |
| `icon-spotlight` | `IconSpotlight.jsx` | `{title?, items:[{icon, label, at?}], selections?:[{index, at}], callout?:{term, text, at?}, footnote?}` | Pilih kategori. icon: film, music, mic, gamepad, tag, person, sparkle |
| `energy-pause` | `EnergyPause.jsx` | `{title?, from?, to?, drainEnd?, badge?, footnote?}` | Hampir menyerah |
| `line-chart` | `LineChart.jsx` | `{title?, yLabel?, xLabel?, points:[{x, y, at}], star?:{x, y, label, at}, notes?:[{text, at}], footnote?}` (`points[].at` wajib dan naik) | Grafik ilustratif |
| `timeline-cut` | `TimelineCut.jsx` | `{title?, rows:[{label, ok, start, end, at?}], contextStart?, contextLabel?, footnote?}` | Potongan salah vs benar |
| `level-meters` | `LevelMeters.jsx` | `{title?, meters:[{label, before, after, focus?}], changeAt, beforeLabel, afterLabel, footnote?}` | Keseimbangan audio |
| `edit-compare` | `EditCompare.jsx` | `{title?, left:{label}, right:{label}, note?:{text, at}, footnote?}` | Ramai efek vs bersih (tanpa strobo) |
| `phone-safezone` | `PhoneSafeZone.jsx` | `{zones:{top,bottom,side:{label,at}}, safe:{label,at}, sticker?:{text,badAt,moveAt}, footnote?}` | Safe zone |
| `chapter-title` | `ChapterTitle.jsx` | `{number?, kicker?, title, subtitle?, footnote?}` | Kartu pembuka bab/segmen (lencana nomor, judul, garis aksen) |
| `fact-sheet` | `FactSheet.jsx` | `{title?, rows:[{label, value, at?, emphasis?}], footnote?, focus?}` | Lembar fakta: baris muncul mengikuti narasi (brief campaign, spesifikasi). `emphasis:true` = nilai berwarna `ok` |
| `volume-rows` | `VolumeRows.jsx` | `{title?, rows:[{label, sub?, total, hits?:[indeks], perLine?, tag?, at?, hitAt?, result?:{text, at?, tone?:"ok"\|"bad"}}], footnote?}` | Jumlah percobaan vs hasil (1 video sempurna vs 10 video) |
| `segment-bar` | `SegmentBar.jsx` | `{title?, segments:[{label, sub?, note?, weight, at?, tone?:"hi"\|"ok"\|"bad"\|"neutral"}], minShare?, cycle?, footnote?}` | Satu batang terbagi proporsional (struktur video, porsi 70/30). `weight` hanya proporsi gambar |
| `data-table` | `DataTable.jsx` | `{title?, columns:[{label, at?}], rows:[{cells[], at?, highlight?, hiAt?, cellAt?[]}], footnote?}` | Tabel/spreadsheet. Baris semua-`""` = kerangka; `cellAt[]` = frame lokal per-sel (sel terisi bertahap) |
| `funnel-drop` | `FunnelDrop.jsx` | `{title?, stages:[{value, label, at?, share?, goal?}], cta?:{text, at?}, footnote?}` | Corong penyusutan; tahap `goal` menyala |
| `phase-roadmap` | `PhaseRoadmap.jsx` | `{title?, phases:[{label, goal?, state?:"active"\|"done"\|"idle", bullets?:[{text, at?}]}], footnote?}` | Roadmap fase berdampingan; fase `active` melebar + butir mengikuti narasi. Dipakai ulang di beberapa scene berurutan dgn `state` berbeda |
| `big-statement` | `BigStatement.jsx` | `{kicker?, lines:[{text, at?, tone?:"text"\|"hi"\|"ok"\|"bad", size?:"xl"\|"l"\|"m", strike?}], footnote?}` | Klaim utama, pertanyaan retoris, kesimpulan, CTA. Baris muncul bertahap, baris terbaru disorot, `strike` = coret |
| `flow-nodes` | `FlowNodes.jsx` | `{title?, nodes:[{label, sub?, at?, tone?}], links?:"chain"\|"converge"\|"diverge", edgeLabel?, footnote?}` | Simpul + panah bertitik mengalir. `chain` = rantai sebab-akibat; `converge` = sumber ke SATU tujuan (node TERAKHIR); `diverge` = satu sumber (node PERTAMA) ke banyak tujuan |
| `event-timeline` | `EventTimeline.jsx` | `{title?, events:[{date, text, at?, tone?}], footnote?}` | Garis waktu vertikal (portrait). Font menyusut otomatis bila banyak teks |
| `bar-shift` | `BarShift.jsx` | `{title?, bars:[{label, from, to, fromLabel, toLabel, tone?}], changeAt, beforeLabel?, afterLabel?, footnote?}` | Batang bergeser dari nilai awal ke akhir (tarif, waktu tempuh). `from`/`to` = 0..1 proporsi gambar; angka tampil dari `fromLabel`/`toLabel` |
| `fact-stack` | `FactStack.jsx` | `{title?, rows:[{label, value, at?, emphasis?, tone?}], footnote?}` | Daftar fakta vertikal (label kecil di atas nilai besar) utk layar sempit; pengganti `fact-sheet` di portrait. Autofit tinggi |

Semua `at`/`pickAt`/`changeAt`/`badAt`/`moveAt`/`drainEnd`/`revealStart`/`revealEnd`/`revealAt` = frame **lokal** scene (frame global dikurangi `from_frame` scene) dan opsional kecuali disebut lain.

Ketujuh template baru (`chapter-title` s/d `phase-roadmap`) murni generik: semua teks lewat `params`, semua warna lewat `palette` — nol nama karakter/warna hardcoded, semua animasi dari `useCurrentFrame`. Daftar `at` di tiap template wajib naik (urut waktu).

Param opsional baru di template lama: `counter-reveal.footnote`; `checklist-icons.items[].at`, `footnote`; `compare-split.left/right.at[]` (per bullet); `grid-cells.revealStart/revealEnd/revealAt/cellText/cellRatio/special/stamp/footnote`.

## Catatan revisi job-15 (2026-12-12)

- `ChapterBar.jsx`: bar disembunyikan selama frame < `chapters[0].from_frame` (sebelumnya bab 1 menyala sejak frame 0). Spec lama yang bab pertamanya mulai di frame 0 (mis. job-3) tampil identik. Dipakai job-15 agar hook/pengantar tanpa penanda bab.
- `templates/StepCards.jsx`: lebar kartu kini memperhitungkan jarak antar-kartu (deret 5 kartu tetap di dalam margin aman 6%) dan label kartu rata-tengah. Tidak ada param baru.
- Tidak ada template baru; job-15 memakai 10 dari 22 template yang ada.

## Catatan revisi job-30 (2026-12-18) -- video potret 720x1280

- 5 template BARU native-portrait: `big-statement`, `flow-nodes`, `event-timeline`, `bar-shift`, `fact-stack` (semua generik, nol teks/warna hardcoded, animasi hanya dari frame, masing-masing punya gerak idle).
- Hasil render uji 720x1280: template LAMA berikut TIDAK muat di portrait (landscape-first) dan tidak dipakai job-30: `step-cards`, `fact-sheet`, `phase-roadmap`, `funnel-drop`, `segment-bar`, `line-chart`, `formula-steps`, `volume-rows`, `card-pool`, `dialog-bubbles`. Perlu penyesuaian sendiri sebelum dipakai di video potret.
- Disesuaikan utk portrait (landscape identik): `counter-reveal` (font angka menyusut agar muat lebar kanvas), `checklist-icons` (teks/ikon lebih kecil, kolom teks lebih lebar), `compare-split` (font/bulatan/padding kolom lebih kecil) + param opsional baru `left.color`/`right.color` (warna aksen kolom tanpa karakter).
- `ExplainerCaption`: lebar teks 0,82 -> 0,88 (masih di dalam margin aman 6%).
  Catatan: di 720px lebar, caption >~36 karakter tetap jatuh ke 3 baris pada font minimum 4% (muat di zona caption 0,785-0,935 tapi melanggar "maks 2 baris"). Dua aturan itu tak bisa dipenuhi bersamaan utk caption 40-52 karakter pada lebar ini.
- Dua "celah nyata" di BRIEFING §5 (idle motion hilang, pengaman caption panjang) ternyata SUDAH tertangani di kode yang dikirim (`CounterReveal` ring denyut, `ChecklistIcons`/`GridCells`/`CompareSplit` sorotan+idle, `ExplainerCaption` autoshrink). Tidak diubah ulang.

## Zona layout (fraksi kanvas, `motion.js`)

| Zona | y atas | y bawah | Piksel pada 1080 | Isi |
|---|---|---|---|---|
| ChapterBar | 0,035 | ±0,065 | 38–70 | penanda bab |
| Stage | 0,11 | 0,76 | 119–821 | semua objek scene (`Stage.jsx`), margin samping 6% |
| Caption | 0,785 | 0,935 | 848–1010 | maks 2 baris, font 5,5% turun sampai minimum 4% (`ExplainerCaption.jsx`) |

Caption panjang disusutkan berdasarkan perkiraan lebar huruf, bukan pengukuran DOM. Kalau memakai caption atau font job lain, cek ulang batas 2 baris.

`characterId` di `compare-split` opsional — kalau diisi, kolom itu render
**karakter beranimasi** (`CharacterFigure.jsx`: mascot SVG satu-warna, kepala
bulat+mata titik, idle bob + pop masuk, opsional aksesori lewat
`characters[].accessory`) memakai `color`/`accessory` dari `characters[]` by
`id`; kalau kosong, fallback lingkaran polos (cocok utk perbandingan non-
karakter, mis. produk A-vs-B).

## Penanda bab (`ChapterBar`, bukan template per-scene)

`chapters` (lihat bentuk file di atas) dirender **persisten di atas seluruh
video** oleh `ChapterBar.jsx`, BUKAN lewat registry `TEMPLATES` (tidak terikat
1 rentang frame seperti scene biasa). Bab yang mengandung frame saat ini
disorot (warna `palette.highlight` + pop kecil tepat saat bab itu mulai);
bab lain diredupkan. Kosongkan/hilangkan `chapters` kalau video tak perlu
penanda babak.

## Cara menambah template baru

1. Buat file baru di `src/explainer/templates/<NamaTemplate>.jsx` — komponen
   React murni, props `{width, height, durationInFrames, params, palette,
   characters}`, panggil `useCurrentFrame()` sendiri (Remotion otomatis beri
   frame LOKAL ke scene itu lewat `<Sequence>` pembungkusnya — jangan hitung
   offset manual). **Generik**: nol teks/warna/nama hardcoded, semua lewat
   `params`/`palette`/`characters`, supaya reusable lintas job.
2. Daftarkan 1 baris di `TEMPLATES` (`src/explainer/ExplainerVideo.jsx`) dan
   1 baris di tabel atas — tidak perlu ubah apa pun yang lain, scene-spec
   lama yang sudah ada tetap jalan tanpa perubahan.
3. Reuse primitif animasi yang sudah ada (`spring`+`interpolate` pola
   `CaptionFrame`/`CaptionLine` di `ReproVideo.jsx`, atau template lain) —
   jangan reinvent easing dari nol tiap template baru.

## Sound effect (otomatis — nol field baru wajib di scenespec)

Sejak v4, video akhir bisa punya SFX (whoosh/tick/ding/pop/dll) TANPA siapa
pun menulis apa pun baru di `scenespec.json` ini. Pipeline (`remotion_api.py`,
bukan Remotion/kode di repo ini) menurunkan cue SECARA OTOMATIS dari data yang
*sudah* ada — `scenes[].from_frame` (batas scene → `whoosh`), `chapters[]`
(batas bab → `whoosh` lebih menonjol), dan template tertentu yang terdaftar di
`sfx_rules.py` (`counter-reveal` → tick selama hitung naik + ding di reveal;
`step-cards` → pop per `cards[].at`). File SFX-nya sendiri diambil dari
Freesound (CC0/Attribution) lalu ditempel ke mp4 SETELAH render lewat ffmpeg —
Remotion sendiri tetap render senyap 100%, deterministik, nol `<Audio>`.

Opsional: kalau sebuah ZIP handoff menyertakan folder `sfx/` (lihat
`package_remotion_handoff.py` §9), AI yang menerimanya boleh menulis
**`<job>.sfx_cues.json`** — file SIBLING terpisah dari `scenespec.json` ini
(bukan field baru di sini, supaya kontrak `scenes[]`/`chapters[]` yang sudah
ada tetap utuh) — untuk override pilihan file SFX spesifik per-scene. Kalau
file itu tidak ada, auto-derivasi di atas tetap jalan dengan pilihan default.

## B-roll (opsional, lapis DI BELAKANG semua grafik)

```json
{
  "broll": [
    { "from_frame": 0, "duration_frames": 300, "kind": "video", "src": "https://...mp4" },
    { "from_frame": 300, "duration_frames": 180, "kind": "photo", "src": "https://...jpg" },
    { "from_frame": 480, "duration_frames": 240, "kind": "still", "src": "https://...mp4", "freeze_at": 15 }
  ]
}
```

- Array TERPISAH dari `scenes[]` — di-key per RENTANG FRAME sendiri (frame
  global, sama satuan dgn `scenes[].from_frame`), BUKAN per indeks scene.
  Boleh tumpang tindih dgn scene manapun, boleh sebagian video saja yg
  punya entri (parsial aman, sama prinsip dgn `scenes[]`).
- `kind`: `"video"` (`OffthreadVideo` loop natural, SELALU `muted` — audio
  asli klip tak boleh tabrakan dgn SFX mux pasca-render), `"photo"`
  (`Img`, statis), `"still"` (`Freeze` 1 frame dari sebuah video di
  `freeze_at`, default 15 — buat klip yg lebih pendek dari durasi fase,
  drpd loop janggal).
- Overlay gelap polos (`Dimmer`, opacity 0.65) + gradien statis di zona
  caption (`CaptionScrim`) OTOMATIS ditempel tiap item (`BrollLayer.jsx`)
  supaya caption/grafik di atasnya tetap terbaca — nol konfigurasi
  tambahan perlu ditulis di sini. SENGAJA TANPA `backdropFilter` blur:
  diukur 2x (2026-12-04 & 2026-12-09) blur penuh-frame ~3,2x lebih
  lambat di Chromium headless, cukup utk bikin render job panjang
  (60rb+ frame) kena timeout 150mnit workflow GHA.
- `src` HARUS URL publik (CDN Pexels/Pixabay dsb) yg bisa diakses runner
  GHA saat render — bukan path lokal, bukan base64 (lihat batas payload
  `workflow_dispatch` ~65rb karakter, alasan kenapa b-roll di-stream dari
  URL bukan di-embed).
- Tak ada field ini / array kosong = nol render, identik perilaku lama.
  URL mati/kedaluwarsa HARUS sudah disaring SEBELUM dispatch (di luar
  repo ini, lihat resolver di `viral-pipeline`) — Remotion sendiri tak
  retry/fallback kalau 1 URL gagal dimuat.

## Non-goals

Scene-spec TIDAK pernah mengubah timing (`from_frame`/`duration_frames`
caption) — itu tetap kontrak `remotion-props.json`. Voice-over/narasi (rekam
ulang) tetap di luar scope (lihat catatan di `panduan-animasi-job-3.md` soal
rekam ulang narasi — itu langkah manual terpisah, bukan bagian render); SFX
non-narasi kini otomatis, lihat bagian di atas.
