import { NextRequest } from "next/server";
import { leadController } from "@/backend/controllers/lead.controller";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return leadController.getById(id);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return leadController.updateStatus(req, id);
}
