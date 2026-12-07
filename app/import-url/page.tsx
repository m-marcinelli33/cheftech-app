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
          body: JSON.stringify({ url }),
        }
      );

      const data = await response.json();
      console.log("IMAGE FIELD:", data.image);

      setRecipe(data);
    } catch (error) {
      console.error(error);
      alert("Import failed.");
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
          image_url: recipe.image,
          source_type: "website",
          source_name: "Website Import",
          source_url: url,
          status: "future",
        })
        .select()
        .single();

      if (recipeInsert.error) {
        throw recipeInsert.error;
      }

      const recipeId = recipeInsert.data.id;

      const ingredientRows =
        recipe.ingredients?.map(
          (ingredient: string) => ({
            recipe_id: recipeId,
            ingredient,
            quantity: "",
            unit: "",
            user_id: user.id,
          })
        ) || [];

      if (ingredientRows.length) {
        await supabase
          .from("recipe_ingredients")
          .insert(ingredientRows);
      }

      const stepRows =
        recipe.steps?.map(
          (
            instruction: string,
            index: number
          ) => ({
            recipe_id: recipeId,
            step_number: index + 1,
            instruction,
            user_id: user.id,
          })
        ) || [];

      if (stepRows.length) {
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

  const confidence = recipe
    ? Math.min(
        100,
        50 +
          (recipe.ingredients?.length || 0) * 5 +
          (recipe.steps?.length || 0) * 5
      )
    : 0;

  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <div className="mb-10">

        <h1 className="text-6xl font-bold">
          Import From URL
        </h1>

        <p className="mt-4 text-zinc-400">
          Turn any recipe article into a
          structured ChefTech recipe.
        </p>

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
            ? "Analyzing Recipe..."
            : "Analyze Recipe"}
        </button>

      </div>

      {recipe?.success && (
        <>

          <div className="mt-8 overflow-hidden rounded-3xl border border-zinc-800">

            {recipe.image && (
              <img
                src={recipe.image}
                alt={recipe.title}
                className="h-[450px] w-full object-cover"
              />
            )}

          </div>

          <div className="mt-8 rounded-3xl border border-green-700 bg-green-950/20 p-8">

            <h2 className="mb-4 text-4xl font-bold">
              ChefTech Analysis Complete
            </h2>

            <div className="text-7xl font-bold text-green-400">
              {confidence}%
            </div>

            <p className="mt-2 text-zinc-400">
              Import Confidence
            </p>

          </div>

          <div className="mt-8 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="text-5xl font-bold">
              {recipe.title}
            </h2>

            <p className="mt-6 text-lg text-zinc-400">
              {recipe.description}
            </p>

          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">

            <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

              <h3 className="mb-6 text-3xl font-bold">
                Ingredients
              </h3>

              <div className="space-y-3">

                {recipe.ingredients?.map(
                  (
                    ingredient: string,
                    index: number
                  ) => (
                    <div
                      key={index}
                      className="rounded-xl bg-zinc-800 p-4"
                    >
                      {ingredient}
                    </div>
                  )
                )}

              </div>

            </div>

            <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

              <h3 className="mb-6 text-3xl font-bold">
                Instructions
              </h3>

              <div className="space-y-4">

                {recipe.steps?.map(
                  (
                    step: string,
                    index: number
                  ) => (
                    <div
                      key={index}
                      className="rounded-xl bg-zinc-800 p-4"
                    >

                      <div className="mb-2 font-bold text-orange-400">
                        Step {index + 1}
                      </div>

                      {step}

                    </div>
                  )
                )}

              </div>

            </div>

          </div>

          <div className="mt-8">

            <button
              onClick={saveImportedRecipe}
              disabled={saving}
              className="rounded-xl bg-green-600 px-8 py-5 text-lg font-semibold"
            >
              {saving
                ? "Saving..."
                : "Save Recipe"}
            </button>

          </div>

        </>
      )}

    </main>
  );
}