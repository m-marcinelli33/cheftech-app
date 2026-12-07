"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

type Ingredient = {
  quantity: string;
  unit: string;
  ingredient: string;
};

type Step = {
  instruction: string;
};

export default function NewRecipePage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("future");
  const [saving, setSaving] = useState(false);

  const [ingredients, setIngredients] = useState<Ingredient[]>([
    {
      quantity: "",
      unit: "",
      ingredient: "",
    },
  ]);

  const [steps, setSteps] = useState<Step[]>([
    {
      instruction: "",
    },
  ]);

  function addIngredient() {
    setIngredients([
      ...ingredients,
      {
        quantity: "",
        unit: "",
        ingredient: "",
      },
    ]);
  }

  function removeIngredient(index: number) {
    setIngredients(
      ingredients.filter((_, i) => i !== index)
    );
  }

  function addStep() {
    setSteps([
      ...steps,
      {
        instruction: "",
      },
    ]);
  }

  function removeStep(index: number) {
    setSteps(
      steps.filter((_, i) => i !== index)
    );
  }

  function updateIngredient(
    index: number,
    field: keyof Ingredient,
    value: string
  ) {
    const next = [...ingredients];

    next[index] = {
      ...next[index],
      [field]: value,
    };

    setIngredients(next);
  }

  function updateStep(
    index: number,
    value: string
  ) {
    const next = [...steps];

    next[index] = {
      instruction: value,
    };

    setSteps(next);
  }

  async function saveRecipe() {
    if (!title.trim()) {
      alert("Recipe name is required.");
      return;
    }

    try {
      setSaving(true);

      const recipeInsert = await supabase
        .from("recipes")
        .insert({
          title,
          status,
        })
        .select()
        .single();

      if (recipeInsert.error) {
        throw recipeInsert.error;
      }

      const recipeId = recipeInsert.data.id;

      const validIngredients = ingredients.filter(
        (i) => i.ingredient.trim() !== ""
      );

      if (validIngredients.length > 0) {
        const ingredientRows = validIngredients.map(
          (ingredient) => ({
            recipe_id: recipeId,
            quantity: ingredient.quantity,
            unit: ingredient.unit,
            ingredient: ingredient.ingredient,
          })
        );

        const ingredientInsert = await supabase
          .from("recipe_ingredients")
          .insert(ingredientRows);

        if (ingredientInsert.error) {
          throw ingredientInsert.error;
        }
      }

      const validSteps = steps.filter(
        (step) => step.instruction.trim() !== ""
      );

      if (validSteps.length > 0) {
        const stepRows = validSteps.map(
          (step, index) => ({
            recipe_id: recipeId,
            step_number: index + 1,
            instruction: step.instruction,
          })
        );

        const stepInsert = await supabase
          .from("recipe_steps")
          .insert(stepRows);

        if (stepInsert.error) {
          throw stepInsert.error;
        }
      }

      router.push(`/recipes/${recipeId}`);
    } catch (error) {
      console.error(error);
      alert("Failed to save recipe.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          Recipe Development
        </p>

        <h1 className="text-7xl font-bold">
          Create Recipe
        </h1>

      </div>

      <div className="grid gap-8 xl:grid-cols-3">

        <div className="space-y-8 xl:col-span-2">

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="mb-6 text-2xl font-bold">
              Recipe Information
            </h2>

            <div className="space-y-6">

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Recipe Name"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
              />

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
              >
                <option value="future">
                  💡 Future Dish
                </option>

                <option value="in_progress">
                  🧪 In Progress
                </option>

                <option value="perfected">
                  🏆 Perfected
                </option>
              </select>

            </div>

          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <div className="mb-6 flex items-center justify-between">

              <h2 className="text-2xl font-bold">
                Ingredients
              </h2>

              <button
                onClick={addIngredient}
                type="button"
                className="rounded-xl bg-orange-500 px-5 py-3 font-semibold"
              >
                + Ingredient
              </button>

            </div>

            <div className="space-y-4">

              {ingredients.map((ingredient, index) => (
                <div
                  key={index}
                  className="grid gap-4 md:grid-cols-5"
                >
                  <input
                    value={ingredient.quantity}
                    onChange={(e) =>
                      updateIngredient(
                        index,
                        "quantity",
                        e.target.value
                      )
                    }
                    placeholder="Qty"
                    className="rounded-xl border border-zinc-700 bg-zinc-800 p-3"
                  />

                  <input
                    value={ingredient.unit}
                    onChange={(e) =>
                      updateIngredient(
                        index,
                        "unit",
                        e.target.value
                      )
                    }
                    placeholder="Unit"
                    className="rounded-xl border border-zinc-700 bg-zinc-800 p-3"
                  />

                  <input
                    value={ingredient.ingredient}
                    onChange={(e) =>
                      updateIngredient(
                        index,
                        "ingredient",
                        e.target.value
                      )
                    }
                    placeholder="Ingredient"
                    className="md:col-span-2 rounded-xl border border-zinc-700 bg-zinc-800 p-3"
                  />

                  <button
                    type="button"
                    onClick={() => removeIngredient(index)}
                    className="rounded-xl border border-red-900 text-red-400"
                  >
                    Remove
                  </button>
                </div>
              ))}

            </div>

          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <div className="mb-6 flex items-center justify-between">

              <h2 className="text-2xl font-bold">
                Instructions
              </h2>

              <button
                onClick={addStep}
                type="button"
                className="rounded-xl bg-orange-500 px-5 py-3 font-semibold"
              >
                + Step
              </button>

            </div>

            <div className="space-y-6">

              {steps.map((step, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-zinc-800 p-6"
                >
                  <div className="mb-3 flex items-center justify-between">

                    <p className="font-semibold">
                      Step {index + 1}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeStep(index)}
                      className="text-red-400"
                    >
                      Remove
                    </button>

                  </div>

                  <textarea
                    rows={4}
                    value={step.instruction}
                    onChange={(e) =>
                      updateStep(index, e.target.value)
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
                  />
                </div>
              ))}

            </div>

          </section>

        </div>

        <aside>

          <div className="sticky top-24 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="mb-6 text-2xl font-bold">
              Summary
            </h2>

            <button
              onClick={saveRecipe}
              disabled={saving}
              className="w-full rounded-xl bg-orange-500 px-6 py-4 font-semibold"
            >
              {saving ? "Saving..." : "Save Recipe"}
            </button>

          </div>

        </aside>

      </div>

    </main>
  );
}