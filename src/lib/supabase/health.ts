import { getSupabaseServerClient, isSupabaseConfigured } from "./server";
import { DatabaseHealthStatus } from "../../types";

export async function checkDatabaseConnectivity(): Promise<DatabaseHealthStatus> {
  if (!isSupabaseConfigured()) {
    return {
      connected: false,
      mode: "fallback_local",
      latencyMs: 0,
      message: "Supabase cloud credentials are placeholder values (M1 local development mode)",
    };
  }

  const supabase = getSupabaseServerClient();
  const startTime = Date.now();

  try {
    const { error } = await supabase
      .from("categories")
      .select("id")
      .limit(1)
      .abortSignal(AbortSignal.timeout(3000));

    const latencyMs = Date.now() - startTime;

    if (error) {
      return {
        connected: false,
        mode: "fallback_local",
        latencyMs,
        message: `Database query: ${error.message}`,
      };
    }

    return {
      connected: true,
      mode: "cloud",
      latencyMs,
      message: "Database connection verified",
    };
  } catch (err: unknown) {
    return {
      connected: false,
      mode: "fallback_local",
      latencyMs: Date.now() - startTime,
      message: `Database unreachable: ${String(err)}`,
    };
  }
}
