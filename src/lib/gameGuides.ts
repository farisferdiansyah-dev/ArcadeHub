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
      "Dua ubin dengan angka yang sama akan bergabung menjadi satu ubin bernilai ganda (contoh: 2 + 2 = 4, 4 + 4 = 8).",
      "Setiap kali ubin berpindah, satu ubin baru (2 atau 4) muncul secara acak di kotak kosong.",
    ],
    scoring: "Setiap penggabungan menambahkan nilai ubin hasil gabungan ke total skor Anda.",
    winCondition: "Mencapai ubin bernilai 2048 di papan.",
    gameOverCondition: "Seluruh 16 kotak papan penuh dan tidak ada lagi dua ubin bersebelahan yang bernilai sama.",
  },
  "canvas-breakout": {
    objective: "Hancurkan seluruh 24 balok di bagian atas layar menggunakan pantulan bola.",
    controls: [
      "Tombol Panah Kiri / Kanan atau gerakkan Mouse untuk menggeser papan pemantul (paddle).",
      "Tekan P untuk menjeda atau melanjutkan permainan.",
    ],
    rules: [
      "Pantulkan bola dengan papan pemantul agar tidak jatuh melewati batas bawah layar.",
      "Anda memulai permainan dengan 3 nyawa.",
      "Jika bola jatuh ke bawah, nyawa berkurang 1 dan bola kembali ke posisi awal selama nyawa masih tersisa.",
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
    winCondition: "Permainan bertipe tanpa akhir — kalahkan skor terbaik Anda sendiri!",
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
      "Setiap kali memakan makanan berwarna emas, panjang ular bertambah 1 segmen.",
    ],
    scoring: "Setiap makanan yang dimakan memberikan +10 poin.",
    winCondition: "Permainan bertipe klasik tanpa akhir — raih skor terbaik Anda!",
    gameOverCondition: "Kepala ular menabrak dinding arena atau menabrak tubuhnya sendiri.",
  },
};

export const CATEGORY_LABELS_ID: Record<string, string> = {
  puzzle: "Puzzle & Logika",
  arcade: "Arkade & Aksi",
  runner: "Lari Tanpa Akhir",
  classic: "Klasik",
};

export interface LocalizedGameText {
  title: string;
  description: string;
}

export const GAME_LOCALIZATION_ID: Record<string, LocalizedGameText> = {
  "2048": {
    title: "2048 — Gabungkan Angka",
    description:
      "Geser ubin bernomor untuk menggabungkan angka yang sama. Susun strategi dan capai angka 2048 sebelum papan penuh.",
  },
  "canvas-breakout": {
    title: "Canvas Breakout — Pemecah Balok",
    description:
      "Kendalikan papan pemantul untuk menjaga bola tetap bergerak dan hancurkan seluruh balok. Jangan sampai bola jatuh dan menghabiskan nyawamu.",
  },
  "chromium-dino": {
    title: "Dino Runner — Petualangan Dinosaurus",
    description:
      "Bantu dinosaurus melewati berbagai rintangan dengan melompat pada waktu yang tepat. Bertahanlah selama mungkin dan raih skor tertinggi.",
  },
  "retro-snake": {
    title: "Retro Snake — Ular Klasik",
    description:
      "Kendalikan ular untuk memakan makanan dan memperpanjang tubuhnya. Hindari dinding serta tubuh sendiri agar permainan tidak berakhir.",
  },
};

export function getLocalizedGameText(slug: string, fallbackTitle: string, fallbackDescription: string): LocalizedGameText {
  return GAME_LOCALIZATION_ID[slug] || {
    title: fallbackTitle,
    description: fallbackDescription,
  };
}
