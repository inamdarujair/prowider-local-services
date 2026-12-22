import { testToolsController } from "@/backend/controllers/testTools.controller";

export async function GET() {
  return testToolsController.getPending();
}
