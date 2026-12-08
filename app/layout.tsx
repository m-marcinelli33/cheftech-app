import type { Metadata } from "next";
import Link from "next/link";
import MobileMenu from "./components/MobileMenu";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChefTech",
  description: "Your Culinary Lab",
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

            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8 md:py-4">

              <Link
                href="/"
                className="flex items-center gap-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 font-bold md:h-10 md:w-10">
                  C
                </div>

                <div>
                  <div className="font-bold">
                    ChefTech
                  </div>

                  <div className="text-xs text-zinc-500">
                    Culinary Lab
                  </div>
                </div>
              </Link>

              <nav className="hidden items-center gap-6 md:flex">

                <Link
                  href="/"
                  className="text-zinc-400 transition hover:text-white"
                >
                  Dashboard
                </Link>

                <Link
                  href="/recipes"
                  className="text-zinc-400 transition hover:text-white"
                >
                  Recipe Lab
                </Link>

                <Link
                  href="/recipes/new"
                  className="rounded-xl bg-orange-500 px-4 py-2 font-semibold"
                >
                  + New Recipe
                </Link>

                <Link
                  href="/profile"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-sm font-bold hover:border-orange-500"
                >
                  👤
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