import { NextRequest } from "next/server";
import { leadController } from "@/backend/controllers/lead.controller";

export async function POST(req: NextRequest) {
  return leadController.create(req);
}

export async function GET(req: NextRequest) {
  return leadController.list(req);
}
