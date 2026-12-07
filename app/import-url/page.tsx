"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function ImportUrlPage() {
  const router = useRouter();

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recipe, setRecipe] = useState<any>(null);

  async function importRecipe() {
    setLoading(true);

    try {
      const response = await fetch(
        "/api/import-url",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url,
          }),
        }
      );

      const data = await response.json();

      setRecipe(data);
    } catch (error) {
      console.error(error);
      alert("Import failed");
    } finally {
      setLoading(false);
    }
  }

  async function saveImportedRecipe() {
    try {
      setSaving(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        alert("Please sign in.");
        return;
      }

      const recipeInsert = await supabase
        .from("recipes")
        .insert({
          user_id: user.id,
          title: recipe.title,
          description: recipe.description,
          status: "future",
          source_type: "website",
          source_name: "Website Import",
          source_url: url,
        })
        .select()
        .single();

      if (recipeInsert.error) {
        throw recipeInsert.error;
      }

      const recipeId = recipeInsert.data.id;

      if (
        recipe.ingredients &&
        recipe.ingredients.length > 0
      ) {
        const ingredientRows =
          recipe.ingredients.map(
            (ingredient: string) => ({
              recipe_id: recipeId,
              ingredient,
              quantity: "",
              unit: "",
              user_id: user.id,
            })
          );

        await supabase
          .from("recipe_ingredients")
          .insert(ingredientRows);
      }

      if (
        recipe.steps &&
        recipe.steps.length > 0
      ) {
        const stepRows =
          recipe.steps.map(
            (
              instruction: string,
              index: number
            ) => ({
              recipe_id: recipeId,
              step_number: index + 1,
              instruction,
              user_id: user.id,
            })
          );

        await supabase
          .from("recipe_steps")
          .insert(stepRows);
      }

      router.push(
        `/recipes/${recipeId}`
      );
    } catch (error) {
      console.error(error);
      alert("Failed to save recipe.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          Recipe Import
        </p>

        <h1 className="text-6xl font-bold">
          Import From URL
        </h1>

      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

        <input
          id="recipe-url"
          name="recipe-url"
          value={url}
          onChange={(e) =>
            setUrl(e.target.value)
          }
          placeholder="https://..."
          className="mb-6 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
        />

        <button
          onClick={importRecipe}
          disabled={loading}
          className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
        >
          {loading
            ? "Importing..."
            : "Import Recipe"}
        </button>

      </div>

      {recipe?.success && (
        <div className="mt-8 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

          <h2 className="mb-4 text-4xl font-bold">
            {recipe.title}
          </h2>

          {recipe.image && (
            <img
              src={recipe.image}
              alt={recipe.title}
              className="mb-6 max-h-96 rounded-2xl"
            />
          )}

          <p className="mb-8 text-zinc-400">
            {recipe.description}
          </p>

          <div className="mb-8">
            <p className="text-zinc-500">
              Ingredients Found:
            </p>

            <p className="text-2xl font-bold">
              {recipe.ingredients?.length ??
                0}
            </p>
          </div>

          <div className="mb-8">
            <p className="text-zinc-500">
              Steps Found:
            </p>

            <p className="text-2xl font-bold">
              {recipe.steps?.length ?? 0}
            </p>
          </div>

          <button
            onClick={saveImportedRecipe}
            disabled={saving}
            className="rounded-xl bg-green-600 px-6 py-4 font-semibold"
          >
            {saving
              ? "Saving..."
              : "Save Recipe"}
          </button>

        </div>
      )}

    </main>
  );
}