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
        onClick={() =>
          setOpen((current) => !current)
        }
        aria-label="Toggle navigation menu"
        aria-expanded={open}
        className="relative z-50 flex h-[58px] w-[58px] flex-col items-center justify-center gap-[7px] rounded-full border border-white/10 bg-[#202020] shadow-lg"
      >
        <span
          className={`block h-[2px] w-7 rounded-full bg-white transition ${
            open
              ? "translate-y-[9px] rotate-45"
              : ""
          }`}
        />

        <span
          className={`block h-[2px] w-7 rounded-full bg-white transition ${
            open ? "opacity-0" : ""
          }`}
        />

        <span
          className={`block h-[2px] w-7 rounded-full bg-white transition ${
            open
              ? "-translate-y-[9px] -rotate-45"
              : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-[70px] z-50 w-64 overflow-hidden border border-white/10 bg-[#111111] p-2 shadow-2xl">
          <Link
            href="/"
            onClick={closeMenu}
            className="block px-4 py-3.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            Home
          </Link>

          <Link
            href="/search"
            onClick={closeMenu}
            className="block px-4 py-3.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            Search
          </Link>

          <Link
            href="/recipes"
            onClick={closeMenu}
            className="block px-4 py-3.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            Recipe Lab
          </Link>

          <Link
            href="/recipes/new"
            onClick={closeMenu}
            className="block px-4 py-3.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            Create Recipe
          </Link>

          <Link
            href="/grocery"
            onClick={closeMenu}
            className="block px-4 py-3.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            Grocery List
          </Link>

          <div className="my-1 border-t border-white/10" />

          <Link
            href="/profile"
            onClick={closeMenu}
            className="block px-4 py-3.5 text-sm font-medium text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Profile
          </Link>
        </div>
      )}
    </div>
  );
}

