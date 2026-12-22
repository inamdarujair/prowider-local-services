import { allocationController } from "@/backend/controllers/allocation.controller";

export async function GET() {
  return allocationController.listPending();
}
