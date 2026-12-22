import { NextRequest } from "next/server";
import { subscriptionController } from "@/backend/controllers/subscription.controller";

export async function GET(req: NextRequest) {
  return subscriptionController.getOverview(req);
}

export async function POST(req: NextRequest) {
  return subscriptionController.subscribe(req);
}
