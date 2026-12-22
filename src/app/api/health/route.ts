import { NextResponse } from "next/server";
import { connectDB } from "@/backend/config/db";

export async function GET() {
  try {
    const conn = await connectDB();
    const readyState = conn.connection.readyState;
    if (readyState === 1 && conn.connection.db) {
      await conn.connection.db.admin().ping();
    }
    return NextResponse.json({
      status: "ok",
      dbConnected: readyState === 1,
      readyState,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: "error",
        dbConnected: false,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
