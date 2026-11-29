/**
 * POST /api/auth/verify-code  { code }
 * Comprova si un codi de classe existeix i no ha caducat (sense crear sessió).
 */
import { NextResponse } from "next/server";
import { findClassroomCode } from "@/lib/auth";
import { adreca, anotaError, massaErrors } from "@/lib/limit";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { code?: string };
  const qui = adreca(req);
  if (massaErrors(qui)) return NextResponse.json({ valid: false }, { status: 429 });
  const row = await findClassroomCode(String(body.code ?? ""));
  if (!row) {
    anotaError(qui);
    return NextResponse.json({ valid: false }, { status: 404 });
  }
  return NextResponse.json({ valid: true, school: row.school, course: row.course });
}
