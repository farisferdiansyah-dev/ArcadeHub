import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GAME_VALIDATION_RULES } from "@/lib/competitive";
import { getAuthenticatedUserFromRequest } from "@/lib/server/authUser";
import { issueSessionToken } from "@/lib/server/scoreSecurity";

const sessionRequestSchema = z.object({
  gameSlug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
});

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, message: "Autentikasi diperlukan untuk memulai sesi kompetitif." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = sessionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Slug game tidak valid." },
      { status: 400 }
    );
  }

  if (!GAME_VALIDATION_RULES[parsed.data.gameSlug]) {
    return NextResponse.json(
      { ok: false, message: "Game tidak mendukung sesi kompetitif." },
      { status: 404 }
    );
  }

  const issued = issueSessionToken(user.id, parsed.data.gameSlug);
  return NextResponse.json({
    ok: true,
    ...issued,
  });
}

