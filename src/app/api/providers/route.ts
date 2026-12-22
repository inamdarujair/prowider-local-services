import { NextRequest } from "next/server";
import { providerController } from "@/backend/controllers/provider.controller";

export async function GET() {
  return providerController.list();
}

export async function POST(req: NextRequest) {
  return providerController.create(req);
}
