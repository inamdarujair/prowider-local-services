import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/backend/services/auth.service";
import type { SessionUser } from "@/shared/types/domain";

export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in as Admin." },
      { status: 401 }
    );
  }
  if (session.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden. Admin role required." },
      { status: 403 }
    );
  }
  return null;
}
