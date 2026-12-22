import { NextRequest } from "next/server";
import { ZodSchema } from "zod";
import { AppError } from "@/backend/middleware/errorHandler";

export async function parseAndValidateBody<T>(
  req: NextRequest,
  schema: ZodSchema<T>,
  allowEmpty = false
): Promise<T> {
  let raw: unknown = {};
  try {
    raw = await req.json();
  } catch {
    if (!allowEmpty) {
      throw new AppError("Invalid JSON request body", 400);
    }
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message || "Invalid input",
      400
    );
  }

  return parsed.data;
}
