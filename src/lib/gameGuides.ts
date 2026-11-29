import { GAME_REGISTRY } from "./gameRegistry";

export interface GameGuide {
  objective: string;
  controls: string[];
  rules: string[];
  scoring: string;
  winCondition: string;
  gameOverCondition: string;
}

export const GAME_GUIDES: Record<string, GameGuide> = {
  "2048": {
    objective: "Gabungkan ubin bernomor sama hingga mencapai ubin 2048.",
    controls: [
      "Tombol Panah (Atas, Bawah, Kiri, Kanan) atau WASD untuk menggeser semua ubin.",
      "Klik tombol Mulai Lagi kapan saja untuk mengulang papan.",
    ],
    rules: [
      "Setiap gerakan menggeser seluruh ubin ke arah yang dipilih.",
      "Dua ubin dengan angka yang sama akan bergabung menjadi satu ubin bernilai ganda.",
      "Setiap kali ubin berpindah, satu ubin baru (2 atau 4) muncul secara acak di kotak kosong.",
    ],
    scoring: "Setiap penggabungan menambahkan nilai ubin hasil gabungan ke total skor Anda.",
    winCondition: "Mencapai ubin bernilai 2048 di papan.",
    gameOverCondition: "Seluruh 16 kotak papan penuh dan tidak ada lagi gerakan yang sah.",
  },
  "canvas-breakout": {
    objective: "Hancurkan seluruh 24 balok di bagian atas layar menggunakan pantulan bola.",
    controls: [
      "Tombol Panah Kiri / Kanan atau gerakkan Mouse untuk menggeser papan pemantul.",
      "Tekan P untuk menjeda atau melanjutkan permainan.",
    ],
    rules: [
      "Pantulkan bola dengan papan pemantul agar tidak jatuh melewati batas bawah layar.",
      "Anda memulai permainan dengan 3 nyawa.",
    ],
    scoring: "Setiap balok yang hancur memberikan +10 poin.",
    winCondition: "Seluruh balok di layar berhasil dihancurkan.",
    gameOverCondition: "Semua nyawa (3 nyawa) telah habis.",
  },
  "chromium-dino": {
    objective: "Berlari sejauh mungkin dan hindari setiap rintangan yang datang.",
    controls: [
      "Tekan Spasi, Panah Atas, atau klik area permainan untuk melompat.",
      "Tekan Spasi saat Game Over untuk langsung bermain lagi.",
    ],
    rules: [
      "Karakter berlari otomatis ke depan dengan rintangan yang terus berdatangan.",
      "Lompati setiap rintangan tepat waktu sebelum bertabrakan.",
    ],
    scoring: "Skor bertambah secara otomatis setiap kali Anda berhasil melewati rintangan.",
    winCondition: "Permainan tanpa akhir — kalahkan skor terbaik Anda sendiri!",
    gameOverCondition: "Karakter menabrak rintangan.",
  },
  "retro-snake": {
    objective: "Makan makanan sebanyak mungkin untuk memperpanjang ular dan mencetak skor tertinggi.",
    controls: [
      "Tombol Panah atau WASD untuk mengubah arah gerak ular.",
      "Tekan P untuk menjeda atau melanjutkan permainan.",
    ],
    rules: [
      "Ular bergerak terus-menerus dan tidak dapat berbalik arah 180 derajat secara langsung.",
      "Setiap makanan menambah panjang ular 1 segmen.",
    ],
    scoring: "Setiap makanan yang dimakan memberikan +10 poin.",
    winCondition: "Permainan klasik tanpa akhir — raih skor terbaik Anda!",
    gameOverCondition: "Kepala ular menabrak dinding arena atau tubuhnya sendiri.",
  },
  "maze-chaser": {
    objective: "Kumpulkan seluruh titik energi dan permata merah di setiap level labirin.",
    controls: ["Tombol Panah atau WASD untuk bergerak.", "Gunakan D-Pad sentuh di perangkat mobile.", "Tekan P untuk jeda."],
    rules: ["Hindari bot penjaga berwarna merah.", "Mengambil permata merah membuat Anda kebal sementara dan dapat melumpuhkan bot penjaga."],
    scoring: "Titik energi +10, permata merah +50, bot penjaga +100, selesai level +200.",
    winCondition: "Selesaikan seluruh level labirin dengan mengumpulkan semua titik energi.",
    gameOverCondition: "Seluruh 3 nyawa habis akibat tertangkap bot penjaga.",
  },
  "space-defender": {
    objective: "Hancurkan gelombang musuh ruang angkasa dan kalahkan Bos Komando di gelombang kelipatan 3.",
    controls: ["Panah Kiri/Kanan atau A/D untuk bergerak.", "Spasi untuk menembak.", "Gunakan tombol sentuh di layar mobile."],
    rules: ["Hindari tembakan musuh dan jangan biarkan musuh mencapai bagian bawah arena.", "Setiap gelombang baru meningkatkan jumlah dan kecepatan musuh."],
    scoring: "Musuh reguler +25 poin, Bos Komando +250 poin.",
    winCondition: "Bertahan selama mungkin dan kalahkan sebanyak mungkin gelombang musuh.",
    gameOverCondition: "HP pesawat habis (3 HP) atau musuh menembus pertahanan bawah.",
  },
  minesweeper: {
    objective: "Buka seluruh kotak aman tanpa mengenai satu pun ranjau.",
    controls: ["Klik Kiri untuk membuka sel.", "Klik Kanan atau aktifkan Mode Bendera untuk menandai ranjau."],
    rules: ["Klik pertama selalu dijamin aman.", "Angka pada sel menunjukkan jumlah ranjau di 8 kotak sekitarnya.", "Sel bernilai 0 otomatis membuka area kosong di sekitarnya (flood-fill)."],
    scoring: "Skor dihitung berdasarkan tingkat kesulitan dan kecepatan penyelesaian.",
    winCondition: "Seluruh sel tanpa ranjau berhasil dibuka.",
    gameOverCondition: "Membuka sel yang berisi ranjau.",
  },
  "block-puzzle": {
    objective: "Susun balok jatuh hingga membentuk baris penuh untuk menghapusnya.",
    controls: ["Panah Kiri/Kanan atau A/D untuk menggeser.", "Panah Atas atau W untuk memutar.", "Spasi untuk jatuh cepat (hard drop).", "Tekan P untuk jeda."],
    rules: ["Baris horizontal yang terisi penuh akan langsung terhapus.", "Kecepatan jatuh balok meningkat setiap beberapa baris yang terhapus."],
    scoring: "Menghapus 1–4 baris sekaligus memberikan 100 hingga 1600 poin.",
    winCondition: "Raih skor tertinggi sebelum papan penuh.",
    gameOverCondition: "Balok baru tidak lagi muat di bagian atas papan.",
  },
  "sky-hopper": {
    objective: "Lompati platform langit setinggi mungkin tanpa terjatuh.",
    controls: ["Panah Kiri/Kanan atau A/D untuk mengarahkan karakter.", "Gunakan tombol Kiri/Kanan di mobile.", "Tekan P untuk jeda."],
    rules: ["Karakter otomatis memantul ke atas setiap mendarat di atas platform.", "Platform merah bergerak ke kiri dan kanan saat ketinggian bertambah."],
    scoring: "Skor bertambah sesuai ketinggian maksimum yang dicapai.",
    winCondition: "Permainan tanpa akhir — pecahkan rekor ketinggian pribadi Anda.",
    gameOverCondition: "Karakter jatuh melewati batas bawah layar.",
  },
  chess: {
    objective: "Skakmat raja lawan dalam duel strategi catur penuh.",
    controls: ["Klik atau ketuk bidak milik Anda untuk melihat langkah legal.", "Klik petak bertanda titik merah untuk melangkah."],
    rules: ["Mendukung seluruh aturan catur resmi: rokade, en passant, promosi pion, skak, skakmat, stalemate, aturan 50 langkah, dan remis materi kurang.", "Tersedia mode Lawan AI dan mode 2 Pemain lokal."],
    scoring: "Kemenangan skakmat memberikan skor hingga 1000 poin berdasarkan efisiensi jumlah langkah.",
    winCondition: "Raja lawan berada dalam posisi skakmat.",
    gameOverCondition: "Raja Anda terkena skakmat atau permainan berakhir remis.",
  },
  sokoban: {
    objective: "Dorong seluruh peti ke atas titik tujuan (×) di setiap level gudang.",
    controls: ["Tombol Panah atau WASD untuk bergerak dan mendorong peti.", "Tekan Z atau tombol Undo untuk membatalkan langkah.", "Gunakan D-Pad sentuh di mobile."],
    rules: ["Anda hanya dapat mendorong satu peti sekaligus dan tidak dapat menarik peti.", "Peti yang sudah berada di titik tujuan berubah warna menjadi merah."],
    scoring: "Skor dihitung dari efisiensi total langkah untuk menamatkan seluruh level.",
    winCondition: "Seluruh peti menempati semua titik tujuan di semua level.",
    gameOverCondition: "Tidak ada batas nyawa — gunakan Undo atau Ulang jika peti terjebak.",
  },
  nonogram: {
    objective: "Isi sel papan berdasarkan petunjuk angka baris dan kolom untuk mengungkap gambar piksel.",
    controls: ["Klik Kiri untuk mengisi sel.", "Klik Kanan atau aktifkan Mode Silang (×) untuk menandai sel kosong."],
    rules: ["Setiap angka menunjukkan panjang blok sel terisi secara berurutan pada baris atau kolom tersebut.", "Tersedia 3 tingkat kesulitan: Mudah (5×5), Sedang (6×6), dan Sulit (7×7)."],
    scoring: "Skor berdasarkan tingkat kesulitan dikurangi penalti kesalahan isi.",
    winCondition: "Seluruh sel terisi persis sesuai pola gambar tersembunyi.",
    gameOverCondition: "Permainan berakhir saat teka-teki berhasil dipecahkan.",
  },
  "pong-duel": {
    objective: "Cetak 5 poin lebih dulu dengan memantulkan bola melewati pemantul lawan.",
    controls: ["Pemain 1: W / S (atau tombol sentuh Atas/Bawah di mobile).", "Pemain 2 (mode 2P): Panah Atas / Bawah.", "Tekan P untuk jeda."],
    rules: ["Kecepatan bola meningkat sedikit setiap kali memantul dari pemantul.", "Tersedia mode 1P vs AI dan mode 2 Pemain lokal."],
    scoring: "Setiap gol memberi +1 poin pertandingan (100 skor per poin P1).",
    winCondition: "Mencapai 5 poin terlebih dahulu.",
    gameOverCondition: "Lawan (AI atau Pemain 2) mencapai 5 poin terlebih dahulu.",
  },
  "memory-match": {
    objective: "Temukan seluruh pasangan kartu simbol bergaya manga dengan langkah dan waktu seminimal mungkin.",
    controls: ["Klik atau ketuk dua kartu untuk membaliknya."],
    rules: ["Jika simbol cocok, kartu tetap terbuka.", "Jika tidak cocok, kartu otomatis tertutup kembali.", "Pilih 3 tingkat kesulitan: 6, 8, atau 10 pasang."],
    scoring: "Skor dihitung dari jumlah pasangan, efisiensi langkah, dan kecepatan waktu.",
    winCondition: "Semua pasangan kartu berhasil ditemukan.",
    gameOverCondition: "Permainan selesai saat seluruh pasangan cocok.",
  },
  "type-rush": {
    objective: "Ketik kata sebanyak dan seakurat mungkin dalam batas waktu 45 detik.",
    controls: ["Ketik langsung kata yang tampil di layar menggunakan keyboard atau papan ketik mobile."],
    rules: ["Kata otomatis berganti setelah seluruh huruf diketik dengan benar.", "Tingkat kesulitan kata meningkat otomatis setelah kata ke-7 dan ke-16."],
    scoring: "Setiap kata benar memberikan poin sesuai panjang kata plus bonus tingkat kesulitan.",
    winCondition: "Raih WPM, akurasi, dan skor tertinggi sebelum waktu habis.",
    gameOverCondition: "Timer 45 detik mencapai 0.",
  },
};

export const CATEGORY_LABELS_ID: Record<string, string> = {
  puzzle: "Puzzle & Logika",
  arcade: "Arkade & Aksi",
  runner: "Lari Tanpa Akhir",
  classic: "Klasik",
  strategy: "Strategi",
  casual: "Kasual & Keterampilan",
};

export interface LocalizedGameText {
  title: string;
  description: string;
}

export const GAME_LOCALIZATION_ID: Record<string, LocalizedGameText> = Object.fromEntries(
  GAME_REGISTRY.map((g) => [g.slug, { title: g.titleId, description: g.descriptionId }])
);

export function getLocalizedGameText(
  slug: string,
  fallbackTitle: string,
  fallbackDescription: string
): LocalizedGameText {
  return (
    GAME_LOCALIZATION_ID[slug] || {
      title: fallbackTitle,
      description: fallbackDescription,
    }
  );
}
