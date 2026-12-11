"use client";

import Link from "next/link";
import { useState } from "react";

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  function closeMenu() {
    setOpen(false);
  }

  const linkClasses =
    "block border-b border-[var(--border)] px-5 py-4 text-sm font-semibold tracking-[0.035em] text-[var(--ivory-deep)] transition last:border-b-0 hover:bg-[var(--primary-soft)] hover:text-[var(--gold-light)]";

  return (
    <div className="relative z-50 md:hidden">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Toggle navigation menu"
        aria-expanded={open}
        className="relative z-50 flex h-[54px] w-[54px] flex-col items-center justify-center gap-[6px] rounded-full border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_5px_20px_rgba(0,0,0,0.3)]"
      >
        <span
          className={`block h-[2px] w-6 rounded-full bg-[var(--gold-light)] transition ${
            open ? "translate-y-[8px] rotate-45" : ""
          }`}
        />

        <span
          className={`block h-[2px] w-6 rounded-full bg-[var(--gold-light)] transition ${
            open ? "opacity-0" : ""
          }`}
        />

        <span
          className={`block h-[2px] w-6 rounded-full bg-[var(--gold-light)] transition ${
            open ? "-translate-y-[8px] -rotate-45" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-[66px] z-50 w-[min(19rem,calc(100vw-2rem))] overflow-hidden border border-[var(--border-strong)] bg-[#0b1726]/98 shadow-[0_22px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl">
          <div className="border-b border-[var(--border-strong)] bg-[var(--primary-soft)] px-5 py-4">
            <div className="mm-display text-xl tracking-[0.025em] text-[var(--ivory)]">
              Modern Monsù
            </div>

            <div className="mt-1 text-[0.56rem] font-bold uppercase tracking-[0.2em] text-[var(--gold)]">
              Create • Refine • Master
            </div>
          </div>

          <nav>
            <Link
              href="/"
              onClick={closeMenu}
              className={linkClasses}
            >
              Home
            </Link>

            <Link
              href="/search"
              onClick={closeMenu}
              className={linkClasses}
            >
              Search
            </Link>

            <Link
              href="/recipes"
              onClick={closeMenu}
              className={linkClasses}
            >
              Recipe Lab
            </Link>

            <Link
              href="/recipes/new"
              onClick={closeMenu}
              className={linkClasses}
            >
              Create Recipe
            </Link>

            <Link
              href="/grocery"
              onClick={closeMenu}
              className={linkClasses}
            >
              Grocery List
            </Link>

            <Link
              href="/profile"
              onClick={closeMenu}
              className={linkClasses}
            >
              Profile
            </Link>
          </nav>

          <div className="h-[3px] bg-gradient-to-r from-[var(--gold-dark)] via-[var(--gold-light)] to-[var(--gold-dark)]" />
        </div>
      )}
    </div>
  );
}
