import { NextRequest, NextResponse } from "next/server";
import { env } from "@/backend/config/env";
import { parseAndValidateBody } from "@/backend/validators/request.validator";
import {
  authService,
  SESSION_COOKIE_NAME,
} from "@/backend/services/auth.service";
import { getSession } from "@/backend/middleware/auth.middleware";
import { checkRateLimit } from "@/backend/middleware/rateLimiter";
import { handleApiError } from "@/backend/middleware/errorHandler";
import { loginSchema } from "@/shared/schemas/auth.schema";

export const authController = {
  async login(req: NextRequest) {
    const rateLimited = checkRateLimit(req, "auth_login", 15, 60_000);
    if (rateLimited) return rateLimited;

    try {
      const input = await parseAndValidateBody(req, loginSchema);
      const { token, rememberMe, user } = await authService.authenticate(input);

      const isHttps =
        req.headers.get("x-forwarded-proto") === "https" ||
        req.nextUrl.protocol === "https:" ||
        env.appUrl.startsWith("https://");

      const res = NextResponse.json({ user });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        priority: "high",
        maxAge: rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 24,
      });

      return res;
    } catch (err) {
      return handleApiError(
        err,
        "POST /api/auth/login",
        "Authentication failed."
      );
    }
  },

  async logout() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  },

  async me() {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user: session });
  },
};
