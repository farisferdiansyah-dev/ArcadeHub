import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

let mockUser: { id: string } | null = null;
const mockRpc = vi.fn();
const mockMaybeSingle = vi.fn();

vi.mock("@/lib/server/authUser", () => ({
  getAuthenticatedUserFromRequest: vi.fn(async () => mockUser),
  isMissingRelationError: () => false,
}));

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseConfigured: () => true,
  getSupabaseServerClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: mockMaybeSingle }),
      }),
    }),
    rpc: mockRpc,
  }),
}));

import { POST as claimReward } from "./route";
import { resetRateLimiterForTesting } from "@/lib/server/scoreSecurity";

function makeReq(body: unknown, auth = "Bearer valid-token-1234567890"): NextRequest {
  return new NextRequest("http://localhost:3000/api/progression/claim", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: auth } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/progression/claim — Auth, Eligibility, Idempotency & Fail-Closed", () => {
  const originalServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key-0123456789abcdef";
    mockUser = { id: "user-claim-1" };
    mockMaybeSingle.mockResolvedValue({ data: { total_xp: 120, level: 3 }, error: null });
    resetRateLimiterForTesting();
  });

  afterEach(() => {
    if (originalServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceKey;
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockUser = null;
    const res = await claimReward(
      makeReq(
        {
          sourceType: "level",
          sourceId: "level-2",
          idempotencyKey: "claim:level:level-2",
        },
        ""
      )
    );
    expect(res.status).toBe(401);
  });

  it("fails closed with 503 when service_role key is placeholder", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "your-service-role-secret-placeholder";
    const res = await claimReward(
      makeReq({
        sourceType: "level",
        sourceId: "level-2",
        idempotencyKey: "claim:level:level-2",
      })
    );
    expect(res.status).toBe(503);
  });

  it("blocks level reward claim with 403 when player level is below threshold", async () => {
    // Player is Level 3 (120 XP) trying to claim Level 10 reward
    const res = await claimReward(
      makeReq({
        sourceType: "level",
        sourceId: "level-10",
        idempotencyKey: "claim:level:level-10",
      })
    );
    expect(res.status).toBe(403);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("claims eligible reward atomically and deduplicates repeat claims", async () => {
    mockRpc.mockResolvedValueOnce({
      data: { status: "claimed", xp_awarded: 15, total_xp: 135, level: 3 },
      error: null,
    });

    const first = await claimReward(
      makeReq({
        sourceType: "level",
        sourceId: "level-2",
        idempotencyKey: "claim:level:level-2",
      })
    );
    expect(first.status).toBe(200);
    const j1 = await first.json();
    expect(j1.ok).toBe(true);
    expect(j1.status).toBe("claimed");
    expect(j1.xpAwarded).toBe(15);

    resetRateLimiterForTesting();
    mockRpc.mockResolvedValueOnce({
      data: { status: "already_claimed", xp_awarded: 0, total_xp: 135, level: 3 },
      error: null,
    });

    const dup = await claimReward(
      makeReq({
        sourceType: "level",
        sourceId: "level-2",
        idempotencyKey: "claim:level:level-2",
      })
    );
    expect(dup.status).toBe(200);
    const j2 = await dup.json();
    expect(j2.status).toBe("already_claimed");
    expect(j2.xpAwarded).toBe(0);
  });
});

