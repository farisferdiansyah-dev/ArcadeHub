import { NextRequest } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export interface AuthenticatedServerUser {
  id: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}

export async function getAuthenticatedUserFromRequest(
  req: NextRequest
): Promise<AuthenticatedServerUser | null> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 16) {
    return null;
  }

  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseServerClient(false);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return null;
  }

  const meta = user.user_metadata || {};
  return {
    id: user.id,
    username: typeof meta.username === "string" ? meta.username : null,
    displayName: typeof meta.display_name === "string" ? meta.display_name : null,
    avatarUrl: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
  };
}

export function isMissingRelationError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    err.code === "42883" ||
    err.code === "PGRST205" ||
    err.code === "PGRST202" ||
    /does not exist|Could not find the (table|function)/i.test(err.message || "")
  );
}

