import { authController } from "@/backend/controllers/auth.controller";

export async function GET() {
  return authController.me();
}
