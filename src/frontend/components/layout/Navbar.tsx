"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, Building2 } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Services", href: "/#services" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "Partner Workspace", href: "/dashboard" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full glass-surface border-b border-[#DCE6E0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#075C46] flex items-center justify-center text-white group-hover:bg-[#064B3B] transition-colors">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-[#17231F]">
            Prowider
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-[#66736D] hover:text-[#075C46] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Partner Login
            </Button>
          </Link>
          <Link href="/request-service">
            <Button variant="primary" size="sm">
              Book a Service
            </Button>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-[#66736D] hover:text-[#17231F] hover:bg-[#EEF6F2]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#DCE6E0] bg-white px-4 py-4 space-y-3">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-[#17231F] hover:text-[#075C46]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#DCE6E0] flex flex-col gap-2">
            <Link href="/login" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full">
                Partner Login
              </Button>
            </Link>
            <Link href="/request-service" onClick={() => setMobileOpen(false)}>
              <Button variant="primary" className="w-full">
                Book a Service
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
