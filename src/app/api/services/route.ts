import { NextResponse } from "next/server";
import { connectDB } from "@/backend/config/db";
import { Service } from "@/backend/models";

export async function GET() {
  try {
    await connectDB();
    const services = await Service.find({ isActive: true })
      .sort({ code: 1, name: 1 })
      .lean();
    return NextResponse.json({ services });
  } catch (err) {
    console.error("GET /api/services error:", err);
    return NextResponse.json(
      { error: "Failed to fetch services." },
      { status: 500 }
    );
  }
}
