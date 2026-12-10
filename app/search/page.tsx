"use client";

import { FormEvent, useState } from "react";

type SearchResult = {
  title: string;
  url: string;
  source: string;
  description: string;
};

type SearchResponse = {
  success: boolean;
  query?: string;
  results?: SearchResult[];
  error?: string;
};

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setError("Enter a dish or recipe to search for.");
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch("/api/search-recipes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: trimmedQuery,
        }),
      });

      const data =
        (await response.json()) as SearchResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Recipe search failed."
        );
      }

      setResults(data.results ?? []);
      setSearchedQuery(data.query ?? trimmedQuery);
    } catch (searchError: unknown) {
      const message =
        searchError instanceof Error
          ? searchError.message
          : "Recipe search failed.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-72px)] max-w-3xl px-4 py-6 text-white sm:px-5 sm:py-8">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
          Recipe Discovery
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          What do you want to cook?
        </h1>

        <p className="mt-3 max-w-2xl leading-6 text-zinc-400">
          Search the web for a dish, compare strong starting points,
          then choose the recipe you want to analyze.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-7"
        >
          <label
            htmlFor="recipe-search"
            className="sr-only"
          >
            Search for a recipe
          </label>

          <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-zinc-900 p-2 sm:flex-row">
            <input
              id="recipe-search"
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              placeholder="e.g. Onion Soubise"
              disabled={loading}
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-white outline-none placeholder:text-zinc-600 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={loading}
              className="min-h-12 rounded-xl bg-orange-500 px-6 font-bold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}
      </section>

      {loading && (
        <section className="mt-8 rounded-3xl border border-white/10 bg-zinc-900/60 p-6">
          <p className="font-semibold text-zinc-200">
            Searching for strong recipe candidates...
          </p>
          <p className="mt-2 text-sm leading-6 text-zinc-500">
            We are looking across the web for useful recipes to compare.
          </p>
        </section>
      )}

      {!loading && results.length > 0 && (
        <section className="mt-9">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Search Results
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                Compare recipes
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                {searchedQuery}
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-white/10 bg-zinc-900 px-3 py-1 text-xs font-semibold text-zinc-400">
              {results.length} candidates
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {results.map((result, index) => (
              <article
                key={`${result.url}-${index}`}
                className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/70"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-sm font-bold text-orange-400">
                      {index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-400">
                        {result.source || "Recipe source"}
                      </p>

                      <h3 className="mt-2 text-xl font-bold leading-tight text-white">
                        {result.title}
                      </h3>

                      {result.description && (
                        <p className="mt-3 text-sm leading-6 text-zinc-400">
                          {result.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-12 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-zinc-300 transition hover:border-white/20 hover:bg-white/5 hover:text-white"
                    >
                      View Original
                    </a>

                    <a
                      href={`/import-url?url=${encodeURIComponent(
                        result.url
                      )}`}
                      className="flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-4 text-sm font-bold text-white transition hover:bg-orange-400"
                    >
                      Execute Analysis
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {!loading &&
        !error &&
        results.length === 0 && (
          <section className="mt-8 rounded-3xl border border-dashed border-white/10 p-6">
            <p className="font-semibold text-zinc-300">
              Start with the dish
            </p>

            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Search first. Then compare the strongest recipe
              candidates before deciding which one deserves a deeper
              analysis.
            </p>
          </section>
        )}
    </main>
  );
}
