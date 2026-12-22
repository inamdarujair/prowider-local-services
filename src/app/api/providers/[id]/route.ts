import { NextRequest } from "next/server";
import { providerController } from "@/backend/controllers/provider.controller";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return providerController.getById(id);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return providerController.update(req, id);
}
