"use client";

import { useState } from "react";

export default function ImportUrlPage() {
  const [url, setUrl] = useState("");

  async function importRecipe() {
    alert(
      "URL import engine coming next sprint.\n\nURL:\n" +
        url
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          Recipe Import
        </p>

        <h1 className="text-6xl font-bold">
          Import From URL
        </h1>

      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

        <label className="mb-4 block text-zinc-400">
          Recipe URL
        </label>

        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          className="mb-6 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
        />

        <button
          onClick={importRecipe}
          className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
        >
          Import Recipe
        </button>

      </div>

    </main>
  );
}