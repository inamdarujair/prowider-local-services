import { testToolsController } from "@/backend/controllers/testTools.controller";

export async function POST() {
  return testToolsController.triggerInvalidSignature();
}
