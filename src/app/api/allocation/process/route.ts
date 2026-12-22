import { NextRequest } from "next/server";
import { allocationController } from "@/backend/controllers/allocation.controller";

export async function POST(req: NextRequest) {
  return allocationController.process(req);
}
