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
    default: "Recipe Lab",
    template: "%s | Recipe Lab",
  },
  description:
    "Cook, taste, adjust, and perfect the recipes worth keeping.",

  icons: {
    icon: "/skillet-logo.png",
    shortcut: "/skillet-logo.png",
    apple: "/skillet-logo.png",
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
          <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080808]">
            <div className="mx-auto flex h-[88px] max-w-7xl items-center justify-between px-5 md:h-[104px] md:px-8">
              <Link
                href="/"
                aria-label="Home"
                className="flex items-center"
              >
                <div className="relative h-[70px] w-[82px] md:h-[82px] md:w-[96px]">
                  <Image
                    src="/skillet-logo.png"
                    alt=""
                    fill
                    priority
                    sizes="96px"
                    className="object-contain"
                  />
                </div>
              </Link>

              <nav className="hidden items-center gap-7 md:flex">
                <Link
                  href="/grocery"
                  className="text-sm font-medium text-zinc-400 transition hover:text-white"
                >
                  Grocery List
                </Link>

                <Link
                  href="/recipes"
                  className="text-sm font-medium text-zinc-400 transition hover:text-white"
                >
                  Recipe Lab
                </Link>

                <Link
                  href="/search"
                  className="text-sm font-medium text-zinc-400 transition hover:text-white"
                >
                  Search
                </Link>

                <Link
                  href="/recipes/new"
                  className="border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/50"
                >
                  New Recipe
                </Link>

                <Link
                  href="/profile"
                  aria-label="Profile"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm font-bold text-white transition hover:border-white/40"
                >
                  P
                </Link>
              </nav>

              <MobileMenu />
            </div>
          </header>

          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}

