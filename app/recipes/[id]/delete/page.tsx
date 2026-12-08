"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteRecipePage() {
  const router = useRouter();
  const params = useParams();

  const id = params.id as string;

  const [loading, setLoading] =
    useState(false);

  async function deleteRecipe() {
    const confirmed = confirm(
      "This will permanently delete the recipe, ingredients, steps, and cook sessions. Continue?"
    );

    if (!confirmed) return;

    setLoading(true);

    const response = await fetch(
      "/api/delete-recipe",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify({
          recipeId: id,
        }),
      }
    );

    const data =
      await response.json();

    if (!data.success) {
      alert("Delete failed.");
      setLoading(false);
      return;
    }

    router.push("/recipes");
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 text-white">

      <div className="rounded-3xl border border-red-900/30 bg-red-950/20 p-8">

        <h1 className="mb-4 text-4xl font-bold text-red-400">
          🗑 Delete Recipe
        </h1>

        <p className="mb-8 text-zinc-300">
          This action cannot be undone.
          All ingredients, steps,
          and cook session history
          will be permanently removed.
        </p>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={deleteRecipe}
            disabled={loading}
            className="rounded-xl bg-red-600 px-6 py-4 font-semibold"
          >
            {loading
              ? "Deleting..."
              : "Delete Recipe"}
          </button>

          <button
            onClick={() =>
              router.back()
            }
            className="rounded-xl border border-zinc-700 px-6 py-4"
          >
            Cancel
          </button>

        </div>

      </div>

    </main>
  );
}
