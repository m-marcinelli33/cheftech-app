"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

export default function HomePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          router.replace("/login");
          return;
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          router.replace("/login");
          return;
        }

        if (active) {
          setReady(true);
        }
      } catch (error) {
        console.error("Home authentication failed:", error);
        router.replace("/login");
      }
    }

    checkAuth();

    return () => {
      active = false;
    };
  }, [router]);

  if (!ready) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-5 text-white">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-orange-500" />
          <p className="mt-4 text-sm text-zinc-500">
            Loading workspace...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-72px)] max-w-5xl px-5 py-7 text-white sm:px-6 md:py-12">
      <section className="mx-auto max-w-xl">
        <header className="mb-7">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Your Culinary Workspace
          </h1>

          <p className="mt-2 text-base text-zinc-400">
            Develop, test, and refine.
          </p>
        </header>

        <section className="rounded-3xl border border-orange-500/30 bg-gradient-to-br from-orange-500/15 via-orange-950/10 to-zinc-950 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
            Create
          </p>

          <h2 className="mt-2 text-2xl font-bold">
            Start a new development
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <Link
              href="/import-url"
              className="flex min-h-24 flex-col justify-between rounded-2xl border border-white/10 bg-black/30 p-3 active:scale-[0.98]"
            >
              <span className="text-xl">URL</span>
              <span className="text-sm font-semibold">
                Import URL
              </span>
            </Link>

            <Link
              href="/import-photo"
              className="flex min-h-24 flex-col justify-between rounded-2xl border border-white/10 bg-black/30 p-3 active:scale-[0.98]"
            >
              <span className="text-xl">PHOTO</span>
              <span className="text-sm font-semibold">
                Import Photo
              </span>
            </Link>

            <Link
              href="/recipes/new"
              className="flex min-h-24 flex-col justify-between rounded-2xl border border-white/10 bg-black/30 p-3 active:scale-[0.98]"
            >
              <span className="text-xl">NEW</span>
              <span className="text-sm font-semibold">
                Build Manually
              </span>
            </Link>
          </div>
        </section>

        <div className="mt-4 grid gap-4">
          <Link
            href="/recipes"
            className="flex items-center justify-between rounded-3xl border border-white/10 bg-zinc-900 p-5 active:scale-[0.98]"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
                Recipe Lab
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Develop & refine dishes
              </h2>
            </div>

            <span className="ml-4 text-2xl text-orange-400">
              &gt;
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="flex items-center justify-between rounded-3xl border border-white/10 bg-black p-5 active:scale-[0.98]"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Dashboard
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Track progress & sessions
              </h2>
            </div>

            <span className="ml-4 text-2xl text-zinc-500">
              &gt;
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}
