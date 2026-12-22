import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { env } from "@/backend/config/env";
import { connectDB } from "@/backend/config/db";
import { User } from "@/backend/models";
import { providerRepository } from "@/backend/repositories/provider.repository";
import { AppError } from "@/backend/middleware/errorHandler";
import type { SessionUser } from "@/shared/types/domain";
import type { LoginInput } from "@/shared/schemas/auth.schema";

export const SESSION_COOKIE_NAME = "prowider_session";

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(env.jwtSecret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(
  payload: SessionUser,
  rememberMe = true
): Promise<string> {
  const exp = rememberMe ? "7d" : "1d";
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

export const authService = {
  async authenticate(input: LoginInput) {
    await connectDB();

    const user = await User.findOne({
      $or: [
        { email: input.identifier.toLowerCase() },
        { mobile: input.identifier },
      ],
    });

    if (!user || user.status !== "active") {
      throw new AppError("Invalid credentials or inactive account.", 401);
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError("Invalid credentials.", 401);
    }

    let providerId: string | undefined;
    if (user.role === "provider") {
      const provider = await providerRepository.findByUserId(user._id);
      if (provider) {
        providerId = provider._id.toString();
      }
    }

    const sessionPayload: SessionUser = {
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      providerId,
    };

    const token = await signSessionToken(sessionPayload, input.rememberMe);

    return {
      token,
      rememberMe: input.rememberMe,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        providerId,
      },
    };
  },
};
