"use client";

import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <div className="mb-12 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-3 text-orange-400 uppercase tracking-[0.3em]">
          Culinary Development Platform
        </p>

        <h1 className="text-7xl font-bold leading-none">
          Build Better
          <br />
          Recipes.
        </h1>

        <p className="mt-6 max-w-3xl text-xl text-zinc-400">
          Import recipes. Test them. Improve them.
          Perfect them.
        </p>

      </div>

      <div className="grid gap-8 md:grid-cols-3">

        <Link
          href="/recipes/new"
          className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 transition hover:border-orange-500"
        >
          <div className="mb-6 text-5xl">
            ✍️
          </div>

          <h2 className="text-3xl font-bold">
            Create Manually
          </h2>

          <p className="mt-4 text-zinc-400">
            Build a recipe from scratch.
          </p>

        </Link>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 opacity-70">

          <div className="mb-6 text-5xl">
            🔗
          </div>

          <h2 className="text-3xl font-bold">
            Import URL
          </h2>

          <p className="mt-4 text-zinc-400">
            Import recipes from websites.
          </p>

          <p className="mt-6 text-orange-400">
            Coming Next
          </p>

        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 opacity-70">

          <div className="mb-6 text-5xl">
            📸
          </div>

          <h2 className="text-3xl font-bold">
            Upload Photos
          </h2>

          <p className="mt-4 text-zinc-400">
            Cookbook pages, screenshots,
            handwritten recipes.
          </p>

          <p className="mt-6 text-orange-400">
            Coming Next
          </p>

        </div>

      </div>

      <div className="mt-12">

        <Link
          href="/recipes"
          className="rounded-xl border border-zinc-700 px-6 py-4"
        >
          Open Recipe Lab
        </Link>

      </div>

    </main>
  );
}