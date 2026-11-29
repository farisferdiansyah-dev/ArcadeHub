import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Profile } from "@/types";

export interface ProfileUpdateInput {
  username: string;
  displayName: string;
  avatarUrl: string;
}

const USERNAME_RE = /^[a-z0-9_-]{3,24}$/;

export function validateUsername(username: string): string | null {
  const trimmed = username.trim().toLowerCase();
  if (!USERNAME_RE.test(trimmed)) {
    return "Username harus 3–24 karakter (huruf kecil, angka, garis bawah, atau tanda hubung).";
  }
  return null;
}

export async function getMyProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, role, created_at, updated_at")
    .eq("id", user.id)
    .abortSignal(AbortSignal.timeout(5000))
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat profil: ${error.message}`);
  }

  if (!data) return null;

  return {
    id: data.id,
    username: data.username,
    displayName: data.display_name,
    avatarUrl: data.avatar_url,
    role: data.role,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function updateMyProfile(input: ProfileUpdateInput): Promise<Profile> {
  const usernameErr = validateUsername(input.username);
  if (usernameErr) {
    throw new Error(usernameErr);
  }

  const cleanDisplayName = input.displayName.trim();
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 40) {
    throw new Error("Nama tampilan harus antara 2 hingga 40 karakter.");
  }

  if (!isSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Anda harus masuk terlebih dahulu.");
  }

  // Strictly update only safe editable fields (never touch 'role')
  const { data, error } = await supabase
    .from("profiles")
    .update({
      username: input.username.trim().toLowerCase(),
      display_name: cleanDisplayName,
      avatar_url: input.avatarUrl,
    })
    .eq("id", user.id)
    .select("id, username, display_name, avatar_url, role, created_at, updated_at")
    .abortSignal(AbortSignal.timeout(5000))
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Username sudah digunakan pemain lain. Silakan pilih username lain.");
    }
    throw new Error(`Gagal menyimpan profil: ${error.message}`);
  }

  return {
    id: data.id,
    username: data.username,
    displayName: data.display_name,
    avatarUrl: data.avatar_url,
    role: data.role,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
