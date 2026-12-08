import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import MobileMenu from "./components/MobileMenu";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ChefTech",
    template: "%s | ChefTech",
  },
  description:
    "Turn recipes into better dishes through cooking, learning, and iteration.",

  icons: {
    icon: "/cheftech-logo.png",
    shortcut: "/cheftech-logo.png",
    apple: "/cheftech-logo.png",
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
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8 md:py-4">
              <Link
                href="/"
                className="group flex items-center gap-3"
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl md:h-12 md:w-12">
                  <Image
                    src="/cheftech-logo.png"
                    alt="ChefTech"
                    fill
                    priority
                    sizes="48px"
                    className="object-cover"
                  />
                </div>

                <div className="hidden sm:block">
                  <div className="text-lg font-bold leading-none tracking-tight text-white">
                    ChefTech
                  </div>

                  <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-orange-400">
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
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-sm font-bold transition hover:border-orange-500"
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