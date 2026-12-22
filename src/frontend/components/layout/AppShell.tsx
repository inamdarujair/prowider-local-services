"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  FilePlus2,
  CreditCard,
  FlaskConical,
  LogOut,
  LogIn,
  Menu,
  X,
  Home,
} from "lucide-react";
import { getCurrentUser, logout } from "@/frontend/services/auth.service";
import type { SessionUser } from "@/shared/types/domain";

interface AppShellProps {
  children: React.ReactNode;
  userRole?: "admin" | "provider" | null;
  userName?: string | null;
}

export function AppShell({ children, userRole, userName }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    if (userName) return;
    let active = true;
    (async () => {
      try {
        const data = await getCurrentUser();
        if (active && data.user) {
          setSessionUser(data.user);
        }
      } catch {
        // Not signed in
      }
    })();
    return () => {
      active = false;
    };
  }, [userName]);

  const effectiveName = userName ?? sessionUser?.name ?? null;
  const effectiveRole = userRole ?? sessionUser?.role ?? null;

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Enquiries", href: "/leads", icon: ClipboardList },
    ...(effectiveRole !== "provider"
      ? [{ label: "Providers", href: "/providers", icon: Building2 }]
      : []),
    { label: "Book Service", href: "/request-service", icon: FilePlus2 },
    { label: "Subscription", href: "/subscription", icon: CreditCard },
    ...(effectiveRole !== "provider"
      ? [{ label: "Test Tools", href: "/test-tools", icon: FlaskConical }]
      : []),
  ];

  async function handleLogout() {
    await logout();
    setSessionUser(null);
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-[#F7FAF8] text-[#17231F]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#17231F]/20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 glass-sidebar flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE6E0]">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#075C46] flex items-center justify-center text-white">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-semibold tracking-tight text-[#17231F] block leading-none">
                  Prowider
                </span>
                <span className="text-[11px] text-[#66736D]">
                  {effectiveRole === "provider"
                    ? "Partner Portal"
                    : "Service Operations"}
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#66736D] hover:text-[#17231F]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href === "/leads" && pathname.startsWith("/leads/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#075C46] text-white"
                      : "text-[#66736D] hover:text-[#17231F] hover:bg-white/80"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-[#DCE6E0] space-y-1.5">
          {effectiveName ? (
            <div className="px-3 py-2 rounded-lg bg-white border border-[#DCE6E0]">
              <p className="text-xs font-medium text-[#17231F] truncate">
                {effectiveName}
              </p>
              <p className="text-[11px] text-[#66736D] capitalize">
                {effectiveRole || "Member"}
              </p>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#075C46] bg-[#DCEFE7]/70 hover:bg-[#DCEFE7] transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          )}
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#66736D] hover:text-[#17231F] hover:bg-white/80 transition-colors"
          >
            <Home className="w-4 h-4" />
            Marketplace Home
          </Link>
          {effectiveName && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#D9534F] hover:bg-[#D9534F]/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden h-14 px-4 flex items-center justify-between bg-white border-b border-[#DCE6E0] sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-[#17231F] hover:bg-[#EEF6F2]"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-[#17231F]">Prowider</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
