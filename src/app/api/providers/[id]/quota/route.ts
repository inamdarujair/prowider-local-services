import { NextRequest } from "next/server";
import { providerController } from "@/backend/controllers/provider.controller";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return providerController.getQuota(id);
}
