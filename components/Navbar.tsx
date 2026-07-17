"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";

const links = [
  { label: "Home", href: "/" },
  { label: "My Companion", href: "/companion" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <nav className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
      <Logo />
      <div className="hidden items-center gap-9 text-sm font-medium text-white/55 md:flex">
        {links.map((link) => (
          <Link key={link.href} className="transition hover:text-brand-gold" href={link.href}>
            {link.label}
          </Link>
        ))}
      </div>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Toggle navigation"
        className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 md:hidden"
      >
        {open ? <X size={19} /> : <Menu size={19} />}
      </button>
      {open && (
        <div className="absolute left-5 right-5 top-16 rounded-2xl border border-brand-gold/15 bg-brand-cosmic/95 p-3 shadow-2xl backdrop-blur-2xl md:hidden">
          {links.map((link) => (
            <Link
              onClick={() => setOpen(false)}
              key={link.href}
              href={link.href}
              className="block rounded-xl px-4 py-3 text-sm font-semibold text-white/70 hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
