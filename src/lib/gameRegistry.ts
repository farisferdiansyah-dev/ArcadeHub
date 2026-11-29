import { Category, Game, GameSourceType } from "@/types";

export type GameRuntimeType =
  | "static_html5"
  | "react_component"
  | "html5_canvas"
  | "wasm";

export type GamePlatform = "desktop" | "mobile" | "tablet";

export interface GameRegistryEntry {
  id: string;
  slug: string;
  title: string;
  titleId: string;
  description: string;
  descriptionId: string;
  category: string; // category slug
  categoryId: string;
  thumbnail: string;
  runtime: GameRuntimeType;
  playUrl: string;
  embedAllowed: boolean;
  sourceType: GameSourceType;
  sourceRepository: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  controls: string[];
  supportedPlatforms: GamePlatform[];
  version: string;
  isPublished: boolean;
  isFeatured: boolean;
  popularityScore: number;
}

export const REGISTRY_CATEGORIES: Category[] = [
  {
    id: "c0000001-0000-0000-0000-000000000001",
    name: "Puzzle & Logic",
    slug: "puzzle",
    description: "Challenging mental puzzles, grid logic, and sliding number games.",
    icon: "puzzle-piece",
    createdAt: "2026-11-24T00:00:00Z",
    updatedAt: "2026-11-24T00:00:00Z",
  },
  {
    id: "c0000001-0000-0000-0000-000000000002",
    name: "Arcade & Action",
    slug: "arcade",
    description: "Fast-paced maze, shooting, paddle ball, and reflex arcade games.",
    icon: "gamepad",
    createdAt: "2026-11-24T00:00:00Z",
    updatedAt: "2026-11-24T00:00:00Z",
  },
  {
    id: "c0000001-0000-0000-0000-000000000003",
    name: "Endless Runner",
    slug: "runner",
    description: "Obstacle avoidance, platform jumping, and reflex runner games.",
    icon: "gauge",
    createdAt: "2026-11-24T00:00:00Z",
    updatedAt: "2026-11-24T00:00:00Z",
  },
  {
    id: "c0000001-0000-0000-0000-000000000004",
    name: "Classic",
    slug: "classic",
    description: "Retro computing history and early browser arcade titles.",
    icon: "trophy",
    createdAt: "2026-11-24T00:00:00Z",
    updatedAt: "2026-11-24T00:00:00Z",
  },
  {
    id: "c0000001-0000-0000-0000-000000000005",
    name: "Strategy",
    slug: "strategy",
    description: "Turn-based tactical board games and strategic challenges.",
    icon: "crown",
    createdAt: "2026-11-29T00:00:00Z",
    updatedAt: "2026-11-29T00:00:00Z",
  },
  {
    id: "c0000001-0000-0000-0000-000000000006",
    name: "Casual & Skill",
    slug: "casual",
    description: "Memory, typing speed, and quick browser skill games.",
    icon: "sparkles",
    createdAt: "2026-11-29T00:00:00Z",
    updatedAt: "2026-11-29T00:00:00Z",
  },
];

const ARCADEHUB_REPO = "https://github.com/farisferdiansyah-dev/ArcadeHub";
const MIT_URL = "https://opensource.org/licenses/MIT";

export const GAME_REGISTRY: GameRegistryEntry[] = [
  // --- 4 EXISTING PUBLISHED GAMES (IDs & slugs preserved verbatim) ---
  {
    id: "a0000001-0000-0000-0000-000000000001",
    slug: "2048",
    title: "2048",
    titleId: "2048 — Gabungkan Angka",
    description: "Join the numbers and get to the 2048 tile! A beloved open-source sliding puzzle.",
    descriptionId:
      "Geser ubin bernomor untuk menggabungkan angka yang sama. Susun strategi dan capai angka 2048 sebelum papan penuh.",
    category: "puzzle",
    categoryId: "c0000001-0000-0000-0000-000000000001",
    thumbnail: "artwork:2048",
    runtime: "static_html5",
    playUrl: "/games/2048/index.html",
    embedAllowed: true,
    sourceType: "open_source",
    sourceRepository: "https://github.com/gabrielecirulli/2048",
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "Gabriele Cirulli",
    controls: ["Tombol Panah / WASD", "Geser Sentuh (Mobile)"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "1.0.0",
    isPublished: true,
    isFeatured: true,
    popularityScore: 89.5,
  },
  {
    id: "a0000001-0000-0000-0000-000000000002",
    slug: "canvas-breakout",
    title: "Canvas Breakout",
    titleId: "Canvas Breakout — Pemecah Balok",
    description: "Classic brick breaking paddle arcade game built on pure HTML5 Canvas.",
    descriptionId:
      "Kendalikan papan pemantul untuk menjaga bola tetap bergerak dan hancurkan seluruh balok. Jangan sampai bola jatuh dan menghabiskan nyawamu.",
    category: "arcade",
    categoryId: "c0000001-0000-0000-0000-000000000002",
    thumbnail: "artwork:canvas-breakout",
    runtime: "static_html5",
    playUrl: "/games/breakout/index.html",
    embedAllowed: true,
    sourceType: "open_source",
    sourceRepository: "https://github.com/end3r/Gamedev-Canvas-tutorial",
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "Andrzej Mazur / MDN Web Docs",
    controls: ["Panah Kiri/Kanan", "Mouse / Sentuh"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "1.0.0",
    isPublished: true,
    isFeatured: true,
    popularityScore: 72.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000003",
    slug: "chromium-dino",
    title: "Dino Runner",
    titleId: "Dino Runner — Petualangan Dinosaurus",
    description: "The iconic browser offline dinosaur obstacle runner with cacti and pterodactyls.",
    descriptionId:
      "Bantu dinosaurus melewati berbagai rintangan dengan melompat pada waktu yang tepat. Bertahanlah selama mungkin dan raih skor tertinggi.",
    category: "runner",
    categoryId: "c0000001-0000-0000-0000-000000000003",
    thumbnail: "artwork:chromium-dino",
    runtime: "static_html5",
    playUrl: "/games/dino/index.html",
    embedAllowed: true,
    sourceType: "open_source",
    sourceRepository: "https://chromium.googlesource.com/chromium/src",
    license: "BSD-3-Clause",
    licenseUrl: "https://opensource.org/licenses/BSD-3-Clause",
    attribution: "The Chromium Authors",
    controls: ["Spasi / Panah Atas", "Ketuk Layar"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "1.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 95.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000004",
    slug: "retro-snake",
    title: "Retro Snake",
    titleId: "Retro Snake — Ular Klasik",
    description: "Maneuver the growing snake, consume food, and avoid colliding into walls.",
    descriptionId:
      "Kendalikan ular untuk memakan makanan dan memperpanjang tubuhnya. Hindari dinding serta tubuh sendiri agar permainan tidak berakhir.",
    category: "classic",
    categoryId: "c0000001-0000-0000-0000-000000000004",
    thumbnail: "artwork:retro-snake",
    runtime: "static_html5",
    playUrl: "/games/snake/index.html",
    embedAllowed: true,
    sourceType: "open_source",
    sourceRepository: "https://github.com/patorjk/JavaScript-Snake",
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "Patrick Gillespie (patorjk)",
    controls: ["Tombol Panah / WASD", "P untuk Jeda"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "1.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 64.5,
  },

  // --- 11 NEW ORIGINAL ARCADEHUB 2.0 GAMES ---
  {
    id: "a0000001-0000-0000-0000-000000000006",
    slug: "maze-chaser",
    title: "Maze Chaser",
    titleId: "Maze Chaser — Pelari Labirin",
    description: "Collect all energy pellets across multi-level mazes while outsmarting patrolling chaser bots.",
    descriptionId:
      "Kumpulkan seluruh koin energi di dalam labirin multi-level sambil menghindari kejaran bot penjaga yang cerdas.",
    category: "arcade",
    categoryId: "c0000001-0000-0000-0000-000000000002",
    thumbnail: "artwork:maze-chaser",
    runtime: "html5_canvas",
    playUrl: "/games/maze-chaser",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Panah / WASD", "D-Pad Sentuh"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 84.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000007",
    slug: "space-defender",
    title: "Space Defender",
    titleId: "Space Defender — Penjaga Galaksi",
    description: "Pilot a starfighter through escalating enemy waves and defeat armored command bosses.",
    descriptionId:
      "Kemudikan pesawat tempur menghadapi gelombang musuh yang makin cepat dan kalahkan kapal bos berlapis baja.",
    category: "arcade",
    categoryId: "c0000001-0000-0000-0000-000000000002",
    thumbnail: "artwork:space-defender",
    runtime: "html5_canvas",
    playUrl: "/games/space-defender",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Panah Kiri/Kanan atau A/D", "Spasi untuk Menembak", "Tombol Sentuh"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 86.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000008",
    slug: "minesweeper",
    title: "Minesweeper",
    titleId: "Minesweeper — Penyapu Ranjau",
    description: "Classic deduction grid with recursive flood-fill reveals, flagging, and three difficulty levels.",
    descriptionId:
      "Buka seluruh kotak aman dengan deduksi angka, tandai lokasi ranjau dengan bendera, dan pilih tiga tingkat kesulitan.",
    category: "puzzle",
    categoryId: "c0000001-0000-0000-0000-000000000001",
    thumbnail: "artwork:minesweeper",
    runtime: "react_component",
    playUrl: "/games/minesweeper",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Klik Kiri Buka", "Klik Kanan / Mode Bendera"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 81.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000009",
    slug: "block-puzzle",
    title: "Block Puzzle",
    titleId: "Block Puzzle — Susun Balok",
    description: "Rotate and drop falling tetrominoes to clear horizontal lines as speed intensifies.",
    descriptionId:
      "Putar dan jatuhkan balok jatuh untuk melengkapi baris penuh. Semakin banyak baris terhapus, semakin cepat ritme permainan.",
    category: "puzzle",
    categoryId: "c0000001-0000-0000-0000-000000000001",
    thumbnail: "artwork:block-puzzle",
    runtime: "html5_canvas",
    playUrl: "/games/block-puzzle",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Panah Kiri/Kanan Geser", "Panah Atas Putar", "Spasi Jatuh Cepat"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 88.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000010",
    slug: "sky-hopper",
    title: "Sky Hopper",
    titleId: "Sky Hopper — Lompat Langit",
    description: "Bounce across rising and moving sky platforms with crisp gravity physics and a mid-air boost.",
    descriptionId:
      "Lompati platform langit yang naik dan bergerak dengan fisika gravitasi presisi serta boost udara untuk meraih ketinggian maksimal.",
    category: "runner",
    categoryId: "c0000001-0000-0000-0000-000000000003",
    thumbnail: "artwork:sky-hopper",
    runtime: "html5_canvas",
    playUrl: "/games/sky-hopper",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Panah Kiri/Kanan / A/D", "Spasi Boost Udara", "Tombol Sentuh"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 76.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000011",
    slug: "chess",
    title: "Chess",
    titleId: "Catur — Duel Strategi",
    description: "Complete rules chess with castling, en passant, promotion, checkmate, draws, and local or AI play.",
    descriptionId:
      "Catur lengkap dengan aturan legal penuh: rokade, en passant, promosi pion, skakmat, remis, serta mode 2 pemain atau lawan AI.",
    category: "strategy",
    categoryId: "c0000001-0000-0000-0000-000000000005",
    thumbnail: "artwork:chess",
    runtime: "react_component",
    playUrl: "/games/chess",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Klik / Ketuk Bidak & Petak Tujuan"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 91.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000012",
    slug: "sokoban",
    title: "Sokoban",
    titleId: "Sokoban — Dorong Peti",
    description: "Push crates onto target tiles across handcrafted warehouse puzzles with step undo.",
    descriptionId:
      "Dorong seluruh peti ke titik tujuan di gudang teka-teki multi-level dengan fitur batal langkah (undo) dan penghitung langkah.",
    category: "puzzle",
    categoryId: "c0000001-0000-0000-0000-000000000001",
    thumbnail: "artwork:sokoban",
    runtime: "react_component",
    playUrl: "/games/sokoban",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Panah / WASD", "Z untuk Undo", "D-Pad Sentuh"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 78.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000013",
    slug: "nonogram",
    title: "Nonogram",
    titleId: "Nonogram — Teka-Teki Piksel",
    description: "Decode row and column numeric clues to reveal hidden monochrome pixel art across difficulty levels.",
    descriptionId:
      "Pecahkan petunjuk angka pada baris dan kolom untuk mengungkap gambar piksel tersembunyi di berbagai tingkat kesulitan.",
    category: "puzzle",
    categoryId: "c0000001-0000-0000-0000-000000000001",
    thumbnail: "artwork:nonogram",
    runtime: "react_component",
    playUrl: "/games/nonogram",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Klik Kiri Isi Sel", "Klik Kanan / Mode X Tandai Kosong"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 75.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000014",
    slug: "pong-duel",
    title: "Pong Duel",
    titleId: "Pong Duel — Tenis Meja Retro",
    description: "Classic two-paddle arena supporting solo matches against AI or local 2-player duels.",
    descriptionId:
      "Duel pantulan bola klasik dengan dua pemantul. Mainkan sendiri melawan AI adaptif atau berdua langsung di satu perangkat.",
    category: "arcade",
    categoryId: "c0000001-0000-0000-0000-000000000002",
    thumbnail: "artwork:pong-duel",
    runtime: "html5_canvas",
    playUrl: "/games/pong-duel",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["W/S (Pemain 1)", "Panah Atas/Bawah (Pemain 2)", "Tombol Sentuh"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 79.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000015",
    slug: "memory-match",
    title: "Memory Match",
    titleId: "Memory Match — Cocokkan Kartu",
    description: "Flip monochrome manga symbol cards, match every pair, and beat your best move count and time.",
    descriptionId:
      "Balik kartu simbol bergaya manga, temukan semua pasangan yang sama secepat mungkin dengan jumlah langkah paling sedikit.",
    category: "casual",
    categoryId: "c0000001-0000-0000-0000-000000000006",
    thumbnail: "artwork:memory-match",
    runtime: "react_component",
    playUrl: "/games/memory-match",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Klik / Ketuk Kartu"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 74.0,
  },
  {
    id: "a0000001-0000-0000-0000-000000000016",
    slug: "type-rush",
    title: "Type Rush",
    titleId: "Type Rush — Kebut Ketik",
    description: "Type rapidly advancing words with real-time WPM, accuracy tracking, and progressive difficulty.",
    descriptionId:
      "Uji kecepatan dan ketepatan mengetik kata yang terus bertambah sulit dengan perhitungan WPM dan akurasi secara langsung.",
    category: "casual",
    categoryId: "c0000001-0000-0000-0000-000000000006",
    thumbnail: "artwork:type-rush",
    runtime: "react_component",
    playUrl: "/games/type-rush",
    embedAllowed: true,
    sourceType: "authorized_embed",
    sourceRepository: ARCADEHUB_REPO,
    license: "MIT",
    licenseUrl: MIT_URL,
    attribution: "ArcadeHub Original",
    controls: ["Keyboard Ketik Langsung", "Input Mobile"],
    supportedPlatforms: ["desktop", "tablet", "mobile"],
    version: "2.0.0",
    isPublished: true,
    isFeatured: false,
    popularityScore: 77.0,
  },

  // --- UNPUBLISHED GAME (preserved for compliance test coverage) ---
  {
    id: "a0000001-0000-0000-0000-000000000005",
    slug: "hextris",
    title: "Hextris",
    titleId: "Hextris",
    description: "Fast-paced hexagonal puzzle game inspired by Tetris. (Pending legal GPL-3.0 copyleft clearance).",
    descriptionId: "Game puzzle heksagonal (menunggu tinjauan lisensi GPL-3.0).",
    category: "puzzle",
    categoryId: "c0000001-0000-0000-0000-000000000001",
    thumbnail: "artwork:hextris",
    runtime: "static_html5",
    playUrl: "https://hextris.io/",
    embedAllowed: true,
    sourceType: "open_source",
    sourceRepository: "https://github.com/Hextris/hextris",
    license: "GPL-3.0",
    licenseUrl: "https://www.gnu.org/licenses/gpl-3.0.en.html",
    attribution: "Logan Engstrom & Garrett Finucane",
    controls: ["Panah Kiri/Kanan"],
    supportedPlatforms: ["desktop"],
    version: "1.0.0",
    isPublished: false,
    isFeatured: false,
    popularityScore: 0.0,
  },
];

const VALID_RUNTIMES = new Set<GameRuntimeType>([
  "static_html5",
  "react_component",
  "html5_canvas",
  "wasm",
]);

export interface RegistryValidationResult {
  valid: boolean;
  errors: string[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateGameRegistry(
  entries: GameRegistryEntry[] = GAME_REGISTRY
): RegistryValidationResult {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const categoryBySlug = new Map(REGISTRY_CATEGORIES.map((c) => [c.slug, c]));

  for (const g of entries) {
    if (!g.id || !UUID_RE.test(g.id)) errors.push(`Invalid UUID id '${g.id}' for slug '${g.slug}'`);
    if (seenIds.has(g.id)) errors.push(`Duplicate game id '${g.id}'`);
    seenIds.add(g.id);

    if (!g.slug || !/^[a-z0-9-]+$/.test(g.slug)) {
      errors.push(`Invalid slug '${g.slug}'`);
    }
    if (seenSlugs.has(g.slug)) errors.push(`Duplicate slug '${g.slug}'`);
    seenSlugs.add(g.slug);

    if (!VALID_RUNTIMES.has(g.runtime)) {
      errors.push(`Invalid runtime '${g.runtime}' on '${g.slug}'`);
    }
    const cat = categoryBySlug.get(g.category);
    if (!cat) {
      errors.push(`Unknown category '${g.category}' on '${g.slug}'`);
    } else if (g.categoryId !== cat.id) {
      errors.push(`Mismatched categoryId '${g.categoryId}' for '${g.slug}' (expected '${cat.id}')`);
    }
    if (!g.title.trim() || !g.description.trim()) {
      errors.push(`Missing title/description on '${g.slug}'`);
    }
    if (!g.playUrl || !g.playUrl.trim()) {
      errors.push(`Missing playUrl on '${g.slug}'`);
    }
    if (!g.thumbnail || (!g.thumbnail.startsWith("artwork:") && !g.thumbnail.startsWith("/"))) {
      errors.push(`Invalid thumbnail '${g.thumbnail}' on '${g.slug}'`);
    }
    if (!g.license.trim() || !g.attribution.trim()) {
      errors.push(`Missing license/attribution on '${g.slug}'`);
    }
    if (!g.sourceRepository.trim() || !g.licenseUrl.trim()) {
      errors.push(`Missing sourceRepository/licenseUrl on '${g.slug}'`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function toPlatformGame(entry: GameRegistryEntry): Game {
  const category = REGISTRY_CATEGORIES.find((c) => c.slug === entry.category);
  return {
    id: entry.id,
    title: entry.title,
    slug: entry.slug,
    description: entry.description,
    categoryId: entry.categoryId,
    sourceType: entry.sourceType,
    playUrl: entry.playUrl,
    embedAllowed: entry.embedAllowed,
    thumbnailUrl: entry.thumbnail,
    bannerUrl: null,
    author: entry.attribution,
    license: entry.license,
    sourceCodeUrl: entry.sourceRepository,
    viewCount: 0,
    playCount: 0,
    popularityScore: entry.popularityScore,
    isPublished: entry.isPublished,
    metadata: {
      runtime: entry.runtime,
      controls: entry.controls,
      supportedPlatforms: entry.supportedPlatforms,
      version: entry.version,
      isFeatured: entry.isFeatured,
      licenseUrl: entry.licenseUrl,
    },
    createdAt: "2026-11-29T00:00:00Z",
    updatedAt: "2026-11-29T00:00:00Z",
    category,
  };
}

export function getPublishedRegistryEntries(): GameRegistryEntry[] {
  return GAME_REGISTRY.filter((g) => g.isPublished);
}

export function getFeaturedRegistryEntries(): GameRegistryEntry[] {
  return GAME_REGISTRY.filter((g) => g.isPublished && g.isFeatured);
}

export function getRegistryEntryBySlug(slug: string): GameRegistryEntry | null {
  return GAME_REGISTRY.find((g) => g.isPublished && g.slug === slug) || null;
}

export function getRegistryEntryById(id: string): GameRegistryEntry | null {
  return GAME_REGISTRY.find((g) => g.isPublished && g.id === id) || null;
}

