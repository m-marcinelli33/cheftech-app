"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import {
  MEAL_TARGET_MAIN,
  assignRecipeToMeal,
  loadMealWorkspace,
} from "../../lib/meal-workspace";
import {
  mainComponentTree,
  resolveComponentPath,
  type ComponentNode,
} from "../../lib/main-components";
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
  source?: "internal" | "external";
  collectionsOnly?: boolean;
  paidSearchDisabled?: boolean;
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

  return Math.max(0, Math.min(100, Math.round(value)));
}

function qualityStyle(score: number) {
  if (score >= 80) {
    return { label: "Strong recipe data", color: "text-[var(--quality-high)] border-[var(--quality-high)]" };
  }
  if (score >= 50) {
    return { label: "Partial recipe data", color: "text-[var(--quality-medium)] border-[var(--quality-medium)]" };
  }
  if (score > 0) {
    return { label: "Weak recipe data", color: "text-[var(--quality-low)] border-[var(--quality-low)]" };
  }
  return { label: "Not yet checked", color: "text-[var(--subtle)] border-[var(--border-strong)]" };
}

const inputClass =
  "min-h-11 w-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ivory)] outline-none focus:border-[var(--gold)] disabled:opacity-40";

export default function SearchPage() {
  const router = useRouter();

  const [pickerPath, setPickerPath] = useState<string[]>([]);
  const [mainComponent, setMainComponent] = useState("");
  const [componentPathText, setComponentPathText] = useState("");
  const [mealTarget, setMealTarget] = useState("");
  const [mealTargetLabel, setMealTargetLabel] = useState("");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultSource, setResultSource] = useState<"" | "internal" | "external">("");
  const [collectionsOnly, setCollectionsOnly] = useState(false);
  const [libraryOnly, setLibraryOnly] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");

  const [analyzingUrl, setAnalyzingUrl] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [recipe, setRecipe] = useState<AnalyzedRecipe | null>(null);

  const [sourceName, setSourceName] = useState("");
  const [chefNotes, setChefNotes] = useState("");
  const [showAllNotes, setShowAllNotes] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [groceryIngredients, setGroceryIngredients] = useState<GroceryIngredient[]>([]);
  const [showAllGroceryIngredients, setShowAllGroceryIngredients] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("mealTarget") || "";
    if (!target) return;
    setMealTarget(target);
    if (target === MEAL_TARGET_MAIN) {
      setMealTargetLabel("the main dish");
      return;
    }
    const workspace = loadMealWorkspace();
    const index = workspace.sides.findIndex((s) => s.id === target);
    if (index >= 0) {
      const category = workspace.sides[index].category;
      setMealTargetLabel(
        "Side " + (index + 1) + (category ? " (" + category + ")" : "")
      );
    } else {
      setMealTargetLabel("a new side");
    }
  }, []);

  const pickedNodes = resolveComponentPath(pickerPath);
  const currentNode: ComponentNode | undefined = pickedNodes[pickedNodes.length - 1];
  const pickerOptions: ComponentNode[] = currentNode
    ? currentNode.children ?? []
    : mainComponentTree;

  function resetSearchState() {
    setSearchError("");
    setAnalysisError("");
    setResults([]);
    setResultSource("");
    setCollectionsOnly(false);
    setLibraryOnly(false);
    setRecipe(null);
    setChefNotes("");
    setShowAllNotes(false);
    setShowEditor(false);
    setGroceryIngredients([]);
    setShowAllGroceryIngredients(false);
  }

  async function runSearch(searchText: string, component: string) {
    const trimmed = searchText.trim();

    if (!trimmed) {
      setSearchError("Choose a dish above or type what you want to cook.");
      return;
    }

    setSearching(true);
    resetSearchState();

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Sign in to search recipes.");
      }

      const response = await fetch("/api/search-recipes", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: trimmed,
          mainComponent: component || undefined,
        }),
      });

      const data = (await response.json()) as SearchResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Recipe search failed.");
      }

      setResults(data.results ?? []);
      setResultSource(data.source ?? "");
      setCollectionsOnly(data.collectionsOnly === true);
      setLibraryOnly(data.paidSearchDisabled === true);
      setSearchedQuery(data.query ?? trimmed);

      window.setTimeout(() => {
        document
          .getElementById("search-results")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    } catch (error: unknown) {
      setSearchError(
        error instanceof Error ? error.message : "Recipe search failed."
      );
    } finally {
      setSearching(false);
    }
  }

  function choosePickerNode(node: ComponentNode) {
    const nextPath = [...pickerPath, node.id];
    setPickerPath(nextPath);

    if (node.children && node.children.length > 0) {
      return;
    }

    const nodes = resolveComponentPath(nextPath);
    const family = nodes[1]?.label ?? nodes[0]?.label ?? "";
    setMainComponent(family);
    setComponentPathText(nodes.map((n) => n.label).join(" / "));

    if (node.query) {
      setQuery(node.label);
      runSearch(node.query, family);
    } else {
      document.getElementById("recipe-search")?.focus();
    }
  }

  function searchWholeFamily() {
    if (!currentNode) return;
    const nodes = pickedNodes;
    const family = nodes[1]?.label ?? nodes[0]?.label ?? "";
    setMainComponent(family);
    setComponentPathText(nodes.map((n) => n.label).join(" / "));
    setQuery(currentNode.label);
    runSearch(currentNode.label.toLowerCase(), family);
  }

  function goToPickerLevel(depth: number) {
    setPickerPath((current) => current.slice(0, depth));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    runSearch(query, mainComponent);
  }

  function addToMeal() {
    if (!recipe) return;
    const target = mealTarget || MEAL_TARGET_MAIN;
    assignRecipeToMeal(
      target,
      {
        title: recipe.title,
        url: recipe.url,
        source: sourceName || recipe.url,
        image: recipe.image || "",
        ingredients: recipe.ingredients,
        steps: recipe.steps,
      },
      target === MEAL_TARGET_MAIN ? componentPathText || mainComponent : undefined
    );
    router.push("/meal");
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

  const mealButtonLabel = !mealTarget || mealTarget === MEAL_TARGET_MAIN
    ? "Use as Main Dish"
    : "Use for " + mealTargetLabel;

  return (
    <main className="mx-auto min-h-[calc(100vh-92px)] w-full max-w-3xl px-5 pb-40 pt-8 sm:px-6 md:py-12">
      <header className="text-center">
        <p className="mm-label">Discover New Dish</p>
        <h1 className="mm-display mt-3 text-4xl leading-[1.05] text-[var(--ivory)] sm:text-5xl">
          What are you cooking?
        </h1>
        <div className="mx-auto my-5 flex max-w-xs items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--gold-dark)]" />
          <span className="text-sm text-[var(--gold)]">{"\u25C6"}</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--gold-dark)]" />
        </div>
      </header>

      {mealTarget && (
        <div className="mb-5 flex items-center justify-between gap-3 border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-3">
          <p className="text-sm text-[var(--ivory)]">
            Choosing <span className="font-bold text-[var(--gold-light)]">{mealTargetLabel}</span> for your meal
          </p>
          <button
            type="button"
            onClick={() => router.push("/meal")}
            className="shrink-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--gold)]"
          >
            Back to meal
          </button>
        </div>
      )}

      <section className="mm-surface-raised relative overflow-hidden p-5 sm:p-7">
        <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-70" />

        <p className="mm-label">Choose your main component</p>

        <nav aria-label="Component path" className="mt-3 flex flex-wrap items-center gap-1 text-sm">
          <button
            type="button"
            onClick={() => goToPickerLevel(0)}
            className={pickedNodes.length === 0 ? "font-bold text-[var(--ivory)]" : "text-[var(--gold)] underline-offset-4 hover:underline"}
          >
            All
          </button>
          {pickedNodes.map((node, index) => (
            <span key={node.id} className="flex items-center gap-1">
              <span className="text-[var(--subtle)]">/</span>
              <button
                type="button"
                onClick={() => goToPickerLevel(index + 1)}
                className={index === pickedNodes.length - 1 ? "font-bold text-[var(--ivory)]" : "text-[var(--gold)] underline-offset-4 hover:underline"}
              >
                {node.label}
              </button>
            </span>
          ))}
        </nav>

        {pickerOptions.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {pickerOptions.map((node) => {
              const isGroup = !!node.children && node.children.length > 0;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => choosePickerNode(node)}
                  disabled={searching}
                  className="group flex min-h-20 flex-col justify-between border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--gold)] hover:bg-[var(--surface-raised)] disabled:opacity-50"
                >
                  <span className="block text-base font-bold leading-snug text-[var(--ivory)]">
                    {node.label}
                  </span>
                  <span className="mt-2 block text-xs text-[var(--muted)]">
                    {isGroup
                      ? node.children!.map((c) => c.label).join(", ")
                      : node.query
                        ? "Find recipes"
                        : "Type your dish below"}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-[var(--muted)]">
            Type the dish you have in mind below.
          </p>
        )}

        {currentNode && currentNode.children && currentNode.children.length > 0 && pickedNodes.length > 1 && (
          <button
            type="button"
            onClick={searchWholeFamily}
            disabled={searching}
            className="mm-button-secondary mt-3 min-h-11 w-full px-4 text-sm font-bold disabled:opacity-50"
          >
            Search all {currentNode.label.toLowerCase()} recipes
          </button>
        )}

        <div className="mm-rule my-6" />

        <form onSubmit={handleSubmit}>
          <label htmlFor="recipe-search" className="mm-label block">
            Or search for a specific dish
          </label>
          <div className="mt-3 flex min-h-13 border border-[var(--border-strong)] bg-[var(--surface)] focus-within:border-[var(--gold)]">
            <input
              id="recipe-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Lasagna"
              disabled={searching}
              autoComplete="off"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent px-4 text-base text-[var(--ivory)] outline-none placeholder:text-[var(--subtle)] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={searching}
              className="mm-button-primary min-w-28 px-4 text-xs uppercase tracking-[0.14em] disabled:opacity-50"
            >
              {searching ? "Searching" : "Search"}
            </button>
          </div>
        </form>

        {componentPathText && (
          <p className="mt-3 text-xs text-[var(--muted)]">
            Main component: <span className="text-[var(--gold-light)]">{componentPathText}</span>
          </p>
        )}

        {searchError && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[var(--quality-low)]">
            {searchError}
          </p>
        )}
      </section>

      {searching && (
        <section className="mt-8 flex items-center gap-3 text-sm text-[var(--muted)]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--gold)]" />
          Checking recipe sources...
        </section>
      )}

      {!searching && libraryOnly && results.length === 0 && searchedQuery && (
        <section id="search-results" className="mm-surface mt-10 scroll-mt-28 p-5">
          <p className="mm-label">Your Monsu library</p>
          <h2 className="mm-display mt-2 text-2xl capitalize text-[var(--ivory)]">
            No saved recipes for {searchedQuery} yet
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            Found a recipe you like on another site? Import it by its link &mdash; that&rsquo;s free and adds it to your library.
          </p>
          <button
            type="button"
            onClick={() => router.push("/import-url")}
            className="mm-button-primary mt-4 min-h-12 w-full px-4 text-sm"
          >
            Import a recipe link
          </button>
        </section>
      )}

      {!searching && results.length > 0 && (
        <section id="search-results" className="mt-10 scroll-mt-28">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="mm-label">
                {resultSource === "internal" ? "From your Monsu library" : "Best matches"}
              </p>
              <h2 className="mm-display mt-2 text-3xl capitalize text-[var(--ivory)]">
                {searchedQuery}
              </h2>
            </div>
            <span className="text-xs text-[var(--subtle)]">
              {results.length} {results.length === 1 ? "recipe" : "recipes"}
            </span>
          </div>

          {collectionsOnly && (
            <p className="mt-4 border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-3 text-sm leading-6 text-[var(--ivory)]">
              Only recipe collections came back for this search. Open one with Original to find a single recipe, or try a more specific dish such as &ldquo;crispy baked chicken thighs&rdquo;.
            </p>
          )}

          <div className="mt-5 space-y-3">
            {results.map((result, index) => {
              const quality = qualityStyle(result.analysisQuality);
              const isAnalyzing = analyzingUrl === result.url;

              return (
                <article key={`${result.url}-${index}`} className="mm-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="max-w-[60%] truncate text-xs font-bold uppercase tracking-[0.12em] text-[var(--gold)]">
                      {result.source || "Recipe source"}
                    </p>
                    <span className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${quality.color}`}>
                      {quality.label}
                    </span>
                  </div>

                  <h3 className="mm-display mt-2 text-xl leading-snug text-[var(--ivory)]">
                    {result.title}
                  </h3>

                  {result.description && (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--muted)]">
                      {result.description}
                    </p>
                  )}

                  {result.analysisQuality > 0 && (
                    <p className="mt-2 text-xs text-[var(--subtle)]">
                      {result.ingredientCount} ingredients {"\u00B7"} {result.stepCount} steps
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-[1fr_1.4fr] gap-2">
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mm-button-secondary flex min-h-11 items-center justify-center px-3 text-sm font-semibold"
                    >
                      Original
                    </a>
                    <button
                      type="button"
                      onClick={() => executeAnalysis(result)}
                      disabled={analyzingUrl.length > 0}
                      className="mm-button-primary flex min-h-11 items-center justify-center px-3 text-sm disabled:opacity-50"
                    >
                      {isAnalyzing ? "Analyzing..." : "Analyze"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {analysisError && (
        <p className="mt-6 border border-[var(--quality-low)] px-4 py-3 text-sm text-[var(--quality-low)]">
          {analysisError}
        </p>
      )}

      {recipe && (
        <section id="analysis-review" className="mt-12 scroll-mt-28">
          <div className="mm-rule mb-8" />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="mm-label">Analysis complete</p>
              <h2 className="mm-display mt-2 text-3xl leading-tight text-[var(--ivory)]">
                {recipe.title}
              </h2>
            </div>
            {(() => {
              const quality = qualityStyle(recipe.analysisConfidence);
              return (
                <div className={`shrink-0 border px-3 py-2 text-center ${quality.color}`}>
                  <div className="text-xl font-bold">
                    {recipe.analysisConfidence > 0 ? recipe.analysisConfidence + "%" : "--"}
                  </div>
                  <div className="text-[9px] font-bold uppercase tracking-[0.12em]">confidence</div>
                </div>
              );
            })()}
          </div>

          {recipe.description && (
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{recipe.description}</p>
          )}

          <a
            href={recipe.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex text-sm font-semibold text-[var(--gold-light)]"
          >
            View source
          </a>

          {recipe.image && (
            <div className="mt-6 overflow-hidden border border-[var(--border)]">
              <img src={recipe.image} alt={recipe.title} className="max-h-[420px] w-full object-cover" />
            </div>
          )}

          <section className="mt-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="mm-label">Cooking intelligence</p>
                <h3 className="mm-display mt-2 text-2xl text-[var(--ivory)]">Chef Notes</h3>
              </div>
              <span className="text-xs text-[var(--subtle)]">{recipe.chefNotes.length} notes</span>
            </div>

            {visibleNotes.length > 0 ? (
              <div className="mt-4">
                {visibleNotes.map((note, index) => (
                  <div key={`${note}-${index}`} className="flex gap-3 border-b border-[var(--border)] py-4 first:border-t">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--border-strong)] text-xs font-bold text-[var(--gold)]">
                      {index + 1}
                    </span>
                    <p className="pt-0.5 text-sm leading-6 text-[var(--ivory)]">{note}</p>
                  </div>
                ))}
                {recipe.chefNotes.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllNotes((current) => !current)}
                    className="mt-3 min-h-11 text-sm font-bold text-[var(--gold-light)]"
                  >
                    {showAllNotes ? "Show fewer" : `Show all ${recipe.chefNotes.length} notes`}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
                No reliable Chef Notes were found in the source article.
              </p>
            )}
          </section>

          {groceryIngredients.length > 0 && (
            <section className="mm-surface mt-9 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="mm-label">Before you save</p>
                  <h3 className="mm-display mt-2 text-2xl text-[var(--ivory)]">Import to Grocery List?</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                    Keep the ingredients you need and uncheck anything already in the kitchen.
                  </p>
                </div>
                <div className="shrink-0 border border-[var(--border-strong)] px-3 py-2 text-center">
                  <p className="text-xl font-bold text-[var(--gold)]">{selectedGroceryCount}</p>
                  <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Selected</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={selectAllGroceryIngredients}
                    disabled={allGrocerySelected}
                    className="mm-button-secondary min-h-9 px-3 text-[10px] font-bold uppercase tracking-[0.12em] disabled:opacity-40"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={selectNoGroceryIngredients}
                    disabled={selectedGroceryCount === 0}
                    className="mm-button-secondary min-h-9 px-3 text-[10px] font-bold uppercase tracking-[0.12em] disabled:opacity-40"
                  >
                    Select none
                  </button>
                </div>
                <p className="text-xs text-[var(--subtle)]">{groceryIngredients.length} ingredients</p>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {visibleGroceryIngredients.map((item) => (
                  <article key={item.id} className={`py-4 transition ${item.selected ? "" : "opacity-45"}`}>
                    <div className="flex items-start gap-3">
                      <label className="mt-6 flex shrink-0">
                        <span className="sr-only">Include {item.ingredient}</span>
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleGroceryIngredient(item.id)}
                          className="h-6 w-6 accent-[#c7a458]"
                        />
                      </label>
                      <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-[0.6fr_1fr_2fr_1.4fr]">
                        <label>
                          <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.11em] text-[var(--subtle)]">Qty.</span>
                          <input
                            value={item.quantity}
                            onChange={(event) => updateGroceryIngredient(item.id, "quantity", event.target.value)}
                            disabled={!item.selected}
                            placeholder="1"
                            className={inputClass}
                          />
                        </label>
                        <label>
                          <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.11em] text-[var(--subtle)]">Measurement</span>
                          <input
                            value={item.measurement}
                            onChange={(event) => updateGroceryIngredient(item.id, "measurement", event.target.value)}
                            disabled={!item.selected}
                            placeholder="each"
                            className={inputClass}
                          />
                        </label>
                        <label className="col-span-2 sm:col-span-1">
                          <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.11em] text-[var(--subtle)]">Ingredient</span>
                          <input
                            value={item.ingredient}
                            onChange={(event) => updateGroceryIngredient(item.id, "ingredient", event.target.value)}
                            disabled={!item.selected}
                            className={inputClass}
                          />
                        </label>
                        <label className="col-span-2 sm:col-span-1">
                          <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.11em] text-[var(--subtle)]">Grocery section</span>
                          <select
                            value={item.category}
                            onChange={(event) => updateGroceryIngredient(item.id, "category", event.target.value)}
                            disabled={!item.selected}
                            className={inputClass}
                          >
                            {groceryCategories.map((category) => (
                              <option key={category} value={category}>{category}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {groceryIngredients.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllGroceryIngredients((current) => !current)}
                  className="mt-3 min-h-11 text-sm font-bold text-[var(--gold-light)]"
                >
                  {showAllGroceryIngredients ? "Show fewer" : `Show all ${groceryIngredients.length} ingredients`}
                </button>
              )}

              <p className="mt-3 text-xs text-[var(--muted)]">
                Selected items join the Grocery List when this recipe is saved to the Recipe Lab.
              </p>
            </section>
          )}

          <section className="mt-8 border-y border-[var(--border)] py-5">
            <button
              type="button"
              onClick={() => setShowEditor((current) => !current)}
              className="flex w-full items-center justify-between gap-4 text-left"
            >
              <div>
                <p className="font-bold text-[var(--ivory)]">Review recipe details</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {recipe.ingredients.length} ingredients {"\u00B7"} {recipe.steps.length} steps
                </p>
              </div>
              <span className="text-sm font-bold text-[var(--gold-light)]">{showEditor ? "Close" : "Edit"}</span>
            </button>

            {showEditor && (
              <div className="mt-6 space-y-7">
                <div>
                  <label htmlFor="recipe-title" className="mm-label block">Title</label>
                  <input
                    id="recipe-title"
                    value={recipe.title}
                    onChange={(event) => updateRecipeField("title", event.target.value)}
                    className={inputClass + " mt-2 min-h-12 font-semibold"}
                  />
                </div>

                <div>
                  <label htmlFor="recipe-description" className="mm-label block">Description</label>
                  <textarea
                    id="recipe-description"
                    value={recipe.description}
                    onChange={(event) => updateRecipeField("description", event.target.value)}
                    className={inputClass + " mt-2 min-h-28 p-3 leading-6"}
                  />
                </div>

                <div>
                  <p className="mm-label">Chef Notes</p>
                  <textarea
                    value={chefNotes}
                    onChange={(event) => setChefNotes(event.target.value)}
                    className={inputClass + " mt-2 min-h-40 p-3 leading-6"}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <p className="mm-label">Ingredients</p>
                    <button type="button" onClick={addIngredient} className="text-sm font-semibold text-[var(--gold-light)]">
                      Add
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    {recipe.ingredients.map((ingredient, index) => (
                      <div key={`ingredient-${index}`} className="flex gap-2">
                        <input
                          value={ingredient}
                          onChange={(event) => updateIngredient(index, event.target.value)}
                          className={inputClass + " min-w-0 flex-1"}
                        />
                        <button
                          type="button"
                          onClick={() => removeIngredient(index)}
                          className="px-2 text-xs font-semibold text-[var(--quality-low)]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <p className="mm-label">Instructions</p>
                    <button type="button" onClick={addStep} className="text-sm font-semibold text-[var(--gold-light)]">
                      Add
                    </button>
                  </div>
                  <div className="mt-3 space-y-4">
                    {recipe.steps.map((step, index) => (
                      <div key={`step-${index}`}>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-bold text-[var(--gold)]">Step {index + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeStep(index)}
                            className="text-xs font-semibold text-[var(--quality-low)]"
                          >
                            Remove
                          </button>
                        </div>
                        <textarea
                          value={step}
                          onChange={(event) => updateStep(index, event.target.value)}
                          className={inputClass + " min-h-28 p-3 leading-6"}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--background-deep)]/95 p-3 backdrop-blur">
            <div className="mx-auto grid max-w-3xl grid-cols-2 gap-2">
              <button
                type="button"
                onClick={saveRecipe}
                disabled={saving}
                className="mm-button-secondary min-h-12 px-3 text-sm font-bold disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save to Recipe Lab"}
              </button>
              <button
                type="button"
                onClick={addToMeal}
                className="mm-button-primary min-h-12 px-3 text-sm"
              >
                {mealButtonLabel}
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
