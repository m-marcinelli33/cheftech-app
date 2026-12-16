"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import {
  groceryCategories,
  parseGroceryIngredient,
  type GroceryIngredient,
} from "../../lib/grocery-ingredients";

type SearchResult = {
  title: string;
  url: string;
  source: string;
  description: string;
  analysisQuality: number;
  ingredientCount: number;
  stepCount: number;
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
  chefNotes: string[];
  analysisConfidence: number;
  url: string;
  extraction?: string;
};

function clampScore(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(value))
  );
}

function scoreStyle(score: number) {
  if (score >= 80) {
    return {
      label: "High",
      text: "text-emerald-300",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/25",
      dot: "bg-emerald-400",
    };
  }

  if (score >= 50) {
    return {
      label: "Medium",
      text: "text-amber-300",
      bg: "bg-amber-500/10",
      border: "border-amber-500/25",
      dot: "bg-amber-400",
    };
  }

  return {
    label: "Low",
    text: "text-rose-300",
    bg: "bg-rose-500/10",
    border: "border-rose-500/25",
    dot: "bg-rose-400",
  };
}

export default function SearchPage() {
  const router = useRouter();

  const [mainComponent, setMainComponent] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] =
    useState<SearchResult[]>([]);
  const [searching, setSearching] =
    useState(false);
  const [searchError, setSearchError] =
    useState("");
  const [
    searchedQuery,
    setSearchedQuery,
  ] = useState("");

  const [
    analyzingUrl,
    setAnalyzingUrl,
  ] = useState("");
  const [
    analysisError,
    setAnalysisError,
  ] = useState("");
  const [recipe, setRecipe] =
    useState<AnalyzedRecipe | null>(null);

  const [
    sourceName,
    setSourceName,
  ] = useState("");
  const [
    chefNotes,
    setChefNotes,
  ] = useState("");
  const [
    showAllNotes,
    setShowAllNotes,
  ] = useState(false);
  const [
    showEditor,
    setShowEditor,
  ] = useState(false);
  const [
    groceryIngredients,
    setGroceryIngredients,
  ] = useState<GroceryIngredient[]>([]);
  const [
    showAllGroceryIngredients,
    setShowAllGroceryIngredients,
  ] = useState(false);
  const [saving, setSaving] =
    useState(false);

  async function handleSubmit(
    event: FormEvent
  ) {
    event.preventDefault();

    const trimmed = query.trim() || (mainComponent ? mainComponent + " recipes" : "");

    if (!trimmed) {
      setSearchError(
        "Enter something you want to cook."
      );
      return;
    }

    setSearching(true);
    setSearchError("");
    setAnalysisError("");
    setResults([]);
    setRecipe(null);
    setChefNotes("");
    setShowAllNotes(false);
    setShowEditor(false);
    setGroceryIngredients([]);
    setShowAllGroceryIngredients(false);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { throw new Error("Sign in to search recipes."); }
      const response = await fetch(
        "/api/search-recipes",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            query: trimmed,
            mainComponent: mainComponent || undefined,
          }),
        }
      );

      const data =
        (await response.json()) as
          SearchResponse;

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.error ||
            "Recipe search failed."
        );
      }

      setResults(
        data.results ?? []
      );
      setSearchedQuery(
        data.query ?? trimmed
      );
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

  async function executeAnalysis(
    result: SearchResult
  ) {
    setAnalyzingUrl(result.url);
    setAnalysisError("");
    setRecipe(null);
    setChefNotes("");
    setShowAllNotes(false);
    setShowEditor(false);
    setGroceryIngredients([]);
    setShowAllGroceryIngredients(false);
    setSourceName(result.source);

    try {
      const response = await fetch(
        "/api/import-url",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            url: result.url,
            freeOnly: true,
          }),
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
            "Recipe analysis failed."
        );
      }

      const generatedNotes =
        Array.isArray(
          data.chefNotes
        )
          ? data.chefNotes
              .filter(
                (
                  note: unknown
                ): note is string =>
                  typeof note ===
                    "string" &&
                  note.trim().length > 0
              )
              .map(
                (note: string) =>
                  note.trim()
              )
          : [];

      const analyzed: AnalyzedRecipe =
        {
          success: true,
          title:
            typeof data.title ===
            "string"
              ? data.title
              : result.title,
          image:
            typeof data.image ===
            "string"
              ? data.image
              : "",
          description:
            typeof data.description ===
            "string"
              ? data.description
              : result.description,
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
          chefNotes:
            generatedNotes,
          analysisConfidence:
            clampScore(
              result.analysisQuality
            ),
          url: result.url,
          extraction:
            typeof data.extraction ===
            "string"
              ? data.extraction
              : "",
        };

      setRecipe(analyzed);
      setChefNotes(
        generatedNotes.join("\n")
      );

      setGroceryIngredients(
        analyzed.ingredients.map(
          (ingredient, index) =>
            parseGroceryIngredient(
              ingredient,
              index
            )
        )
      );

      setShowAllGroceryIngredients(false);

      window.setTimeout(() => {
        document
          .getElementById(
            "analysis-review"
          )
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
    field:
      | "title"
      | "description",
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
            ingredients:
              current.ingredients.map(
                (ingredient, i) =>
                  i === index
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

  function removeIngredient(
    index: number
  ) {
    setRecipe((current) =>
      current
        ? {
            ...current,
            ingredients:
              current.ingredients.filter(
                (_, i) =>
                  i !== index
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
            steps:
              current.steps.map(
                (step, i) =>
                  i === index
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
    setRecipe((current) =>
      current
        ? {
            ...current,
            steps:
              current.steps.filter(
                (_, i) =>
                  i !== index
              ),
          }
        : current
    );
  }

  function toggleGroceryIngredient(
    id: string
  ) {
    setGroceryIngredients((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              selected: !item.selected,
            }
          : item
      )
    );
  }

  function updateGroceryIngredient(
    id: string,
    field:
      | "quantity"
      | "measurement"
      | "ingredient"
      | "category",
    value: string
  ) {
    setGroceryIngredients((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  }

  function selectAllGroceryIngredients() {
    setGroceryIngredients((current) =>
      current.map((item) => ({
        ...item,
        selected: true,
      }))
    );
  }

  function selectNoGroceryIngredients() {
    setGroceryIngredients((current) =>
      current.map((item) => ({
        ...item,
        selected: false,
      }))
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
      } =
        await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        router.push("/login");
        return;
      }

      const recipeInsert =
        await supabase
          .from("recipes")
          .insert({
            user_id: user.id,
            title:
              recipe.title.trim(),
            description:
              recipe.description.trim(),
            chef_notes:
              chefNotes.trim(),
            image_url:
              recipe.image,
            source_type:
              "website",
            source_name:
              sourceName ||
              "Website Import",
            source_url:
              recipe.url,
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
        recipe.ingredients
          .map(
            (ingredient) => ({
              recipe_id:
                recipeId,
              ingredient:
                ingredient.trim(),
              quantity: "",
              unit: "",
              user_id: user.id,
            })
          )
          .filter(
            (row) =>
              row.ingredient
                .length > 0
          );

      if (
        ingredientRows.length > 0
      ) {
        const insert =
          await supabase
            .from(
              "recipe_ingredients"
            )
            .insert(
              ingredientRows
            );

        if (insert.error) {
          throw insert.error;
        }
      }

      const selectedGroceryItems =
        groceryIngredients
          .filter(
            (item) =>
              item.selected &&
              item.ingredient.trim().length > 0
          )
          .map(
            (item, index) => ({
              user_id: user.id,
              recipe_id: recipeId,
              ingredient:
                item.ingredient.trim(),
              quantity:
                item.quantity.trim(),
              unit:
                item.measurement.trim(),
              category:
                item.category ||
                "Other",
              checked: false,
              source_recipe_title:
                recipe.title.trim(),
              position: index,
            })
          );

      if (
        selectedGroceryItems.length > 0
      ) {
        const groceryInsert =
          await supabase
            .from("grocery_items")
            .insert(
              selectedGroceryItems
            );

        if (groceryInsert.error) {
          throw groceryInsert.error;
        }
      }

      const stepRows =
        recipe.steps
          .map(
            (
              instruction,
              index
            ) => ({
              recipe_id:
                recipeId,
              step_number:
                index + 1,
              instruction:
                instruction.trim(),
              user_id: user.id,
            })
          )
          .filter(
            (row) =>
              row.instruction
                .length > 0
          )
          .map(
            (row, index) => ({
              ...row,
              step_number:
                index + 1,
            })
          );

      if (stepRows.length > 0) {
        const insert =
          await supabase
            .from(
              "recipe_steps"
            )
            .insert(stepRows);

        if (insert.error) {
          throw insert.error;
        }
      }

      router.push(
        `/recipes/${recipeId}`
      );
      router.refresh();
    } catch (error: unknown) {
      console.error(
        "Save recipe failed:",
        error
      );

      setAnalysisError(
        error instanceof Error
          ? error.message
          : "Failed to save recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  const visibleNotes =
    recipe
      ? showAllNotes
        ? recipe.chefNotes
        : recipe.chefNotes.slice(
            0,
            3
          )
      : [];

  const visibleGroceryIngredients =
    showAllGroceryIngredients
      ? groceryIngredients
      : groceryIngredients.slice(0, 3);

  const selectedGroceryCount =
    groceryIngredients.filter(
      (item) => item.selected
    ).length;

  const allGrocerySelected =
    groceryIngredients.length > 0 &&
    selectedGroceryCount ===
      groceryIngredients.length;

  const isEmptyState =
    !searching &&
    results.length === 0 &&
    !recipe;

  return (
    <main
      className={
        isEmptyState
          ? "min-h-[calc(100svh-88px)] bg-[#eee5d3] text-[#142234] md:min-h-[calc(100vh-104px)]"
          : "mx-auto min-h-[calc(100vh-88px)] w-full max-w-4xl px-5 pb-24 pt-8 text-[var(--foreground)] sm:px-8 sm:pt-12"
      }
    >
      <div className="mx-auto w-full max-w-4xl bg-[#142234] px-5 py-6 text-[#f4eedf] sm:px-8">
        <h2 className="font-serif text-2xl">Discover New Dish</h2>
        <label htmlFor="main-component" className="mt-4 block text-sm font-semibold text-[#d8c394]">Choose your main component</label>
        <select id="main-component" value={mainComponent} onChange={(event) => setMainComponent(event.target.value)} className="mt-2 min-h-12 w-full rounded-lg border border-[#9b7b3f] bg-[#f4eedf] px-4 text-base text-[#142234]">
          <option value="">Select a component</option>
          {["Protein", "Seafood", "Dairy & Cheese", "Vegetables", "Pasta & Grains", "Baked Goods", "Other"].map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>
      {isEmptyState ? (
        <section className="relative min-h-[calc(100svh-88px)] overflow-hidden bg-[#eee5d3] sm:min-h-[920px] md:min-h-[calc(100vh-104px)] md:min-h-[calc(100vh-104px)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.32]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(67,54,43,0.12) 0.7px, transparent 0.7px)",
              backgroundSize:
                "5px 5px",
            }}
          />

          <div className="relative z-20 mx-auto min-h-[850px] w-full max-w-6xl px-5 pt-5 sm:min-h-[920px] md:px-10 md:pt-8">
            <div className="flex items-start justify-between gap-5">
              <p
                className="max-w-[8rem] -rotate-2 text-[1.4rem] leading-[0.86] text-[#142234] md:max-w-[11rem] md:text-[1.8rem]"
                style={{
                  fontFamily:
                    '"Caveat", cursive',
                }}
              >
                Better
                <br />
                food
                <br />
                happens
                <br />
                here.
                <span className="mt-1 block h-[2px] w-12 -rotate-3 bg-[#142234]" />
              </p>

              <div className="max-w-[9.5rem] rotate-1 text-[#403a35] md:max-w-[13rem]">
                <p
                  className="text-[1rem] leading-[0.9] md:text-[1.3rem]"
                  style={{
                    fontFamily:
                      '"Caveat", cursive',
                  }}
                >
                  Same recipe.
                  <br />
                  A little better
                  <br />
                  every time.
                </p>

                <span className="mt-1 block h-px w-20 rotate-1 bg-[#403a35]" />

                <ul
                  className="mt-2 space-y-0.5 text-[0.82rem] leading-none md:text-base"
                  style={{
                    fontFamily:
                      '"Caveat", cursive',
                  }}
                >
                  {[
                    "Cook",
                    "Taste",
                    "Adjust",
                    "Repeat",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-1.5"
                    >
                      <span className="h-2.5 w-2.5 border border-[#403a35]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="relative z-30 mt-8 md:mt-12 md:max-w-2xl">
              <h1
                className="text-[3rem] leading-[0.82] tracking-[-0.045em] text-[#181716] md:text-[5.4rem]"
                style={{
                  fontFamily:
                    '"DM Serif Display", Georgia, serif',
                }}
              >
                What are
                <br />
                you{" "}
                <span className="relative inline-block">
                  <span className="relative">
                    cooking?
                  </span>

                  <span
                    aria-hidden="true"
                    className="absolute left-[-3%] top-[51%] h-[5px] w-[108%] -rotate-3 rounded-full bg-[#9b7b3f] md:h-[8px]"
                  />
                </span>
              </h1>

              <div className="relative -mt-3 ml-[4.1rem] w-fit md:-mt-6 md:ml-[8rem]">
                <span
                  className="relative z-10 block -rotate-3 text-[3.65rem] leading-[0.82] text-[#9b7b3f] md:text-[6rem]"
                  style={{
                    fontFamily:
                      '"Caveat Brush", "Caveat", cursive',
                  }}
                >
                  perfecting.
                </span>

                <span
                  aria-hidden="true"
                  className="ml-3 mt-1 block h-[3px] w-[92%] rotate-[-2deg] rounded-full bg-[#9b7b3f] md:h-[4px]"
                />

                <span
                  aria-hidden="true"
                  className="ml-1 mt-1 block h-[2px] w-[98%] rotate-[1deg] rounded-full bg-[#9b7b3f] md:h-[3px]"
                />
              </div>

              <form
                onSubmit={handleSubmit}
                className="relative z-40 mt-6 md:mt-8"
              >
                <label
                  htmlFor="recipe-search"
                  className="sr-only"
                >
                  Search recipes
                </label>

                <div className="flex min-h-[3.5rem] border-2 border-[#142234] bg-[#f4eedf] shadow-[5px_6px_0_rgba(39,35,31,0.13)] md:min-h-[4.1rem]">
                  <input
                    id="recipe-search"
                    value={query}
                    onChange={(event) =>
                      setQuery(
                        event.target.value
                      )
                    }
                    placeholder="Lasagna"
                    disabled={searching}
                    autoComplete="off"
                    enterKeyHint="search"
                    className="min-w-0 flex-1 bg-transparent px-4 text-[1.05rem] font-medium text-[#142234] outline-none placeholder:text-[#7b8079] md:px-5 md:text-xl"
                  />

                  <button
                    type="submit"
                    disabled={searching}
                    className="flex min-w-[7.5rem] items-center justify-center gap-2 bg-[#9b7b3f] px-4 text-[0.72rem] font-black uppercase tracking-[0.14em] text-white transition hover:bg-[#755b2d] disabled:opacity-50 md:min-w-[10rem] md:text-sm"
                  >
                    Search
                    <span
                      aria-hidden="true"
                      className="text-lg font-normal"
                    >
                      →
                    </span>
                  </button>
                </div>
              </form>

              {searchError && (
                <p
                  role="alert"
                  className="mt-3 text-sm font-semibold text-[#a54545]"
                >
                  {searchError}
                </p>
              )}
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[12rem] left-6 z-10 h-24 w-24 rounded-full border-[5px] border-[#9b7b3f]/20 md:bottom-28 md:left-[34%] md:h-32 md:w-32"
            />

            <p
              className="absolute bottom-[13rem] left-6 z-20 -rotate-3 text-[1.3rem] leading-[0.82] text-[#26384a] md:bottom-20 md:left-10 md:text-[1.7rem]"
              style={{
                fontFamily:
                  '"Caveat", cursive',
              }}
            >
              Ideas
              <br />
              Ingredients
              <br />
              Technique
              <br />
              Progress
              <br />
              Better dishes.
              <span className="mt-1 block h-[2px] w-20 -rotate-2 bg-[#26384a]" />
            </p>

            <p
              className="absolute bottom-[10rem] right-5 z-30 rotate-2 text-right text-[1.15rem] leading-[0.88] text-[#26384a] md:bottom-20 md:right-[34%] md:text-[1.6rem]"
              style={{
                fontFamily:
                  '"Caveat", cursive',
              }}
            >
              Good
              <br />
              recipes
              <br />
              lead to
              <br />
              great
              <br />
              dishes.
              <span className="ml-auto mt-1 block h-[2px] w-16 rotate-2 bg-[#26384a]" />
            </p>

            <div className="absolute bottom-[2.5rem] left-5 z-30 -rotate-3 bg-[#d8c394] px-4 py-4 shadow-[3px_4px_0_rgba(75,58,43,0.14)] md:bottom-5 md:left-[28%]">
              <span
                aria-hidden="true"
                className="absolute -top-3 left-[35%] h-6 w-16 rotate-2 bg-[#eadfca]/80"
              />

              <p
                className="text-[1.15rem] leading-[0.88] text-[#26384a] md:text-[1.45rem]"
                style={{
                  fontFamily:
                    '"Caveat", cursive',
                }}
              >
                A more
                <br />
                curious cook
                <br />
                tomorrow.
              </p>

              <span className="mt-1 block h-[2px] w-16 -rotate-2 bg-[#26384a]" />
            </div>
          </div>

          <div className="absolute bottom-5 left-5 z-40 flex items-center gap-2.5 md:bottom-7 md:left-10">
            <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-[#142234] bg-[#f4eedf] shadow-[2px_3px_0_rgba(39,35,31,0.14)] md:h-14 md:w-14">
              <img
                src="/ikiru-ventures-logo.jpeg"
                alt="Ikiru Ventures LLC"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="leading-none">
              <p className="text-[9px] font-black uppercase tracking-[0.15em] text-[#142234] md:text-[10px]">
                Ikiru Ventures LLC
              </p>

              <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.2em] text-[#9b7b3f] md:text-[9px]">
                1.0 Beta Testing
              </p>
            </div>
          </div>

          <img
            src="/notebook-food.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 z-10 h-[30rem] w-auto max-w-none object-contain object-bottom-right md:h-[72%]"
          />
        </section>
      ) : (
        <section>
          <p className="text-sm font-semibold text-[var(--intelligence)]">
            Recipe search
          </p>

          <h1 className="mt-2 text-[2rem] font-bold leading-[1.08] tracking-tight sm:text-5xl">
            What are you cooking?
          </h1>

          <form
            onSubmit={handleSubmit}
            className="mt-6"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-lg shadow-black/10">
              <label
                htmlFor="recipe-search"
                className="sr-only"
              >
                Search recipes
              </label>

              <input
                id="recipe-search"
                value={query}
                onChange={(event) =>
                  setQuery(
                    event.target.value
                  )
                }
                placeholder="Lasagna"
                disabled={searching}
                className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--subtle)] disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={searching}
                aria-label="Search recipes"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-xl font-bold text-[#0b0a0d] disabled:opacity-50"
              >
                {searching
                  ? "..."
                  : "→"}
              </button>
            </div>
          </form>

          {searchError && (
            <p className="mt-3 text-sm text-red-300">
              {searchError}
            </p>
          )}
        </section>
      )}
      {searching && (
        <section className="mt-8">
          <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--intelligence)]" />
            Checking recipe sources...
          </div>
        </section>
      )}

      {!searching &&
        results.length > 0 && (
          <section className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">
                  Best matches
                </h2>

                <p className="mt-1 text-sm text-[var(--muted)]">
                  {searchedQuery}
                </p>
              </div>

              <span className="text-xs text-[var(--subtle)]">
                {results.length} results
              </span>
            </div>

            <div className="mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {results.map(
                (
                  result,
                  index
                ) => {
                  const score =
                    scoreStyle(
                      result.analysisQuality
                    );

                  const isAnalyzing =
                    analyzingUrl ===
                    result.url;

                  return (
                    <article
                      key={`${result.url}-${index}`}
                      className="py-5"
                    >
                      <div className="flex gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="max-w-[70%] truncate text-xs font-semibold text-[var(--intelligence)]">
                              {result.source ||
                                "Recipe source"}
                            </p>

                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-bold ${score.text} ${score.bg} ${score.border}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${score.dot}`}
                              />
                              {
                                result.analysisQuality
                              }
                              %
                            </span>
                          </div>

                          <h3 className="mt-2 text-lg font-bold leading-snug">
                            {result.title}
                          </h3>

                          {result.description && (
                            <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--muted)]">
                              {
                                result.description
                              }
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--subtle)]">
                            <span>
                              {
                                result.ingredientCount
                              }{" "}
                              ingredients
                            </span>

                            <span>
                              {
                                result.stepCount
                              }{" "}
                              steps
                            </span>

                            <span
                              className={
                                score.text
                              }
                            >
                              {
                                score.label
                              }{" "}
                              parse confidence
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2">
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-[var(--border-strong)] px-3 text-sm font-semibold text-[var(--muted)]"
                        >
                          Original
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            executeAnalysis(
                              result
                            )
                          }
                          disabled={
                            analyzingUrl.length >
                            0
                          }
                          className="flex min-h-11 flex-[1.35] items-center justify-center rounded-xl bg-[var(--primary)] px-3 text-sm font-bold text-[#0b0a0d] disabled:opacity-50"
                        >
                          {isAnalyzing
                            ? "Analyzing..."
                            : "Analyze"}
                        </button>
                      </div>
                    </article>
                  );
                }
              )}
            </div>
          </section>
        )}

      {analysisError && (
        <p className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {analysisError}
        </p>
      )}

      {recipe && (
        <section
          id="analysis-review"
          className="mt-12 scroll-mt-20"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--intelligence)]">
                Analysis complete
              </p>

              <h2 className="mt-1 text-3xl font-bold leading-tight">
                {recipe.title}
              </h2>
            </div>

            {(() => {
              const score =
                scoreStyle(
                  recipe.analysisConfidence
                );

              return (
                <div
                  className={`shrink-0 rounded-xl border px-3 py-2 text-center ${score.bg} ${score.border}`}
                >
                  <div
                    className={`text-xl font-bold ${score.text}`}
                  >
                    {
                      recipe.analysisConfidence
                    }
                    %
                  </div>

                  <div
                    className={`text-[10px] font-semibold ${score.text}`}
                  >
                    confidence
                  </div>
                </div>
              );
            })()}
          </div>

          {recipe.description && (
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              {recipe.description}
            </p>
          )}

          <a
            href={recipe.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex text-sm font-semibold text-[var(--primary-hover)]"
          >
            View source
          </a>

          {recipe.image && (
            <div className="mt-6 overflow-hidden rounded-2xl bg-[var(--surface)]">
              <img
                src={recipe.image}
                alt={recipe.title}
                className="max-h-[420px] w-full object-cover"
              />
            </div>
          )}

          <section className="mt-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--intelligence)]">
                  Cooking intelligence
                </p>

                <h3 className="mt-1 text-2xl font-bold">
                  Chef Notes
                </h3>
              </div>

              <span className="text-xs text-[var(--subtle)]">
                {
                  recipe.chefNotes
                    .length
                }{" "}
                notes
              </span>
            </div>

            {visibleNotes.length > 0 ? (
              <div className="mt-4">
                {visibleNotes.map(
                  (
                    note,
                    index
                  ) => (
                    <div
                      key={`${note}-${index}`}
                      className="flex gap-3 border-b border-[var(--border)] py-4 first:border-t"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--intelligence-soft)] text-xs font-bold text-[var(--intelligence)]">
                        {index + 1}
                      </span>

                      <p className="pt-0.5 text-sm leading-6">
                        {note}
                      </p>
                    </div>
                  )
                )}

                {recipe.chefNotes
                  .length > 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowAllNotes(
                        (current) =>
                          !current
                      )
                    }
                    className="mt-3 min-h-11 text-sm font-bold text-[var(--primary-hover)]"
                  >
                    {showAllNotes
                      ? "Show fewer"
                      : `Show all ${recipe.chefNotes.length} notes`}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
                No reliable Chef Notes were
                found in the source article.
              </p>
            )}
          </section>

          {groceryIngredients.length > 0 && (
            <section className="mt-9 border-y-2 border-[#26384a] bg-[#eee5d3] px-3 py-6 text-[#142234] sm:px-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p
                    className="text-[1.15rem] leading-none text-[#9b7b3f]"
                    style={{
                      fontFamily:
                        '"Caveat", cursive',
                    }}
                  >
                    Before you save...
                  </p>

                  <h3
                    className="mt-2 text-[2rem] leading-[0.95] tracking-[-0.025em]"
                    style={{
                      fontFamily:
                        '"DM Serif Display", Georgia, serif',
                    }}
                  >
                    Import to Grocery List?
                  </h3>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-[#6c746f]">
                    Keep the ingredients you need and uncheck anything already in the kitchen.
                  </p>
                </div>

                <div className="shrink-0 border-2 border-[#26384a] bg-[#f4eedf] px-3 py-2 text-center shadow-[3px_4px_0_rgba(50,43,39,0.12)]">
                  <p className="text-xl font-black text-[#9b7b3f]">
                    {selectedGroceryCount}
                  </p>

                  <p className="text-[8px] font-black uppercase tracking-[0.14em] text-[#536273]">
                    Selected
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#aaa18e] pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={
                      selectAllGroceryIngredients
                    }
                    disabled={allGrocerySelected}
                    className="min-h-9 border border-[#747a74] bg-[#f4eedf] px-3 text-[10px] font-black uppercase tracking-[0.12em] text-[#536273] disabled:opacity-40"
                  >
                    Select all
                  </button>

                  <button
                    type="button"
                    onClick={
                      selectNoGroceryIngredients
           }
                    disabled={
                      selectedGroceryCount === 0
                    }
                    className="min-h-9 border border-[#747a74] bg-[#f4eedf] px-3 text-[10px] font-black uppercase tracking-[0.12em] text-[#536273] disabled:opacity-40"
                  >
                    Select none
                  </button>
                </div>

                <p className="text-xs font-semibold text-[#747a74]">
                  {groceryIngredients.length} ingredients
                </p>
              </div>

              <div className="mt-4 hidden grid-cols-[2.4rem_0.65fr_1fr_2fr_1.5fr] gap-2 border-b-2 border-[#26384a] pb-2 text-[9px] font-black uppercase tracking-[0.12em] text-[#6c746f] sm:grid">
                <span />
                <span>Qty.</span>
                <span>Measurement</span>
                <span>Ingredient</span>
                <span>Grocery section</span>
              </div>

              <div className="divide-y divide-[#c6bca8] border-b-2 border-[#26384a]">
                {visibleGroceryIngredients.map(
                  (item) => (
                    <article
                      key={item.id}
                      className={`py-4 transition ${
                        item.selected
                          ? ""
                          : "opacity-45"
                      }`}
                    >
                      <div className="flex items-start gap-3 sm:grid sm:grid-cols-[2.4rem_0.65fr_1fr_2fr_1.5fr] sm:items-center sm:gap-2">
                        <label className="mt-6 flex shrink-0 sm:mt-0">
                          <span className="sr-only">
                            Include {item.ingredient}
                          </span>

                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() =>
                              toggleGroceryIngredient(
                                item.id
                              )
                            }
                            className="h-6 w-6 accent-[#9b7b3f]"
                          />
                        </label>

                        <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:contents">
                          <label>
                            <span className="mb-1 block text-[8px] font-black uppercase tracking-[0.11em] text-[#747a74] sm:hidden">
                              Qty.
                            </span>

                            <input
                              value={item.quantity}
                              onChange={(event) =>
                                updateGroceryIngredient(
                                  item.id,
                                  "quantity",
                                  event.target.value
                                )
                              }
                              disabled={!item.selected}
                              placeholder="1"
                              className="min-h-11 w-full border border-[#aaa18e] bg-[#fbf7ee] px-2 text-sm font-bold text-[#142234] outline-none disabled:bg-[#ded4c1]"
                            />
                          </label>

                          <label>
                            <span className="mb-1 block text-[8px] font-black uppercase tracking-[0.11em] text-[#747a74] sm:hidden">
                              Measurement
                            </span>

                            <input
                              value={
                                item.measurement
                              }
                              onChange={(event) =>
                                updateGroceryIngredient(
                                  item.id,
                                  "measurement",
                                  event.target.value
                                )
                              }
                              disabled={!item.selected}
                              placeholder="each"
                              className="min-h-11 w-full border border-[#aaa18e] bg-[#fbf7ee] px-2 text-sm font-semibold text-[#142234] outline-none disabled:bg-[#ded4c1]"
                            />
                          </label>

                          <label className="col-span-2">
                            <span className="mb-1 block text-[8px] font-black uppercase tracking-[0.11em] text-[#747a74] sm:hidden">
                              Ingredient
                            </span>

                            <input
                              value={item.ingredient}
                              onChange={(event) =>
                                updateGroceryIngredient(
                                  item.id,
                                  "ingredient",
                                  event.target.value
                                )
                              }
                              disabled={!item.selected}
                              className="min-h-11 w-full border border-[#aaa18e] bg-[#fbf7ee] px-3 text-sm font-semibold text-[#142234] outline-none disabled:bg-[#ded4c1]"
                            />
                          </label>

                          <label className="col-span-2">
                            <span className="mb-1 block text-[8px] font-black uppercase tracking-[0.11em] text-[#747a74] sm:hidden">
                              Grocery section
                            </span>

                            <select
                              value={item.category}
                              onChange={(event) =>
                                updateGroceryIngredient(
                                  item.id,
                                  "category",
                                  event.target.value
                                )
                              }
                              disabled={!item.selected}
                              className="min-h-11 w-full border border-[#aaa18e] bg-[#fbf7ee] px-2 text-sm font-semibold text-[#142234] outline-none disabled:bg-[#ded4c1]"
                            >
                              {groceryCategories.map(
                                (category) => (
                                  <option
                                    key={category}
                                    value={category}
                                  >
                                    {category}
                                  </option>
                                )
                              )}
                            </select>
                          </label>
                        </div>
                      </div>
                    </article>
                  )
                )}
              </div>

              {groceryIngredients.length > 3 && (
                <button
                  type="button"
                  onClick={() =>
                    setShowAllGroceryIngredients(
                      (current) => !current
                    )
                  }
                  className="mt-3 min-h-11 text-sm font-black text-[#9b7b3f]"
                >
                  {showAllGroceryIngredients
                    ? "Show fewer"
                    : `Show all ${groceryIngredients.length} ingredients`}
                </button>
              )}

              <p
                className="mt-4 text-[1.05rem] leading-none text-[#6c746f]"
                style={{
                  fontFamily:
                    '"Caveat", cursive',
                }}
              >
                Selected items will join the Grocery List when this recipe is saved.
              </p>
            </section>
          )}

          <section className="mt-8 border-y border-[var(--border)] py-5">
            <button
              type="button"
              onClick={() =>
                setShowEditor(
                  (current) =>
                    !current
                )
              }
              className="flex w-full items-center justify-between gap-4 text-left"
            >
              <div>
                <p className="font-bold">
                  Review recipe details
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  {
                    recipe.ingredients
                      .length
                  }{" "}
                  ingredients ·{" "}
                  {
                    recipe.steps
                      .length
                  }{" "}
                  steps
                </p>
              </div>

              <span className="text-sm font-bold text-[var(--primary-hover)]">
                {showEditor
                  ? "Close"
                  : "Edit"}
              </span>
            </button>

            {showEditor && (
              <div className="mt-6 space-y-7">
                <div>
                  <label
                    htmlFor="recipe-title"
                    className="text-xs font-semibold text-[var(--muted)]"
                  >
                    Title
                  </label>

                  <input
                    id="recipe-title"
                    value={recipe.title}
                    onChange={(event) =>
                      updateRecipeField(
                        "title",
                        event.target.value
                      )
                    }
                    className="mt-2 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 font-semibold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="recipe-description"
                    className="text-xs font-semibold text-[var(--muted)]"
                  >
                    Description
                  </label>

                  <textarea
                    id="recipe-description"
                    value={
                      recipe.description
                    }
                    onChange={(event) =>
                      updateRecipeField(
                        "description",
               event.target.value
                      )
                    }
                    className="mt-2 min-h-28 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-sm leading-6"
                  />
                </div>

                <div>
                  <h4 className="font-bold">
                    Chef Notes
                  </h4>

                  <textarea
                    value={chefNotes}
                    onChange={(event) =>
                      setChefNotes(
                        event.target.value
                      )
                    }
                    className="mt-3 min-h-40 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-sm leading-6"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold">
                      Ingredients
                    </h4>

                    <button
                      type="button"
                      onClick={
                        addIngredient
                      }
                      className="text-sm font-semibold text-[var(--primary-hover)]"
                    >
                      Add
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {recipe.ingredients.map(
                      (
                        ingredient,
                        index
                      ) => (
                        <div
                          key={`ingredient-${index}`}
                          className="flex gap-2"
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
                                event.target
                                  .value
                              )
                            }
                            className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              removeIngredient(
                                index
                              )
                            }
                            className="px-2 text-xs font-semibold text-red-300"
                          >
                            Remove
                          </button>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold">
                      Instructions
                    </h4>

                    <button
                      type="button"
                      onClick={addStep}
                      className="text-sm font-semibold text-[var(--primary-hover)]"
                    >
                      Add
                    </button>
                  </div>

                  <div className="mt-3 space-y-4">
                    {recipe.steps.map(
                      (
                        step,
                        index
                      ) => (
                        <div
                          key={`step-${index}`}
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs font-bold text-[var(--intelligence)]">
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
                              className="text-xs font-semibold text-red-300"
                            >
                              Remove
                            </button>
                          </div>

                          <textarea
                            value={step}
                            onChange={(
                              event
                            ) =>
                              updateStep(
                                index,
                                event.target
                                  .value
                              )
                            }
                            className="min-h-28 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-6"
                          />
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          <div className="sticky bottom-4 z-20 mt-6 rounded-2xl border border-[var(--border)] bg-[var(--background-deep)]/95 p-2 shadow-2xl backdrop-blur">
            <button
              type="button"
              onClick={saveRecipe}
              disabled={saving}
              className="min-h-13 w-full rounded-xl bg-[var(--primary)] px-5 py-3.5 text-sm font-bold text-[#0b0a0d] disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : "Save Recipe"}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}








