import crypto from "node:crypto";

const SESSION_TOKEN_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours max
const RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_SUBMISSIONS_PER_WINDOW = 15;
const MIN_GAME_COOLDOWN_MS = 3_000; // 3 seconds between submissions per game

// Ephemeral fallback secret for local dev / test environments when SCORE_SESSION_SECRET is unset
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getSigningSecret(): string {
  return (
    process.env.SCORE_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    EPHEMERAL_FALLBACK_SECRET
  );
}

export interface SignedSessionPayload {
  userId: string;
  gameSlug: string;
  sessionId: string;
  issuedAt: number;
}

export function issueSessionToken(
  userId: string,
  gameSlug: string
): { sessionId: string; sessionToken: string; issuedAt: number } {
  const issuedAt = Date.now();
  const nonce = crypto.randomBytes(8).toString("hex");
  const sessionId = `${gameSlug}-${issuedAt}-${nonce}`;
  const payload: SignedSessionPayload = { userId, gameSlug, sessionId, issuedAt };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return {
    sessionId,
    sessionToken: `${encoded}.${sig}`,
    issuedAt,
  };
}

export function verifySessionToken(
  token: string,
  expectedUserId: string,
  expectedGameSlug: string,
  claimedDurationSeconds: number
): { valid: boolean; reason?: string; payload?: SignedSessionPayload } {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Format token sesi tidak valid." };
  }
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigA = Buffer.from(providedSig);
  const sigB = Buffer.from(expectedSig);
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return { valid: false, reason: "Tanda tangan token sesi tidak cocok." };
  }

  let parsed: SignedSessionPayload;
  try {
    parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "Payload token sesi rusak." };
  }

  if (parsed.userId !== expectedUserId) {
    return { valid: false, reason: "Kepemilikan token sesi tidak sesuai pengguna." };
  }
  if (parsed.gameSlug !== expectedGameSlug) {
    return { valid: false, reason: "Token sesi tidak cocok dengan game yang dikirim." };
  }

  const elapsedMs = Date.now() - parsed.issuedAt;
  if (elapsedMs < 0 || elapsedMs > SESSION_TOKEN_TTL_MS) {
    return { valid: false, reason: "Token sesi sudah kedaluwarsa." };
  }

  // Allow +5s jitter buffer between iframe timer and server clock
  const maxAllowedClaimedSec = Math.ceil(elapsedMs / 1000) + 5;
  if (claimedDurationSeconds > maxAllowedClaimedSec) {
    return {
      valid: false,
      reason: `Durasi yang diklaim (${claimedDurationSeconds}d) melampaui waktu sesi nyata (${Math.ceil(elapsedMs / 1000)}d).`,
    };
  }

  return { valid: true, payload: parsed };
}

// Per-user sliding window & per-game cooldown rate limiter
const userWindowTimestamps = new Map<string, number[]>();
const userGameLastSubmit = new Map<string, number>();

export function checkSubmissionRateLimit(
  userId: string,
  gameSlug: string,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds?: number; reason?: string } {
  const gameKey = `${userId}:${gameSlug}`;
  const lastGameTs = userGameLastSubmit.get(gameKey);
  if (lastGameTs !== undefined && now - lastGameTs < MIN_GAME_COOLDOWN_MS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((MIN_GAME_COOLDOWN_MS - (now - lastGameTs)) / 1000),
      reason: "Terlalu cepat mengirim skor untuk game yang sama. Tunggu beberapa detik.",
    };
  }

  const prev = userWindowTimestamps.get(userId) || [];
  const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    const oldest = active[0];
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000)),
      reason: "Batas pengiriman skor sementara tercapai. Coba lagi beberapa menit lagi.",
    };
  }

  active.push(now);
  userWindowTimestamps.set(userId, active);
  userGameLastSubmit.set(gameKey, now);
  return { allowed: true };
}

export function resetRateLimiterForTesting(): void {
  userWindowTimestamps.clear();
  userGameLastSubmit.clear();
}

export function hashClientIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  return crypto.createHash("sha256").update(ip.trim()).digest("hex").slice(0, 32);
}

