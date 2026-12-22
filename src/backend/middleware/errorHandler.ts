import { NextResponse } from "next/server";

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export function handleApiError(
  err: unknown,
  context: string,
  fallbackMessage = "Internal server error."
): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(
      { error: err.message },
      { status: err.statusCode }
    );
  }

  console.error(`${context}:`, err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
