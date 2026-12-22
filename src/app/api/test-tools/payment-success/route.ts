import { NextRequest } from "next/server";
import { testToolsController } from "@/backend/controllers/testTools.controller";

export async function POST(req: NextRequest) {
  return testToolsController.simulatePaymentSuccess(req);
}
