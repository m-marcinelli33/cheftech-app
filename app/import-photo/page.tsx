"use client";

import {
  ChangeEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { parsePhotoRecipe } from "../../lib/parse-photo-recipe";
import {
  LocalOcrResult,
  recognizeRecipePhotosLocally,
} from "../../lib/local-photo-ocr";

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

  const [ingredientEditMode, setIngredientEditMode] = useState(false);
  const [inlineIngredientIndex, setInlineIngredientIndex] = useState<number | null>(null);
  const [stepEditMode, setStepEditMode] = useState(false);
  const [inlineStepIndex, setInlineStepIndex] = useState<number | null>(null);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [localOcrResult, setLocalOcrResult] =
    useState<LocalOcrResult | null>(null);

  const [localOcrLoading, setLocalOcrLoading] =
    useState(false);

  const [localOcrProgress, setLocalOcrProgress] =
    useState(0);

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

  async function analyzePhotosLocally() {
    if (files.length === 0) {
      setError(
        "Select at least one recipe photo."
      );
      return;
    }

    try {
      setLocalOcrLoading(true);
      setLocalOcrProgress(0);
      setLocalOcrResult(null);
      setError("");

      const result =
        await recognizeRecipePhotosLocally(
          files,
          (
            pageIndex,
            pageCount,
            progress
          ) => {
            const completedPages =
              pageIndex / pageCount;

            const currentPage =
              progress / pageCount;

            setLocalOcrProgress(
              Math.round(
                (completedPages +
                  currentPage) *
                  100
              )
            );
          }
        );

      setLocalOcrResult(result);
      const parsed = parsePhotoRecipe(result.combinedText);

      setRecipe({
        success: true,
        title: parsed.title,
        description: "",
        ingredients: parsed.ingredients,
        steps: parsed.steps,
        confidence: 0,
        reviewNotes: [
          "Draft created from local OCR. Review before saving.",
          ...parsed.warnings,
        ],
        sourceType: "local-ocr",
        fileCount: files.length,
      });

      setLocalOcrProgress(100);
    } catch (error: unknown) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Local photo recognition failed."
      );
    } finally {
      setLocalOcrLoading(false);
    }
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
      ? "text-[var(--muted)]"
      : recipe.confidence >= 90
        ? "text-green-400"
        : recipe.confidence >= 70
          ? "text-yellow-400"
          : "text-red-400";


  const activeReviewNotes = recipe
    ? recipe.reviewNotes.filter((note) => {
        if (recipe.sourceType !== "local-ocr") return true;

        const prefix = "Verify measurement against photo:";

        if (!note.startsWith(prefix)) return true;

        const originalIngredient = note
          .slice(prefix.length)
          .trim();

        return recipe.ingredients.some(
          (ingredient) => ingredient.trim() === originalIngredient
        );
      })
    : [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-[var(--ivory)] md:px-8 md:py-12">
      <section className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--background-deep)] p-7 md:p-12">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[var(--primary-soft)] blur-3xl" />

        <div className="relative">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold-light)]">
            <span className="h-2 w-2 rounded-full bg-[var(--gold)]" />
            Recipe Import
          </div>

          <h1 className="mm-display text-5xl leading-tight text-[var(--ivory)] md:text-7xl">
            Import From Photos
          </h1>

          <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
            Upload cookbook pages,
            screenshots, recipe cards,
            handwritten recipes, or
            multiple photos of the same
            recipe. Modern Monsù will turn
            them into an editable recipe.
          </p>
        </div>
      </section>

      <section className="mm-surface mt-4 p-4 md:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="mm-display text-3xl text-[var(--ivory)] md:text-4xl">
              Recipe Photos
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              Select up to six photos.
              For multi-page recipes,
              select the pages in reading
              order.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--primary-soft)] px-5 py-3 font-semibold text-[var(--gold-light)] transition hover:border-[var(--gold)]">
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
          <div className="mt-8 flex min-h-72 flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--background-deep)] p-8 text-center">
            <div className="mm-label text-[var(--gold)]">
              Photo Import
            </div>

            <h3 className="mm-display mt-5 text-2xl text-[var(--ivory)]">
              Add your recipe photos
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--subtle)]">
              Clear, straight-on photos
              with readable text will give
              Modern Monsù the best result.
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
                    className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)]"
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
                      <p className="min-w-0 truncate text-sm text-[var(--muted)]">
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
                  analyzePhotosLocally
                }
                disabled={
                  localOcrLoading ||
                  loading ||
                  files.length === 0
                }
                className="inline-flex items-center justify-center rounded-xl bg-[var(--gold)] px-6 py-4 font-bold text-[var(--background-deep)] transition hover:bg-[var(--gold-light)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {localOcrLoading
                  ? `Reading Locally ${localOcrProgress}%`
                  : "Free Local OCR"}
              </button>

              <button
                type="button"
                onClick={
                  analyzePhotos
                }
                disabled={
                  loading ||
                  localOcrLoading ||
                  files.length === 0
                }
                className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--primary-soft)] px-6 py-4 font-semibold text-[var(--gold-light)] transition hover:border-[var(--gold)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Running Paid AI Analysis..."
                  : "Paid AI Analysis"}
              </button>

              <p className="text-sm text-[var(--subtle)]">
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

      {(localOcrLoading || localOcrResult) && (
        <section className="mm-surface mt-8 p-5 md:p-8">
          <p className="mm-label text-[var(--gold)]">
            OCR Diagnostics
          </p>

          {localOcrLoading && (
            <div className="mt-4">
              <p className="text-sm text-[var(--muted)]">
                Reading locally: {localOcrProgress}%
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                <div
                  className="h-full bg-[var(--gold)] transition-all"
                  style={{ width: `${localOcrProgress}%` }}
                />
              </div>
            </div>
          )}

          {localOcrResult && !localOcrLoading && (
            <details className="mt-4 rounded-xl border border-[var(--border-strong)] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--gold)]">
                View OCR Details
              </summary>
            <div className="mt-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[var(--surface-raised)] p-3">
                  <div className="text-xl font-bold text-[var(--ivory)]">{localOcrResult.confidence}%</div>
                  <div className="text-xs text-[var(--subtle)]">Confidence</div>
                </div>
                <div className="rounded-xl bg-[var(--surface-raised)] p-3">
                  <div className="text-xl font-bold text-[var(--ivory)]">{localOcrResult.wordCount}</div>
                  <div className="text-xs text-[var(--subtle)]">Words</div>
                </div>
                <div className="rounded-xl bg-[var(--surface-raised)] p-3">
                  <div className="text-xl font-bold text-[var(--ivory)]">{(localOcrResult.durationMs / 1000).toFixed(1)}s</div>
                  <div className="text-xs text-[var(--subtle)]">Time</div>
                </div>
              </div>

              <label className="mb-2 mt-5 block text-sm font-semibold text-[var(--muted)]">
                Raw Recognized Text
              </label>
              <textarea
                readOnly
                value={localOcrResult.combinedText}
                className="min-h-72 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 font-mono text-sm leading-6 text-[var(--ivory)]"
              />
            </div>
            </details>
          )}</section>
      )}

      {loading && (
        <section className="mt-8 rounded-[2rem] border border-[var(--border-strong)] bg-[var(--primary-soft)] p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[var(--border-strong)] border-t-[var(--gold)]" />

          <h2 className="mm-display mt-5 text-3xl text-[var(--ivory)]">
            Reading your recipe
          </h2>

          <p className="mt-2 text-[var(--muted)]">
            Modern Monsù is combining the
            selected pages and structuring
            the ingredients and
            instructions.
          </p>
        </section>
      )}

      {recipe && !loading && (
        <>
          <section className={`mt-4 grid gap-3 ${recipe.sourceType === "local-ocr" ? "grid-cols-1" : "md:grid-cols-[0.35fr_0.65fr]"}`}>
            <div className={recipe.sourceType === "local-ocr" ? "hidden" : "mm-surface p-7"}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--subtle)]">
                {recipe.sourceType === "local-ocr" ? "Recipe Review" : "Import Confidence"}
              </p>

              <div
                className={`mt-2 font-semibold ${recipe.sourceType === "local-ocr" ? "text-lg text-[var(--gold)]" : `text-7xl ${confidenceColor}`}`}
              >
                {recipe.sourceType === "local-ocr" ? "Review Required" : `${recipe.confidence}%`}
              </div>

              <div className={`mt-5 h-2 overflow-hidden rounded-full bg-[var(--background-deep)] ${recipe.sourceType === "local-ocr" ? "hidden" : ""}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--gold-dark)] to-[var(--gold-light)]"
                  style={{
                    width: `${recipe.confidence}%`,
                  }}
                />
              </div>

              <p className="mt-2 text-sm leading-5 text-[var(--subtle)]">
                Review the parsed recipe
                before saving. Anything
                Modern Monsù could not read
                confidently will appear
                below.
              </p>
            </div>

            <div className="mm-surface p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gold)]">
                Analysis Complete
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[var(--surface-raised)] p-3">
                  <div className="text-xl font-bold">
                    {
                      recipe.ingredients
                        .length
                    }
                  </div>

                  <div className="mt-1 text-sm text-[var(--subtle)]">
                    Ingredients
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--surface-raised)] p-3">
                  <div className="text-xl font-bold">
                    {
                      recipe.steps
                        .length
                    }
                  </div>

                  <div className="mt-1 text-sm text-[var(--subtle)]">
                    Steps
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--surface-raised)] p-3">
                  <div className="text-xl font-bold">
                    {recipe.fileCount ??
                      files.length}
                  </div>

                  <div className="mt-1 text-sm text-[var(--subtle)]">
                    Photos
                  </div>
                </div>
              </div>

              {activeReviewNotes
                .length > 0 && (
                <details className="mt-4 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--gold)]">
                    Needs Review ({activeReviewNotes.length})
                  </summary>

                  <ul className="mt-3 space-y-2 text-sm leading-6 text-yellow-100/70">
                    {activeReviewNotes.map(
                      (
                        note,
                        index
                      ) => (
                        <li
                          key={`${note}-${index}`}
                        >
                          - {note}
                        </li>
                      )
                    )}
                  </ul>
                </details>
              )}
            </div>
          </section>

          <section className="mm-surface mt-8 p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gold)]">
              Recipe Details
            </p>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-[var(--muted)]">
                Recipe Title
              </label>

              <textarea
                value={
                  recipe.title
                }
                onChange={(event) =>
                  updateTitle(
                    event.target
                      .value
                  )
                }
                rows={3} className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 text-2xl font-bold outline-none transition focus:border-[var(--gold)] min-h-20 w-full resize-y whitespace-pre-wrap break-words text-lg leading-relaxed overflow-hidden break-words"
              />
            </div>

            <details className="mt-4 rounded-xl border border-[var(--border-strong)] p-4">
<summary className="cursor-pointer py-2 text-base font-semibold text-[var(--gold)]">Additional Details</summary>
<div className="mt-4 space-y-4">
<div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-[var(--muted)]">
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
                className="min-h-32 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 leading-7 outline-none transition focus:border-[var(--gold)]"
              />
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-[var(--muted)]">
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
                className="min-h-32 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 leading-7 outline-none transition focus:border-[var(--gold)]"
              />
            </div>
</div>
</details>
          </section>

          <section className="mt-8 grid gap-8 lg:grid-cols-2">
            <details className="mm-surface min-w-0 p-4 md:p-8">
<summary className="cursor-pointer list-none py-3 text-lg font-semibold text-[var(--gold)]">
              Ingredients ({recipe.ingredients.length}) +
            </summary>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIngredientEditMode((current) => !current)}
                  className="rounded-lg border border-[var(--gold)] px-4 py-2 text-sm font-semibold text-[var(--gold)]"
                >
                  {ingredientEditMode ? "Done Editing" : "Edit Ingredients"}
                </button>
              </div>

              {!ingredientEditMode && (
                
                <ol className="mt-4 divide-y divide-[var(--border)]">
                  {recipe.ingredients.map((ingredient, index) => (
                    <li
                      key={index}
                      className="py-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-1 shrink-0 text-xs font-semibold text-[var(--gold)]">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        {inlineIngredientIndex === index ? (
                          <div className="min-w-0 flex-1 space-y-2">
                            <textarea
                              autoFocus
                              rows={3}
                              value={ingredient}
                              onChange={(event) =>
                                updateIngredient(index, event.target.value)
                              }
                              className="w-full resize-y rounded-lg border border-[var(--gold)] bg-[var(--surface-raised)] p-3 text-sm leading-6 text-[var(--ivory)]"
                              aria-label={`Edit ingredient ${index + 1}`}
                            />
                            <button
                              type="button"
                              onClick={() => setInlineIngredientIndex(null)}
                              className="rounded-lg bg-[var(--gold)] px-4 py-2 text-sm font-semibold text-[var(--background-deep)]"
                            >
                              Done
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--ivory)]">
                              {ingredient}
                              {recipe.sourceType === "local-ocr" &&
                                activeReviewNotes.some((note) => note === "Verify measurement against photo: " + ingredient) && (
                                  <span className="ml-2 text-xs font-semibold text-amber-400">
                                    Review
                                  </span>
                                )}
                            </span>
                            <button
                              type="button"
                              onClick={() => setInlineIngredientIndex(index)}
                              className="shrink-0 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--gold)]"
                              aria-label={`Edit ingredient ${index + 1}`}
                            >
                              Edit
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}


              

              <div className={ingredientEditMode ? "mt-4 space-y-3" : "hidden"}>
                {recipe.ingredients.map(
                  (
                    ingredient,
                    index
                  ) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-2xl bg-[var(--background-deep)] p-3"
                    >
                      <textarea id={`ingredient-edit-${index}`}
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
                        rows={2} className="min-h-20 min-w-0 w-full flex-1 resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 leading-6 outline-none transition focus:border-[var(--gold)]"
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
                  <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-6 text-center text-sm text-[var(--subtle)]">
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
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-3 font-semibold text-[var(--gold-light)] transition hover:border-[var(--gold)]"
                >
                  + Add Ingredient
                </button>
              </div>
            </details>

            <details className="mm-surface min-w-0 p-4 md:p-8">
<summary className="cursor-pointer list-none py-3 text-lg font-semibold text-[var(--gold)]">
              Instructions ({recipe.steps.length}) +
            </summary>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStepEditMode((current) => !current)}
                  className="rounded-lg border border-[var(--gold)] px-4 py-2 text-sm font-semibold text-[var(--gold)]"
                >
                  {stepEditMode ? "Done Editing" : "Edit Instructions"}
                </button>
              </div>

              {!stepEditMode && (
                
                <ol className="mt-4 space-y-4">
                  {recipe.steps.map((step, index) => (
                    <li
                      key={index}
                      className="rounded-xl bg-[var(--background-deep)] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--gold)]">
                          Step {index + 1}
                        </span>
                        {inlineStepIndex !== index && (
                          <button
                            type="button"
                            onClick={() => setInlineStepIndex(index)}
                            className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--gold)]"
                          >
                            Edit
                          </button>
                        )}
                      </div>

                      {inlineStepIndex === index ? (
                        <div className="space-y-3">
                          <textarea
                            autoFocus
                            rows={6}
                            value={step}
                            onChange={(event) =>
                              updateStep(index, event.target.value)
                            }
                            className="w-full resize-y rounded-xl border border-[var(--gold)] bg-[var(--surface-raised)] p-3 text-sm leading-7 text-[var(--ivory)]"
                            aria-label={`Edit cooking step ${index + 1}`}
                          />
                          <button
                            type="button"
                            onClick={() => setInlineStepIndex(null)}
                            className="rounded-lg bg-[var(--gold)] px-4 py-2 text-sm font-semibold text-[var(--background-deep)]"
                          >
                            Done
                          </button>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[var(--ivory)]">
                          {step}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}


              

              <div className={stepEditMode ? "mt-4 space-y-4" : "hidden"}>
                {recipe.steps.map(
                  (
                    step,
                    index
                  ) => (
                    <div
                      key={index}
                      className="rounded-2xl bg-[var(--background-deep)] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-4">
                        <span className="font-bold text-[var(--gold)]">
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

                      <textarea id={`step-edit-${index}`}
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
                        className="min-h-32 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 leading-7 outline-none transition focus:border-[var(--gold)]"
                      />
                    </div>
                  )
                )}

                {recipe.steps
                  .length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-6 text-center text-sm text-[var(--subtle)]">
                    No instructions were
                    detected. Add them
                    manually below.
                  </div>
                )}

                <button
                  type="button"
                  onClick={addStep}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-3 font-semibold text-[var(--gold-light)] transition hover:border-[var(--gold)]"
                >
                  + Add Step
                </button>
              </div>
            </details>
          </section>

          <section className="mt-5 pb-6">
            <div className="mx-auto w-full max-w-xl">
              <button
                type="button"
                onClick={saveRecipe}
                disabled={saving}
                className="w-full rounded-xl bg-[var(--gold)] px-5 py-3.5 text-base font-semibold text-[var(--background-deep)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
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








