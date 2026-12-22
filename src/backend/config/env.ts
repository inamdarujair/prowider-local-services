export const env = {
  get mongodbUri(): string | undefined {
    return process.env.MONGODB_URI;
  },
  get jwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be configured in production.");
    }
    return secret || "prowider-dev-secret-change-in-production";
  },
  get webhookSecret(): string {
    const secret = process.env.WEBHOOK_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
      throw new Error("WEBHOOK_SECRET must be configured in production.");
    }
    return secret || "prowider-dev-webhook-secret";
  },
  get appUrl(): string {
    return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
};
