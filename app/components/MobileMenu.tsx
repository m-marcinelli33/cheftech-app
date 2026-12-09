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
        className="relative z-50 flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 text-xl text-white"
      >
        {open ? "X" : "Menu"}
      </button>

      {open && (
        <div className="absolute right-0 top-14 z-50 w-64 rounded-2xl border border-zinc-800 bg-black p-4 shadow-2xl">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              onClick={closeMenu}
              className="rounded-xl px-4 py-3 text-zinc-300 hover:bg-zinc-900"
            >
              Dashboard
            </Link>

            <Link
              href="/recipes"
              onClick={closeMenu}
              className="rounded-xl px-4 py-3 text-zinc-300 hover:bg-zinc-900"
            >
              Recipe Lab
            </Link>

            <Link
              href="/recipes/new"
              onClick={closeMenu}
              className="rounded-xl bg-orange-500 px-4 py-3 font-semibold text-white"
            >
              + New Recipe
            </Link>

            <Link
              href="/profile"
              onClick={closeMenu}
              className="rounded-xl px-4 py-3 text-zinc-300 hover:bg-zinc-900"
            >
              Profile
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
