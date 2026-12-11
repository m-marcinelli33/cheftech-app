import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import MobileMenu from "./components/MobileMenu";
import "@fontsource/dm-serif-display/400.css";
import "@fontsource/caveat/400.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat-brush";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Modern Monsù",
    template: "%s | Modern Monsù",
  },
  description:
    "Create, refine, and master the recipes worth making your own.",

  icons: {
    icon: "/modern-monsu-favicon-v2.png",
    shortcut: "/modern-monsu-favicon-v2.png",
    apple: "/modern-monsu-favicon-v2.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[#07111d]/95 shadow-[0_8px_32px_rgba(0,0,0,0.28)] backdrop-blur-xl">
            <div className="mx-auto flex h-[92px] max-w-7xl items-center justify-between px-4 sm:px-5 md:h-[108px] md:px-8">
              <Link
                href="/"
                aria-label="Modern Monsù home"
                className="group flex min-w-0 items-center gap-3 md:gap-4"
              >
                <div className="relative h-[76px] w-[76px] shrink-0 transition duration-300 group-hover:scale-[1.03] md:h-[90px] md:w-[90px]">
                  <Image
                    src="/modern-monsu-logo.png"
                    alt="Modern Monsù"
                    fill
                    priority
                    sizes="90px"
                    className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
                  />
                </div>

                <div className="hidden min-w-0 sm:block">
                  <div className="mm-display whitespace-nowrap text-[1.7rem] leading-none tracking-[0.035em] text-[var(--ivory)] md:text-[2rem]">
                    Modern Monsù
                  </div>

                  <div className="mt-1.5 whitespace-nowrap text-[0.56rem] font-bold uppercase tracking-[0.22em] text-[var(--gold)] md:text-[0.62rem]">
                    Create • Refine • Master
                  </div>
                </div>
              </Link>

              <nav className="hidden items-center gap-1 md:flex">
                <Link
                  href="/grocery"
                  className="px-3 py-3 text-sm font-semibold text-[var(--muted)] transition hover:text-[var(--gold-light)] lg:px-4"
                >
                  Grocery List
                </Link>

                <Link
                  href="/recipes"
                  className="px-3 py-3 text-sm font-semibold text-[var(--muted)] transition hover:text-[var(--gold-light)] lg:px-4"
                >
                  Recipe Lab
                </Link>

                <Link
                  href="/search"
                  className="px-3 py-3 text-sm font-semibold text-[var(--muted)] transition hover:text-[var(--gold-light)] lg:px-4"
                >
                  Search
                </Link>

                <Link
                  href="/recipes/new"
                  className="ml-2 border border-[var(--gold)] bg-[var(--gold)] px-5 py-3 text-sm font-bold text-[var(--ink)] shadow-[0_4px_18px_rgba(199,164,88,0.14)] transition hover:border-[var(--gold-light)] hover:bg-[var(--gold-light)]"
                >
                  New Recipe
                </Link>

                <Link
                  href="/profile"
                  aria-label="Profile"
                  className="ml-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] text-sm font-bold text-[var(--gold-light)] transition hover:border-[var(--gold)] hover:bg-[rgba(199,164,88,0.16)]"
                >
                  P
                </Link>
              </nav>

              <MobileMenu />
            </div>

            <div className="h-px w-full bg-gradient-to-r from-transparent via-[var(--gold-dark)] to-transparent opacity-70" />
          </header>

          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}


