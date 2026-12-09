"use client";

import Link from "next/link";
import { useState } from "react";

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  function closeMenu() {
    setOpen(false);
  }

  return (
    <div className="relative z-50 md:hidden">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Toggle navigation menu"
        aria-expanded={open}
        className="relative z-50 flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-full border border-white/10 bg-zinc-900"
      >
        <span className="block h-0.5 w-5 rounded-full bg-white" />
        <span className="block h-0.5 w-5 rounded-full bg-white" />
        <span className="block h-0.5 w-5 rounded-full bg-white" />
      </button>

      {open && (
        <div className="absolute right-0 top-14 z-50 w-60 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 p-2 shadow-2xl">
          <Link
            href="/"
            onClick={closeMenu}
            className="block rounded-xl px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
          >
            Home
          </Link>

          <Link
            href="/recipes"
            onClick={closeMenu}
            className="block rounded-xl px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
          >
            Recipe Lab
          </Link>

          <Link
            href="/recipes/new"
            onClick={closeMenu}
            className="block rounded-xl px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
          >
            Create Recipe
          </Link>

          <Link
            href="/dashboard"
            onClick={closeMenu}
            className="block rounded-xl px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
          >
            Statistics
          </Link>

          <div className="my-1 border-t border-white/10" />

          <Link
            href="/profile"
            onClick={closeMenu}
            className="block rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Profile
          </Link>
        </div>
      )}
    </div>
  );
}

