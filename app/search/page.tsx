"use client";

import { FormEvent, useState } from "react";

export default function SearchPage() {
  const [query, setQuery] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-72px)] max-w-2xl px-5 py-8 text-white">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
        Recipe Discovery
      </p>

      <h1 className="mt-3 text-3xl font-bold tracking-tight">
        Search the Web
      </h1>

      <p className="mt-2 leading-6 text-zinc-400">
        Find strong starting points for your next development.
      </p>

      <form onSubmit={handleSubmit} className="mt-7">
        <label htmlFor="recipe-search" className="sr-only">
          Search for a recipe
        </label>

        <div className="flex gap-2 rounded-2xl border border-white/10 bg-zinc-900 p-2">
          <input
            id="recipe-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. chicken scarpariello"
            className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-white outline-none placeholder:text-zinc-600"
          />

          <button
            type="submit"
            className="rounded-xl bg-orange-500 px-5 font-bold text-white"
          >
            Search
          </button>
        </div>
      </form>

      <div className="mt-8 rounded-3xl border border-dashed border-white/10 p-6">
        <p className="font-semibold text-zinc-300">
          Recipe analysis coming next
        </p>

        <p className="mt-2 text-sm leading-6 text-zinc-500">
          Search results will be analyzed and ranked to identify the strongest development candidates.
        </p>
      </div>
    </main>
  );
}
