import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { PlayerProgressionSnapshot, RewardSourceType } from "@/lib/progression";

export interface ClaimRewardResponse {
  ok: boolean;
  status: string;
  xpAwarded?: number;
  totalXp?: number;
  level?: number;
  rewardLabel?: string;
  message: string;
}

export async function fetchPlayerProgression(): Promise<PlayerProgressionSnapshot | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = getSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return null;

  const res = await fetch("/api/progression", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });
  if (!res.ok) {
    throw new Error("Gagal memuat data progres pemain.");
  }
  const json = await res.json();
  return (json?.data as PlayerProgressionSnapshot) ?? null;
}

export async function claimProgressionRewardClient(params: {
  sourceType: RewardSourceType;
  sourceId: string;
  periodKey?: string;
}): Promise<ClaimRewardResponse> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: "service_unavailable",
      message: "Layanan klaim hadiah belum terhubung ke server.",
    };
  }
  const supabase = getSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    return {
      ok: false,
      status: "unauthorized",
      message: "Masuk akun terlebih dahulu untuk mengklaim hadiah.",
    };
  }

  const idempotencyKey = params.periodKey
    ? `claim:${params.sourceType}:${params.sourceId}:${params.periodKey}`
    : `claim:${params.sourceType}:${params.sourceId}`;

  const res = await fetch("/api/progression/claim", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      ...(params.periodKey ? { periodKey: params.periodKey } : {}),
      idempotencyKey,
    }),
  });

  const data = (await res.json()) as ClaimRewardResponse;
  return data;
}

