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
  const [chefNotes, setChefNotes] = useState("");

  async function importRecipe() {
    setLoading(true);

    try {
      const response = await fetch("/api/import-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.error);
        return;
      }

      setRecipe({
        ...data,
        ingredients: data.ingredients || [],
        steps: data.steps || [],
      });
    } catch (error: any) {
      console.error(error);

      alert(
        error?.message ||
          "Import failed."
      );
    } finally {
      setLoading(false);
    }
  }

  function removeIngredient(index: number) {
    setRecipe((prev: any) => ({
      ...prev,
      ingredients: prev.ingredients.filter(
        (_: any, i: number) => i !== index
      ),
    }));
  }

  function removeStep(index: number) {
    setRecipe((prev: any) => ({
      ...prev,
      steps: prev.steps.filter(
        (_: any, i: number) => i !== index
      ),
    }));
  }

  function updateIngredient(
    index: number,
    value: string
  ) {
    setRecipe((prev: any) => ({
      ...prev,
      ingredients: prev.ingredients.map(
        (
          ingredient: string,
          i: number
        ) =>
          i === index
            ? value
            : ingredient
      ),
    }));
  }

  function addIngredient() {
    setRecipe((prev: any) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        "",
      ],
    }));
  }

  function updateStep(
    index: number,
    value: string
  ) {
    setRecipe((prev: any) => ({
      ...prev,
      steps: prev.steps.map(
        (
          step: string,
          i: number
        ) =>
          i === index
            ? value
            : step
      ),
    }));
  }

  function addStep() {
    setRecipe((prev: any) => ({
      ...prev,
      steps: [
        ...prev.steps,
        "",
      ],
    }));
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

      const recipeInsert =
        await supabase
          .from("recipes")
          .insert({
            user_id: user.id,
            title: recipe.title,
            description: recipe.description,
            chef_notes: chefNotes,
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

      const recipeId =
        recipeInsert.data.id;

      const ingredientRows =
        recipe.ingredients
          .map(
            (
              ingredient: string
            ) => ({
              recipe_id: recipeId,
              ingredient:
                ingredient.trim(),
              quantity: "",
              unit: "",
              user_id: user.id,
            })
          )
          .filter(
            (row: {
              ingredient: string;
            }) =>
              row.ingredient.length > 0
          );

      if (ingredientRows.length) {
        const ingredientInsert =
          await supabase
            .from(
              "recipe_ingredients"
            )
            .insert(
              ingredientRows
            );

        if (ingredientInsert.error) {
          throw ingredientInsert.error;
        }
      }

      const stepRows =
        recipe.steps
          .map(
            (
              instruction: string,
              index: number
            ) => ({
              recipe_id: recipeId,
              step_number:
                index + 1,
              instruction:
                instruction.trim(),
              user_id: user.id,
            })
          )
          .filter(
            (row: {
              instruction: string;
            }) =>
              row.instruction.length > 0
          )
          .map(
            (
              row: {
                recipe_id: any;
                step_number: number;
                instruction: string;
                user_id: string;
              },
              index: number
            ) => ({
              ...row,
              step_number:
                index + 1,
            })
          );

      if (stepRows.length) {
        const stepInsert =
          await supabase
            .from("recipe_steps")
            .insert(stepRows);

        if (stepInsert.error) {
          throw stepInsert.error;
        }
      }

      // Recipe is completely saved.
      // Return the user to the Recipe Lab.
      router.push("/recipes");
      router.refresh();
    } catch (error) {
      console.error(error);

      alert(
        "Failed to save recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  const confidence =
    recipe
      ? Math.min(
          100,
          50 +
            recipe.ingredients.length *
              5 +
            recipe.steps.length * 5
        )
      : 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-[var(--ivory)] sm:px-6 md:px-8 md:py-12">
      <div className="mb-8">
        <button type="button" onClick={() => router.push("/")} className="mb-6 inline-flex min-h-11 items-center border border-[var(--border)] bg-[var(--primary-soft)] px-4 text-sm font-semibold text-[var(--gold-light)] transition hover:border-[var(--gold)]">Back to Modern Monsù</button><h1 className="mm-display text-4xl leading-tight text-[var(--ivory)] md:text-6xl">
          Import From URL
        </h1>

        <p className="mt-4 text-[var(--muted)]">
          Turn any recipe article into a
          structured recipe ready to refine in Modern Monsù.
        </p>
      </div>

      <div className="mm-surface p-5 md:p-8">
        <input
          value={url}
          onChange={(e) =>
            setUrl(e.target.value)
          }
          placeholder="https://..."
          className="mb-6 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4"
        />

        <button
          onClick={importRecipe}
          disabled={loading}
          className="rounded-xl bg-[var(--gold)] px-6 py-4 font-semibold disabled:opacity-60"
        >
          {loading
            ? "Analyzing Recipe..."
            : "Analyze Recipe"}
        </button>
      </div>

      {recipe?.success && (
        <>
          {recipe.image && (
            <div className="mt-8 overflow-hidden rounded-3xl border border-[var(--border)]">
              <img
                src={recipe.image}
                alt={recipe.title}
                className="h-[450px] w-full object-cover"
              />
            </div>
          )}

          <div className="mt-8 rounded-3xl border border-green-700 bg-green-950/20 p-8">
            <h2 className="mm-display mb-4 text-3xl text-[var(--ivory)] md:text-4xl">
              Modern Monsù Analysis Complete
            </h2>

            <div className="text-7xl font-bold text-green-400">
              {confidence}%
            </div>

            <p className="mt-2 text-[var(--muted)]">
              Import Confidence
            </p>
          </div>

          <div className="mt-8 mm-surface p-5 md:p-8">
            <h2 className="mm-display mb-4 text-4xl text-[var(--ivory)] md:text-5xl">
              {recipe.title}
            </h2>

            <p className="text-[var(--muted)]">
              {recipe.description}
            </p>
          </div>

          <div className="mt-8 mm-surface p-5 md:p-8">
            <h3 className="mm-display mb-4 text-3xl text-[var(--ivory)]">
              Chef Notes
            </h3>

            <textarea
              value={chefNotes}
              onChange={(e) =>
                setChefNotes(
                  e.target.value
                )
              }
              placeholder="Tips, lessons learned, improvements..."
              className="min-h-[150px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4"
            />
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="mm-surface p-5 md:p-8">
              <h3 className="mm-display mb-6 text-3xl text-[var(--ivory)]">
                Ingredients
              </h3>

              <div className="space-y-3">
                {recipe.ingredients.map(
                  (
                    ingredient: string,
                    index: number
                  ) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-xl bg-[var(--surface-raised)] p-4"
                    >
                      <input
                        value={
                          ingredient
                        }
                        onChange={(e) =>
                          updateIngredient(
                            index,
                            e.target.value
                          )
                        }
                        className="mr-3 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3"
                      />

                      <button
                        onClick={() =>
                          removeIngredient(
                            index
                          )
                        }
                        className="rounded-lg bg-red-900/30 px-3 py-2 text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  )
                )}

                <button
                  onClick={
                    addIngredient
                  }
                  className="w-full rounded-xl bg-[var(--gold)] px-4 py-3 font-semibold"
                >
                  + Add Ingredient
                </button>
              </div>
            </div>

            <div className="mm-surface p-5 md:p-8">
              <h3 className="mm-display mb-6 text-3xl text-[var(--ivory)]">
                Instructions
              </h3>

              <div className="space-y-4">
                {recipe.steps.map(
                  (
                    step: string,
                    index: number
                  ) => (
                    <div
                      key={index}
                      className="rounded-xl bg-[var(--surface-raised)] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div className="font-bold text-[var(--gold)]">
                          Step{" "}
                          {index + 1}
                        </div>

                        <button
                          onClick={() =>
                            removeStep(
                              index
                            )
                          }
                          className="rounded-lg bg-red-900/30 px-3 py-2 text-red-300"
                        >
                          Delete
                        </button>
                      </div>

                      <textarea
                        value={step}
                        onChange={(e) =>
                          updateStep(
                            index,
                            e.target.value
                          )
                        }
                        className="min-h-[120px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3"
                      />
                    </div>
                  )
                )}

                <button
                  onClick={addStep}
                  className="w-full rounded-xl bg-[var(--gold)] px-4 py-3 font-semibold"
                >
                  + Add Step
                </button>
              </div>
            </div>
          </div>

          <div className="sticky bottom-4 mt-8">
            <button
              onClick={
                saveImportedRecipe
              }
              disabled={saving}
              className="w-full rounded-xl bg-green-600 px-8 py-5 text-lg font-semibold shadow-2xl disabled:opacity-60"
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


