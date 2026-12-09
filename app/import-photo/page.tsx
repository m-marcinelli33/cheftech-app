"use client";

import {
  ChangeEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type RecipeAnalysis = {
  success: boolean;
  title: string;
  description: string;
  ingredients: string[];
  steps: string[];
  confidence: number;
  reviewNotes: string[];
  sourceType?: string;
  fileCount?: number;
};

type PreviewFile = {
  name: string;
  url: string;
};

export default function ImportPhotosPage() {
  const router = useRouter();

  const [files, setFiles] =
    useState<File[]>([]);

  const [previews, setPreviews] =
    useState<PreviewFile[]>([]);

  const [recipe, setRecipe] =
    useState<RecipeAnalysis | null>(
      null
    );

  const [chefNotes, setChefNotes] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    return () => {
      previews.forEach((preview) => {
        URL.revokeObjectURL(
          preview.url
        );
      });
    };
  }, [previews]);

  function handleFiles(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFiles =
      Array.from(
        event.target.files || []
      );

    previews.forEach((preview) => {
      URL.revokeObjectURL(
        preview.url
      );
    });

    const nextPreviews =
      selectedFiles.map((file) => ({
        name: file.name,
        url: URL.createObjectURL(
          file
        ),
      }));

    setFiles(selectedFiles);
    setPreviews(nextPreviews);
    setRecipe(null);
    setChefNotes("");
    setError("");
  }

  function removePhoto(
    index: number
  ) {
    const previewToRemove =
      previews[index];

    if (previewToRemove) {
      URL.revokeObjectURL(
        previewToRemove.url
      );
    }

    setFiles((current) =>
      current.filter(
        (_, fileIndex) =>
          fileIndex !== index
      )
    );

    setPreviews((current) =>
      current.filter(
        (_, previewIndex) =>
          previewIndex !== index
      )
    );

    setRecipe(null);
    setError("");
  }

  async function analyzePhotos() {
    if (files.length === 0) {
      setError(
        "Select at least one recipe photo."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");
      setRecipe(null);

      const formData =
        new FormData();

      files.forEach((file) => {
        formData.append(
          "images",
          file
        );
      });

      const response =
        await fetch(
          "/api/import-photo",
          {
            method: "POST",
            body: formData,
          }
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.error ||
            "Photo analysis failed."
        );
      }

      setRecipe({
        success: true,

        title:
          typeof data.title ===
          "string"
            ? data.title
            : "Untitled Recipe",

        description:
          typeof data.description ===
          "string"
            ? data.description
            : "",

        ingredients:
          Array.isArray(
            data.ingredients
          )
            ? data.ingredients
            : [],

        steps:
          Array.isArray(
            data.steps
          )
            ? data.steps
            : [],

        confidence:
          typeof data.confidence ===
          "number"
            ? data.confidence
            : 0,

        reviewNotes:
          Array.isArray(
            data.reviewNotes
          )
            ? data.reviewNotes
            : [],

        sourceType:
          data.sourceType,

        fileCount:
          data.fileCount,
      });
    } catch (error: unknown) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Photo analysis failed."
      );
    } finally {
      setLoading(false);
    }
  }

  function updateTitle(
    value: string
  ) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            title: value,
          }
        : current
    );
  }

  function updateDescription(
    value: string
  ) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            description: value,
          }
        : current
    );
  }

  function updateIngredient(
    index: number,
    value: string
  ) {
    setRecipe((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        ingredients:
          current.ingredients.map(
            (
              ingredient,
              ingredientIndex
            ) =>
              ingredientIndex ===
              index
                ? value
                : ingredient
          ),
      };
    });
  }

  function addIngredient() {
    setRecipe((current) =>
      current
        ? {
            ...current,
            ingredients: [
              ...current.ingredients,
              "",
            ],
          }
        : current
    );
  }

  function removeIngredient(
    index: number
  ) {
    setRecipe((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        ingredients:
          current.ingredients.filter(
            (_, ingredientIndex) =>
              ingredientIndex !==
              index
          ),
      };
    });
  }

  function updateStep(
    index: number,
    value: string
  ) {
    setRecipe((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        steps:
          current.steps.map(
            (
              step,
              stepIndex
            ) =>
              stepIndex === index
                ? value
                : step
          ),
      };
    });
  }

  function addStep() {
    setRecipe((current) =>
      current
        ? {
            ...current,
            steps: [
              ...current.steps,
              "",
            ],
          }
        : current
    );
  }

  function removeStep(
    index: number
  ) {
    setRecipe((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        steps:
          current.steps.filter(
            (_, stepIndex) =>
              stepIndex !== index
          ),
      };
    });
  }

  async function saveRecipe() {
    if (!recipe) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      const {
        data: { user },
      } =
        await supabase.auth.getUser();

      if (!user) {
        setError(
          "Please sign in before saving."
        );
        return;
      }

      const cleanIngredients =
        recipe.ingredients
          .map((ingredient) =>
            ingredient.trim()
          )
          .filter(Boolean);

      const cleanSteps =
        recipe.steps
          .map((step) =>
            step.trim()
          )
          .filter(Boolean);

      const recipeInsert =
        await supabase
          .from("recipes")
          .insert({
            user_id: user.id,

            title:
              recipe.title.trim() ||
              "Untitled Recipe",

            description:
              recipe.description.trim(),

            chef_notes:
              chefNotes.trim(),

            image_url: null,

            source_type:
              "photo",

            source_name:
              files.length > 1
                ? `${files.length} Recipe Photos`
                : files[0]?.name ||
                  "Photo Import",

            source_url: null,

            status: "future",
          })
          .select()
          .single();

      if (
        recipeInsert.error
      ) {
        throw recipeInsert.error;
      }

      const recipeId =
        recipeInsert.data.id;

      const ingredientRows =
        cleanIngredients.map(
          (ingredient) => ({
            recipe_id: recipeId,
            ingredient,
            quantity: "",
            unit: "",
            user_id: user.id,
          })
        );

      if (
        ingredientRows.length > 0
      ) {
        const ingredientInsert =
          await supabase
            .from(
              "recipe_ingredients"
            )
            .insert(
              ingredientRows
            );

        if (
          ingredientInsert.error
        ) {
          throw ingredientInsert.error;
        }
      }

      const stepRows =
        cleanSteps.map(
          (
            instruction,
            index
          ) => ({
            recipe_id: recipeId,
            step_number:
              index + 1,
            instruction,
            user_id: user.id,
          })
        );

      if (
        stepRows.length > 0
      ) {
        const stepInsert =
          await supabase
            .from(
              "recipe_steps"
            )
            .insert(stepRows);

        if (stepInsert.error) {
          throw stepInsert.error;
        }
      }

      router.push("/recipes");
      router.refresh();
    } catch (error: unknown) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to save recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  const confidenceColor =
    !recipe
      ? "text-zinc-400"
      : recipe.confidence >= 90
        ? "text-green-400"
        : recipe.confidence >= 70
          ? "text-yellow-400"
          : "text-red-400";

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-white md:px-8 md:py-12">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-orange-950/40 via-zinc-950 to-black p-7 md:p-12">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-orange-300">
            <span className="h-2 w-2 rounded-full bg-orange-400" />
            Recipe Import
          </div>

          <h1 className="text-5xl font-bold tracking-tight md:text-7xl">
            Import From Photos
          </h1>

          <p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-400">
            Upload cookbook pages,
            screenshots, recipe cards,
            handwritten recipes, or
            multiple photos of the same
            recipe. SoffrittoTech will turn
            them into an editable recipe.
          </p>
        </div>
      </section>

      <section className="mt-8 rounded-[2rem] border border-white/10 bg-zinc-900 p-6 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold md:text-3xl">
              Recipe Photos
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Select up to six photos.
              For multi-page recipes,
              select the pages in reading
              order.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-orange-500/30 bg-orange-500/10 px-5 py-3 font-semibold text-orange-300 transition hover:bg-orange-500/20">
            Choose Photos

            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={
                handleFiles
              }
              className="hidden"
            />
          </label>
        </div>

        {previews.length === 0 ? (
          <div className="mt-8 flex min-h-72 flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-700 bg-black/20 p-8 text-center">
            <div className="text-6xl">
              ðŸ“¸
            </div>

            <h3 className="mt-5 text-xl font-bold">
              Add your recipe photos
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
              Clear, straight-on photos
              with readable text will give
              SoffrittoTech the best result.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {previews.map(
                (
                  preview,
                  index
                ) => (
                  <div
                    key={`${preview.name}-${index}`}
                    className="overflow-hidden rounded-3xl border border-white/10 bg-black/30"
                  >
                    <div className="relative h-64 bg-black">
                      <img
                        src={
                          preview.url
                        }
                        alt={`Recipe page ${
                          index + 1
                        }`}
                        className="h-full w-full object-contain"
                      />

                      <div className="absolute left-3 top-3 rounded-full bg-black/80 px-3 py-1.5 text-xs font-bold backdrop-blur">
                        Page{" "}
                        {index + 1}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-4">
                      <p className="min-w-0 truncate text-sm text-zinc-400">
                        {preview.name}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          removePhoto(
                            index
                          )
                        }
                        className="shrink-0 rounded-lg bg-red-900/30 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-900/50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={
                  analyzePhotos
                }
                disabled={
                  loading ||
                  files.length === 0
                }
                className="inline-flex items-center justify-center rounded-xl bg-orange-500 px-6 py-4 font-bold transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Analyzing Photos..."
                  : `Analyze ${
                      files.length
                    } Photo${
                      files.length ===
                      1
                        ? ""
                        : "s"
                    }`}
              </button>

              <p className="text-sm text-zinc-500">
                {files.length} photo
                {files.length === 1
                  ? ""
                  : "s"}{" "}
                selected
              </p>
            </div>
          </>
        )}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-200">
            {error}
          </div>
        )}
      </section>

      {loading && (
        <section className="mt-8 rounded-[2rem] border border-orange-500/20 bg-orange-500/5 p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-500/20 border-t-orange-400" />

          <h2 className="mt-5 text-2xl font-bold">
            Reading your recipe
          </h2>

          <p className="mt-2 text-zinc-400">
            SoffrittoTech is combining the
            selected pages and structuring
            the ingredients and
            instructions.
          </p>
        </section>
      )}

      {recipe && !loading && (
        <>
          <section className="mt-8 grid gap-5 md:grid-cols-[0.35fr_0.65fr]">
            <div className="rounded-[2rem] border border-white/10 bg-zinc-900 p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                Import Confidence
              </p>

              <div
                className={`mt-4 text-7xl font-bold ${confidenceColor}`}
              >
                {recipe.confidence}%
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-green-400"
                  style={{
                    width: `${recipe.confidence}%`,
                  }}
                />
              </div>

              <p className="mt-4 text-sm leading-6 text-zinc-500">
                Review the parsed recipe
                before saving. Anything
                SoffrittoTech could not read
                confidently will appear
                below.
              </p>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-zinc-900 p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
                Analysis Complete
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-black/30 p-5">
                  <div className="text-3xl font-bold">
                    {
                      recipe.ingredients
                        .length
                    }
                  </div>

                  <div className="mt-1 text-sm text-zinc-500">
                    Ingredients
                  </div>
                </div>

                <div className="rounded-2xl bg-black/30 p-5">
                  <div className="text-3xl font-bold">
                    {
                      recipe.steps
                        .length
                    }
                  </div>

                  <div className="mt-1 text-sm text-zinc-500">
                    Steps
                  </div>
                </div>

                <div className="rounded-2xl bg-black/30 p-5">
                  <div className="text-3xl font-bold">
                    {recipe.fileCount ??
                      files.length}
                  </div>

                  <div className="mt-1 text-sm text-zinc-500">
                    Photos
                  </div>
                </div>
              </div>

              {recipe.reviewNotes
                .length > 0 && (
                <div className="mt-5 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">
                  <h3 className="font-bold text-yellow-300">
                    Review These Items
                  </h3>

                  <ul className="mt-3 space-y-2 text-sm leading-6 text-yellow-100/70">
                    {recipe.reviewNotes.map(
                      (
                        note,
                        index
                      ) => (
                        <li
                          key={`${note}-${index}`}
                        >
                          â€¢ {note}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}
            </div>
          </section>

          <section className="mt-8 rounded-[2rem] border border-white/10 bg-zinc-900 p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
              Recipe Details
            </p>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-zinc-400">
                Recipe Title
              </label>

              <input
                value={
                  recipe.title
                }
                onChange={(event) =>
                  updateTitle(
                    event.target
                      .value
                  )
                }
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-2xl font-bold outline-none transition focus:border-orange-500"
              />
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-zinc-400">
                Description
              </label>

              <textarea
                value={
                  recipe.description
                }
                onChange={(event) =>
                  updateDescription(
                    event.target
                      .value
                  )
                }
                placeholder="Add a description..."
                className="min-h-32 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-4 leading-7 outline-none transition focus:border-orange-500"
              />
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-zinc-400">
                Chef Notes
              </label>

              <textarea
                value={chefNotes}
                onChange={(event) =>
                  setChefNotes(
                    event.target
                      .value
                  )
                }
                placeholder="Personal notes, ideas, changes to try, source information..."
                className="min-h-32 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-4 leading-7 outline-none transition focus:border-orange-500"
              />
            </div>
          </section>

          <section className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="rounded-[2rem] border border-white/10 bg-zinc-900 p-6 md:p-8">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
                    Recipe Structure
                  </p>

                  <h2 className="mt-2 text-3xl font-bold">
                    Ingredients
                  </h2>
                </div>

                <div className="rounded-full border border-white/10 bg-black/30 px-4 py-2 text-sm font-bold text-zinc-400">
                  {
                    recipe.ingredients
                      .length
                  }
                </div>
              </div>

              <div className="space-y-3">
                {recipe.ingredients.map(
                  (
                    ingredient,
                    index
                  ) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-2xl bg-black/20 p-3"
                    >
                      <input
                        value={
                          ingredient
                        }
                        onChange={(
                          event
                        ) =>
                          updateIngredient(
                            index,
                            event
                              .target
                              .value
                          )
                        }
                        className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 p-3 outline-none transition focus:border-orange-500"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          removeIngredient(
                            index
                          )
                        }
                        className="rounded-xl bg-red-900/30 px-3 py-3 text-sm text-red-300 transition hover:bg-red-900/50"
                      >
                        Delete
                      </button>
                    </div>
                  )
                )}

                {recipe.ingredients
                  .length === 0 && (
                  <div className="rounded-2xl border border-dashed border-zinc-700 p-6 text-center text-sm text-zinc-500">
                    No ingredients were
                    detected. Add them
                    manually below.
                  </div>
                )}

                <button
                  type="button"
                  onClick={
                    addIngredient
                  }
                  className="w-full rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-3 font-semibold text-orange-300 transition hover:bg-orange-500/20"
                >
                  + Add Ingredient
                </button>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-zinc-900 p-6 md:p-8">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
                    Recipe Structure
                  </p>

                  <h2 className="mt-2 text-3xl font-bold">
                    Instructions
                  </h2>
                </div>

                <div className="rounded-full border border-white/10 bg-black/30 px-4 py-2 text-sm font-bold text-zinc-400">
                  {
                    recipe.steps
                      .length
                  }
                </div>
              </div>

              <div className="space-y-4">
                {recipe.steps.map(
                  (
                    step,
                    index
                  ) => (
                    <div
                      key={index}
                      className="rounded-2xl bg-black/20 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-4">
                        <span className="font-bold text-orange-400">
                          Step{" "}
                          {index + 1}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            removeStep(
                              index
                            )
                          }
                          className="rounded-lg bg-red-900/30 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-900/50"
                        >
                          Delete
                        </button>
                      </div>

                      <textarea
                        value={step}
                        onChange={(
                          event
                        ) =>
                          updateStep(
                            index,
                            event
                              .target
                              .value
                          )
                        }
                        className="min-h-32 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 leading-7 outline-none transition focus:border-orange-500"
                      />
                    </div>
                  )
                )}

                {recipe.steps
                  .length === 0 && (
                  <div className="rounded-2xl border border-dashed border-zinc-700 p-6 text-center text-sm text-zinc-500">
                    No instructions were
                    detected. Add them
                    manually below.
                  </div>
                )}

                <button
                  type="button"
                  onClick={addStep}
                  className="w-full rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-3 font-semibold text-orange-300 transition hover:bg-orange-500/20"
                >
                  + Add Step
                </button>
              </div>
            </div>
          </section>

          <section className="sticky bottom-4 z-40 mt-8">
            <div className="rounded-2xl border border-green-500/20 bg-black/90 p-3 shadow-2xl backdrop-blur-xl">
              <button
                type="button"
                onClick={saveRecipe}
                disabled={saving}
                className="w-full rounded-xl bg-green-600 px-8 py-5 text-lg font-bold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving Recipe..."
                  : "Save Recipe"}
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

