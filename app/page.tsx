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
      <main className="flex min-h-[70vh] items-center justify-center px-5">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--gold)]" />
          <p className="mt-4 text-sm text-[var(--muted)]">
            Preparing your kitchen...
          </p>
        </div>
      </main>
    );
  }

  const actionClass =
    "group flex min-h-32 flex-col justify-between border border-[var(--border)] bg-[var(--surface)] p-5 transition duration-200 hover:-translate-y-1 hover:border-[var(--gold)] hover:bg-[var(--surface-raised)]";

  return (
    <main className="mx-auto min-h-[calc(100vh-92px)] max-w-6xl px-5 py-9 sm:px-6 md:py-14">
      <section className="mx-auto max-w-3xl">
        <header className="mb-9 text-center">
          <p className="mm-label">
            The Modern Kitchen Atelier
          </p>

          <h1 className="mm-display mt-3 text-4xl leading-[1.05] text-[var(--ivory)] sm:text-5xl md:text-6xl">
            Your Culinary Workshop
          </h1>

          <div className="mx-auto my-5 flex max-w-xs items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--gold-dark)]" />
            <span className="text-sm text-[var(--gold)]">◆</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--gold-dark)]" />
          </div>

          <p className="mx-auto max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg">
            Discover, create, refine, and master the dishes worth making your own.
          </p>
        </header>

        <section className="mm-surface-raised relative overflow-hidden p-5 sm:p-7">
          <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-70" />

          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="mm-label">
                Begin
              </p>

              <h2 className="mm-display mt-2 text-2xl text-[var(--ivory)] sm:text-3xl">
                Start something worth perfecting
              </h2>
            </div>

            <span className="hidden text-3xl text-[var(--gold-dark)] sm:block">
              ✦
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
            <Link
              href="/import-url"
              className={actionClass}
            >
              <svg
                className="h-7 w-7 text-[var(--gold)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1.1" />
                <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1" />
              </svg>

              <div>
                <span className="block text-base font-bold text-[var(--ivory)]">
                  Import Recipe
                </span>

                <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                  Bring in a recipe from the web
                </span>
              </div>
            </Link>

            <Link
              href="/import-photo"
              className={actionClass}
            >
              <svg
                className="h-7 w-7 text-[var(--gold)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <rect x="3" y="5" width="18" height="15" rx="2" />
                <path d="M8 5l1.5-2h5L16 5" />
                <circle cx="12" cy="12" r="3.5" />
              </svg>

              <div>
                <span className="block text-base font-bold text-[var(--ivory)]">
                  Scan Recipe
                </span>

                <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                  Capture a printed or handwritten recipe
                </span>
              </div>
            </Link>

            <Link
              href="/search"
              className={`${actionClass} border-[var(--border-strong)] bg-[var(--primary-soft)]`}
            >
              <svg
                className="h-7 w-7 text-[var(--gold-light)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>

              <div>
                <span className="block text-base font-bold text-[var(--ivory)]">
                  Discover
                </span>

                <span className="mt-1 block text-xs leading-5 text-[var(--gold-light)]">
                  Find inspiration for your next dish
                </span>
              </div>
            </Link>

            <Link
              href="/recipes/new"
              className={actionClass}
            >
              <svg
                className="h-7 w-7 text-[var(--gold)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
              </svg>

              <div>
                <span className="block text-base font-bold text-[var(--ivory)]">
                  Create
                </span>

                <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                  Develop a recipe from scratch
                </span>
              </div>
            </Link>
          </div>
        </section>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Link
            href="/recipes"
            className="mm-surface group flex min-h-36 items-center justify-between p-5 transition hover:border-[var(--gold)] sm:p-6"
          >
            <div>
              <p className="mm-label">
                Recipe Lab
              </p>

              <h2 className="mm-display mt-2 text-2xl leading-tight text-[var(--ivory)]">
                Refine your repertoire
              </h2>

              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                Develop recipes through every cook.
              </p>
            </div>

            <span className="ml-5 text-3xl text-[var(--gold)] transition group-hover:translate-x-1">
              ›
            </span>
          </Link>

          <Link
            href="/grocery"
            className="mm-parchment group flex min-h-36 items-center justify-between p-5 transition hover:-translate-y-0.5 sm:p-6"
          >
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--gold-dark)]">
                Mise en Place
              </p>

              <h2 className="mm-display mt-2 text-2xl leading-tight text-[var(--ink)]">
                Grocery List
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#5c5145]">
                Organize what the kitchen needs next.
              </p>
            </div>

            <span className="ml-5 text-3xl text-[var(--gold-dark)] transition group-hover:translate-x-1">
              ›
            </span>
          </Link>
        </div>

        <section className="mt-20 border-t border-[var(--border)] pt-14 md:mt-28 md:pt-20">
          <div className="grid items-center gap-10 md:grid-cols-[minmax(280px,0.9fr)_1.1fr] md:gap-14">
            <div className="mx-auto w-full max-w-[420px]">
              <img
                src="/modern-monsu-logo.png"
                alt="Modern Monsù emblem"
                className="h-auto w-full drop-shadow-[0_18px_45px_rgba(0,0,0,0.3)]"
              />
            </div>

            <div>
              <p className="mm-label">
                The Story Behind the Name
              </p>

              <h2 className="mm-display mt-3 text-4xl leading-[1.05] text-[var(--ivory)] md:text-5xl">
                Why Modern Monsù?
              </h2>

              <div className="my-5 h-px max-w-xs bg-gradient-to-r from-[var(--gold)] via-[var(--gold-dark)] to-transparent" />

              <p className="text-base leading-8 text-[var(--muted)] md:text-lg md:leading-9">
                The Monsù were the celebrated cooks of aristocratic households in Sicily, masters whose kitchens brought French technique into conversation with the ingredients and traditions of southern Italy. Modern Monsù carries that spirit forward: respect the craft, understand the technique, learn from every cook, and make each dish your own.
              </p>

              <p className="mt-5 text-base leading-8 text-[var(--muted)] md:text-lg md:leading-9">
                The name and emblem also tell the founder's own family story. The Monsù tradition honors the Palermo roots of the founder's paternal grandmother, while the trabocco at the heart of the logo represents Abruzzo, home of the founder's paternal grandfather's family. Modern Monsù brings those two branches of one Italian-American heritage together around the place where both still resonate most: the kitchen.
              </p>

              <p
                className="mt-7 -rotate-1 text-2xl text-[var(--gold-light)] md:text-3xl"
                style={{
                  fontFamily: '"Caveat", cursive',
                }}
              >
                Tradition preserved. Craft still evolving.
              </p>
            </div>
          </div>
        </section>
        <footer className="mt-10 text-center">
          <div className="mx-auto mb-4 h-px max-w-sm bg-gradient-to-r from-transparent via-[var(--gold-dark)] to-transparent" />

          <p className="text-[0.64rem] font-bold uppercase tracking-[0.2em] text-[var(--subtle)]">
            Tradition • Technique • Craft
          </p>
        </footer>
      </section>
    </main>
  );
}



