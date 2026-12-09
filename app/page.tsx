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
            Opening SoffrittoTech...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-80px)] max-w-5xl px-5 py-8 text-white sm:px-6 md:py-14">
      <section className="mx-auto max-w-xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-orange-400">
            SoffrittoTech
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            What are we cooking?
          </h1>

          <p className="mt-3 text-base leading-7 text-zinc-400">
            Pick where you want to start.
          </p>
        </div>

        <div className="space-y-4">
          <Link
            href="/recipes"
            className="block rounded-3xl border border-orange-500/30 bg-gradient-to-br from-orange-500/20 to-orange-950/20 p-6 transition active:scale-[0.98]"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
              Recipes
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              Recipe Lab
            </h2>

            <p className="mt-2 leading-6 text-zinc-400">
              Find a recipe, continue developing a dish, or review what you have already built.
            </p>

            <p className="mt-5 font-semibold text-orange-400">
              Open Recipe Lab
            </p>
          </Link>

          <Link
            href="/recipes/new"
            className="block rounded-3xl border border-white/10 bg-zinc-900 p-6 transition active:scale-[0.98]"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
              Start Something
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              Create New Recipe
            </h2>

            <p className="mt-2 leading-6 text-zinc-400">
              Start building your next dish.
            </p>

            <p className="mt-5 font-semibold text-white">
              Create Recipe
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="block rounded-3xl border border-white/10 bg-black p-6 transition active:scale-[0.98]"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
              Overview
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              Dashboard
            </h2>

            <p className="mt-2 leading-6 text-zinc-400">
              See your cooking activity and development progress.
            </p>

            <p className="mt-5 font-semibold text-zinc-300">
              View Dashboard
            </p>
          </Link>
        </div>
      </section>
    </main>
  );
}
