"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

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

type AnalyzedRecipe = {
  success: boolean;
  title: string;
  image: string;
  description: string;
  ingredients: string[];
  steps: string[];
  url: string;
  extraction?: string;
};

export default function SearchPage() {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");

  const [analyzingUrl, setAnalyzingUrl] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [recipe, setRecipe] = useState<AnalyzedRecipe | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [chefNotes, setChefNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setSearchError("Enter a dish or recipe to search for.");
      return;
    }

    setSearching(true);
    setSearchError("");
    setResults([]);
    setRecipe(null);
    setAnalysisError("");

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
    } catch (error: unknown) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Recipe search failed."
      );
    } finally {
      setSearching(false);
    }
  }

  async function executeAnalysis(result: SearchResult) {
    setAnalyzingUrl(result.url);
    setAnalysisError("");
    setRecipe(null);
    setChefNotes("");
    setSourceName(result.source);

    try {
      const response = await fetch("/api/import-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: result.url,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Recipe analysis failed."
        );
      }

      setRecipe({
        success: true,
        title:
          typeof data.title === "string"
            ? data.title
            : result.title,
        image:
          typeof data.image === "string"
            ? data.image
            : "",
        description:
          typeof data.description === "string"
            ? data.description
            : result.description,
        ingredients: Array.isArray(data.ingredients)
          ? data.ingredients
          : [],
        steps: Array.isArray(data.steps)
          ? data.steps
          : [],
        url: result.url,
        extraction:
          typeof data.extraction === "string"
            ? data.extraction
            : "",
      });

      window.setTimeout(() => {
        document
          .getElementById("analysis-review")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 50);
    } catch (error: unknown) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "Recipe analysis failed."
      );
    } finally {
      setAnalyzingUrl("");
    }
  }

  function updateRecipeField(
    field: "title" | "description",
    value: string
  ) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            [field]: value,
          }
        : current
    );
  }

  function updateIngredient(
    index: number,
    value: string
  ) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            ingredients: current.ingredients.map(
              (ingredient, ingredientIndex) =>
                ingredientIndex === index
                  ? value
                  : ingredient
            ),
          }
        : current
    );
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

  function removeIngredient(index: number) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            ingredients:
              current.ingredients.filter(
                (_, ingredientIndex) =>
                  ingredientIndex !== index
              ),
          }
        : current
    );
  }

  function updateStep(
    index: number,
    value: string
  ) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            steps: current.steps.map(
              (step, stepIndex) =>
                stepIndex === index
                  ? value
                  : step
            ),
          }
        : current
    );
  }

  function addStep() {
    setRecipe((current) =>
      current
        ? {
            ...current,
            steps: [...current.steps, ""],
          }
        : current
    );
  }

  function removeStep(index: number) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            steps: current.steps.filter(
              (_, stepIndex) =>
                stepIndex !== index
            ),
          }
        : current
    );
  }

  async function saveRecipe() {
    if (!recipe || saving) {
      return;
    }

    if (!recipe.title.trim()) {
      setAnalysisError(
        "Add a recipe title before saving."
      );
      return;
    }

    setSaving(true);
    setAnalysisError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        router.push("/login");
        return;
      }

      const recipeInsert = await supabase
        .from("recipes")
        .insert({
          user_id: user.id,
          title: recipe.title.trim(),
          description: recipe.description.trim(),
          chef_notes: chefNotes.trim(),
          image_url: recipe.image,
          source_type: "website",
          source_name:
            sourceName || "Website Import",
          source_url: recipe.url,
          status: "future",
        })
        .select()
        .single();

      if (recipeInsert.error) {
        throw recipeInsert.error;
      }

      const recipeId = recipeInsert.data.id;

      const ingredientRows = recipe.ingredients
        .map((ingredient) => ({
          recipe_id: recipeId,
          ingredient: ingredient.trim(),
          quantity: "",
          unit: "",
          user_id: user.id,
        }))
        .filter(
          (row) => row.ingredient.length > 0
        );

      if (ingredientRows.length > 0) {
        const ingredientInsert = await supabase
          .from("recipe_ingredients")
          .insert(ingredientRows);

        if (ingredientInsert.error) {
          throw ingredientInsert.error;
        }
      }

      const stepRows = recipe.steps
        .map((instruction, index) => ({
          recipe_id: recipeId,
          step_number: index + 1,
          instruction: instruction.trim(),
          user_id: user.id,
        }))
        .filter(
          (row) => row.instruction.length > 0
        )
        .map((row, index) => ({
          ...row,
          step_number: index + 1,
        }));

      if (stepRows.length > 0) {
        const stepInsert = await supabase
          .from("recipe_steps")
          .insert(stepRows);

        if (stepInsert.error) {
          throw stepInsert.error;
        }
      }

      router.push(`/recipes/${recipeId}`);
      router.refresh();
    } catch (error: unknown) {
      console.error("Save recipe failed:", error);

      setAnalysisError(
        error instanceof Error
          ? error.message
          : "Failed to save recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  const confidence = recipe
    ? Math.min(
        100,
        50 +
          recipe.ingredients.length * 5 +
          recipe.steps.length * 5
      )
    : 0;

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
          Search the web, compare strong starting points,
          and analyze the recipe you want to develop.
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
              disabled={searching}
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-white outline-none placeholder:text-zinc-600 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={searching}
              className="min-h-12 rounded-xl bg-orange-500 px-6 font-bold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {searching
                ? "Searching..."
                : "Search"}
            </button>
          </div>
        </form>

        {searchError && (
          <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {searchError}
          </div>
        )}
      </section>

      {searching && (
        <section className="mt-8 rounded-3xl border border-white/10 bg-zinc-900/60 p-6">
          <p className="font-semibold text-zinc-200">
            Searching for strong recipe candidates...
          </p>

          <p className="mt-2 text-sm leading-6 text-zinc-500">
            Live web search can take a little time while
            the strongest candidates are gathered.
          </p>
        </section>
      )}

      {!searching && results.length > 0 && (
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
            {results.map((result, index) => {
              const isAnalyzing =
                analyzingUrl === result.url;
              const analysisIsBusy =
                analyzingUrl.length > 0;

              return (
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
                          {result.source ||
                            "Recipe source"}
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

                      <button
                        type="button"
                        onClick={() =>
                          executeAnalysis(result)
                        }
                        disabled={analysisIsBusy}
                        className="flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-4 text-sm font-bold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isAnalyzing
                          ? "Analyzing..."
                          : "Execute Analysis"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {analysisError && (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {analysisError}
        </div>
      )}

      {recipe && (
        <section
          id="analysis-review"
          className="mt-10 scroll-mt-24"
        >
          <div className="rounded-3xl border border-green-500/20 bg-green-500/10 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-400">
              Analysis Complete
            </p>

            <div className="mt-3 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold sm:text-3xl">
                  Review before saving
                </h2>

                <p className="mt-2 text-sm leading-6 text-green-100/60">
                  Correct anything the source parser missed,
                  then save this recipe to your Recipe Lab.
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-3xl font-bold text-green-400">
                  {confidence}%
                </p>
                <p className="text-xs text-green-100/50">
                  Import confidence
                </p>
              </div>
            </div>
          </div>

          {recipe.image && (
            <div className="mt-5 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900">
              <img
                src={recipe.image}
                alt={recipe.title}
                className="max-h-[420px] w-full object-cover"
              />
            </div>
          )}

          <div className="mt-5 space-y-5">
            <section className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5 sm:p-6">
              <label
                htmlFor="analyzed-title"
                className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500"
              >
                Recipe title
              </label>

              <input
                id="analyzed-title"
                value={recipe.title}
                onChange={(event) =>
                  updateRecipeField(
                    "title",
                    event.target.value
                  )
                }
                className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xl font-bold outline-none focus:border-orange-500/60"
              />

              <label
                htmlFor="analyzed-description"
                className="mt-5 block text-xs font-bold uppercase tracking-[0.16em] text-zinc-500"
              >
                Description
              </label>

              <textarea
                id="analyzed-description"
                value={recipe.description}
                onChange={(event) =>
                  updateRecipeField(
                    "description",
                    event.target.value
                  )
                }
                className="mt-3 min-h-28 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm leading-6 outline-none focus:border-orange-500/60"
              />

              <a
                href={recipe.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex text-sm font-semibold text-orange-400 hover:text-orange-300"
              >
                View original recipe
              </a>
            </section>

            <section className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5 sm:p-6">
              <label
                htmlFor="chef-notes"
                className="text-lg font-bold"
              >
                Chef Notes
              </label>

              <p className="mt-1 text-sm leading-6 text-zinc-500">
                Add useful context, techniques, substitutions,
                or lessons you want attached to this recipe.
              </p>

              <textarea
                id="chef-notes"
                value={chefNotes}
                onChange={(event) =>
                  setChefNotes(event.target.value)
                }
                placeholder="Tips, lessons learned, improvements..."
                className="mt-4 min-h-32 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm leading-6 outline-none focus:border-orange-500/60"
              />
            </section>

            <section className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-xl font-bold">
                  Ingredients
                </h3>

                <span className="text-sm text-zinc-500">
                  {recipe.ingredients.length}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {recipe.ingredients.map(
                  (ingredient, index) => (
                    <div
                      key={`ingredient-${index}`}
                      className="flex items-start gap-2"
                    >
                      <input
                        value={ingredient}
                        onChange={(event) =>
                          updateIngredient(
                            index,
                            event.target.value
                          )
                        }
                        className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-orange-500/60"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          removeIngredient(index)
                        }
                        aria-label={`Delete ingredient ${
                          index + 1
                        }`}
                        className="min-h-12 rounded-xl border border-red-500/20 bg-red-500/10 px-4 text-sm font-semibold text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  )
                )}

                <button
                  type="button"
                  onClick={addIngredient}
                  className="min-h-12 w-full rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 text-sm font-bold text-orange-300"
                >
                  + Add Ingredient
                </button>
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-xl font-bold">
                  Instructions
                </h3>

                <span className="text-sm text-zinc-500">
                  {recipe.steps.length}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {recipe.steps.map(
                  (step, index) => (
                    <div
                      key={`step-${index}`}
                      className="rounded-2xl border border-white/10 bg-black/20 p-4"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-sm font-bold text-orange-400">
                          Step {index + 1}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            removeStep(index)
                          }
                          className="text-sm font-semibold text-red-300"
                        >
                          Delete
                        </button>
                      </div>

                      <textarea
                        value={step}
                        onChange={(event) =>
                          updateStep(
                            index,
                            event.target.value
                          )
                        }
                        className="mt-3 min-h-28 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm leading-6 outline-none focus:border-orange-500/60"
                      />
                    </div>
                  )
                )}

                <button
                  type="button"
                  onClick={addStep}
                  className="min-h-12 w-full rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 text-sm font-bold text-orange-300"
                >
                  + Add Step
                </button>
              </div>
            </section>
          </div>

          <div className="sticky bottom-4 z-20 mt-6 rounded-2xl border border-white/10 bg-black/90 p-2 shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={saveRecipe}
              disabled={saving}
              className="min-h-14 w-full rounded-xl bg-green-600 px-6 text-base font-bold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving Recipe..."
                : "Save and Open Recipe Card"}
            </button>
          </div>
        </section>
      )}

      {!searching &&
        !searchError &&
        results.length === 0 && (
          <section className="mt-8 rounded-3xl border border-dashed border-white/10 p-6">
            <p className="font-semibold text-zinc-300">
              Start with the dish
            </p>

            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Search first. Then compare the strongest recipe
              candidates before deciding which one deserves a
              deeper analysis.
            </p>
          </section>
        )}
    </main>
  );
}

