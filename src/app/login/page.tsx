"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { Navbar } from "@/frontend/components/layout/Navbar";
import { Card } from "@/frontend/components/ui/Card";
import { Input } from "@/frontend/components/ui/Input";
import { Button } from "@/frontend/components/ui/Button";
import { login } from "@/frontend/services/auth.service";
import { ApiClientError } from "@/frontend/services/apiClient";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!identifier.trim() || !password) {
      setError("Please enter your email/mobile and password.");
      return;
    }

    setLoading(true);
    try {
      await login({
        identifier: identifier.trim(),
        password,
        rememberMe,
      });

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF8]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-[#075C46] text-white flex items-center justify-center mx-auto shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-semibold text-[#17231F]">
              Sign in to Prowider
            </h1>
            <p className="text-sm text-[#66736D]">
              Access your provider dashboard, quotas, and lead notifications
            </p>
          </div>

          <Card padding="lg">
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#D9534F]/10 border border-[#D9534F]/25 flex items-start gap-2.5 text-sm text-[#D9534F]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {!forgotOpen ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Email or Mobile Number"
                  placeholder="admin@prowider.in or 9000000001"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="password"
                    className="text-[13px] font-medium text-[#17231F]"
                  >
                    Password <span className="text-[#D9534F]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl bg-white/90 border border-[#DCE6E0] px-3.5 py-2.5 pr-10 text-sm text-[#17231F] placeholder:text-[#66736D]/60 focus:outline-none focus:ring-2 focus:ring-[#075C46]/20 focus:border-[#075C46]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66736D] hover:text-[#17231F]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-[#66736D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#DCE6E0] text-[#075C46] focus:ring-[#075C46]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setForgotSent(false);
                    }}
                    className="text-[#075C46] font-medium hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={loading}
                >
                  Sign In
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-[#17231F]">
                  Reset Password
                </h2>
                {forgotSent ? (
                  <div className="p-3.5 rounded-xl bg-[#239B65]/10 border border-[#239B65]/25 flex items-start gap-2.5 text-sm text-[#17231F]">
                    <CheckCircle2 className="w-4 h-4 text-[#239B65] shrink-0 mt-0.5" />
                    <span>
                      If an account matches <strong>{forgotEmail}</strong>, a
                      password reset link has been queued.
                    </span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-[#66736D]">
                      Enter your registered email or mobile number to receive
                      reset instructions.
                    </p>
                    <Input
                      label="Email or Mobile"
                      placeholder="provider1@prowider.in"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="primary"
                      className="w-full"
                      onClick={() => {
                        if (forgotEmail.trim()) setForgotSent(true);
                      }}
                    >
                      Send Reset Link
                    </Button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="w-full text-center text-xs text-[#075C46] font-medium hover:underline cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </Card>

          <p className="text-center text-xs text-[#66736D]">
            Looking to submit an enquiry?{" "}
            <Link
              href="/request-service"
              className="text-[#075C46] font-medium hover:underline"
            >
              Request a Service
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
