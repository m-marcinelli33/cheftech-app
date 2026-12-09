import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import MobileMenu from "./components/MobileMenu";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SoffrittoTech",
    template: "%s | SoffrittoTech",
  },
  description:
    "Turn recipes into better dishes through cooking, learning, and iteration.",

  icons: {
    icon: "/soffrittotech-logo.png",
    shortcut: "/soffrittotech-logo.png",
    apple: "/soffrittotech-logo.png",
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
          <header className="sticky top-0 z-50 border-b border-zinc-800 bg-black/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 md:px-8 md:py-4">
              <Link
                href="/"
                className="group flex items-center gap-3"
              >
                <div className="relative h-14 w-32 shrink-0 overflow-hidden md:h-14 md:w-52">
                  <Image
                    src="/soffrittotech-dark.png"
                    alt="SoffrittoTech"
                    fill
                    priority
                    sizes="208px"
                    className="object-contain object-left"
                  />
                </div>

                <span className="sr-only">
                  SoffrittoTech
                </span>
              </Link>

              <nav className="hidden items-center gap-6 md:flex">
                <Link
                  href="/dashboard"
                  className="text-zinc-400 transition hover:text-white"
                >
                  Statistics
                </Link>

                <Link
                  href="/recipes"
                  className="text-zinc-400 transition hover:text-white"
                >
                  Recipe Lab
                </Link>

                <Link
                  href="/import-url"
                  className="text-zinc-400 transition hover:text-white"
                >
                  Import
                </Link>

                <Link
                  href="/recipes/new"
                  className="rounded-xl bg-orange-500 px-4 py-2 font-semibold text-white transition hover:bg-orange-400"
                >
                  + New Recipe
                </Link>

                <Link
                  href="/profile"
                  aria-label="Profile"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-sm font-bold transition hover:border-orange-500"
                >
                  P
                </Link>
              </nav>

              <MobileMenu />
            </div>
          </header>

          <div className="relative">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(251,146,60,0.12),transparent_35%)]" />

            <main className="relative">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}



