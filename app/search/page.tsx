"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import {
  MEAL_TARGET_MAIN,
  assignRecipeToMeal,
  loadMealWorkspace,
  sideCategories,
} from "../../lib/meal-workspace";
import {
  allDishPaths,
  mainComponentTree,
  resolveComponentPath,
  type ComponentNode,
} from "../../lib/main-components";
import MealProgress from "../../components/MealProgress";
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
    return { label: "\u2713 Ready to cook", color: "text-[var(--quality-high)] border-[var(--quality-high)]" };
  }
  if (score > 0) {
    return { label: "Needs a quick check", color: "text-[var(--quality-medium)] border-[var(--quality-medium)]" };
  }
  return { label: "", color: "text-[var(--subtle)] border-[var(--border-strong)]" };
}

const SITE_NAMES: Record<string, string> = {
  "allrecipes.com": "Allrecipes",
  "seriouseats.com": "Serious Eats",
  "simplyrecipes.com": "Simply Recipes",
  "recipetineats.com": "RecipeTin Eats",
  "bonappetit.com": "Bon App\u00e9tit",
  "foodnetwork.com": "Food Network",
  "food52.com": "Food52",
  "budgetbytes.com": "Budget Bytes",
  "bbcgoodfood.com": "BBC Good Food",
  "epicurious.com": "Epicurious",
};

function siteName(source: string) {
  const host = source.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
  if (SITE_NAMES[host]) return SITE_NAMES[host];
  const base = host.split(".").slice(-2, -1)[0] || host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

const labelClass = "text-sm font-semibold tracking-wide text-[var(--gold)]";

const inputClass =
  "min-h-11 w-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ivory)] outline-none focus:border-[var(--gold)] disabled:opacity-40";

export default function SearchPage() {
  const router = useRouter();

  const [pickerPath, setPickerPath] = useState<string[]>([]);
  const [mainComponent, setMainComponent] = useState("");
  const [componentPathText, setComponentPathText] = useState("");
  const [mealTarget, setMealTarget] = useState("");
  const [mealTargetLabel, setMealTargetLabel] = useState("");
  const [dishNote, setDishNote] = useState("");
  const [surprising, setSurprising] = useState(false);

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
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [blockedHosts, setBlockedHosts] = useState<string[]>([]);
  const [recipe, setRecipe] = useState<AnalyzedRecipe | null>(null);

  const [sourceName, setSourceName] = useState("");
  const [chefNotes, setChefNotes] = useState("");
  const [showAllNotes, setShowAllNotes] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [groceryIngredients, setGroceryIngredients] = useState<GroceryIngredient[]>([]);
  const [showAllGroceryIngredients, setShowAllGroceryIngredients] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = params.get("mealTarget") || "";
    const dish = (params.get("dish") || "").trim();
    if (dish) {
      setQuery(dish.charAt(0).toUpperCase() + dish.slice(1));
      runSearch(dish, "");
    }
    if (!target) return;
    setMealTarget(target);
    if (target === MEAL_TARGET_MAIN) {
      setMealTargetLabel("the main dish");
      return;
    }
    const workspace = loadMealWorkspace();
    const index = workspace.sides.findIndex((s) => s.id === target);
    if (index >= 0) {
      const raw = workspace.sides[index].category;
      const category = sideCategories.find((c) => c.value === raw)?.label ?? "";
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

  function familyOf(nodes: ComponentNode[]) {
    const fam = [...nodes].reverse().find((n) => n.component);
    return fam?.component ?? "";
  }

  function startDishSearch(path: string[]) {
    const nodes = resolveComponentPath(path);
    const leaf = nodes[nodes.length - 1];
    if (!leaf?.query) return;
    const component = familyOf(nodes);
    setPickerPath(path);
    setMainComponent(component);
    setComponentPathText(nodes.map((n) => n.label).join(" / "));
    setDishNote(leaf.note ?? "");
    setQuery(leaf.label);
    runSearch(leaf.query, component);
  }

  function choosePickerNode(node: ComponentNode) {
    const nextPath = [...pickerPath, node.id];
    if (node.children && node.children.length > 0) {
      setPickerPath(nextPath);
      return;
    }
    startDishSearch(nextPath);
  }

  function surpriseMe() {
    const paths = allDishPaths();
    if (paths.length === 0) return;
    setSurprising(true);
    let spins = 0;
    const timer = window.setInterval(() => {
      const pick = paths[Math.floor(Math.random() * paths.length)];
      const nodes = resolveComponentPath(pick);
      setQuery(nodes[nodes.length - 1]?.label ?? "");
      spins += 1;
      if (spins >= 8) {
        window.clearInterval(timer);
        setSurprising(false);
        startDishSearch(pick);
      }
    }, 110);
  }

  function searchWholeFamily() {
    if (!currentNode) return;
    const component = familyOf(pickedNodes);
    setMainComponent(component);
    setComponentPathText(pickedNodes.map((n) => n.label).join(" / "));
    setDishNote("");
    setQuery(currentNode.label);
    runSearch((currentNode.component ?? currentNode.label).toLowerCase(), component);
  }

  function goToPickerLevel(depth: number) {
    setPickerPath((current) => current.slice(0, depth));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setDishNote("");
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
    setCardErrors((current) => {
      const next = { ...current };
      delete next[result.url];
      return next;
    });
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
        const message =
          typeof data.error === "string" && data.error
            ? data.error
            : "This recipe couldn't be opened. Visit the cook's website instead, or pick another recipe.";
        setCardErrors((current) => ({ ...current, [result.url]: message }));
        if (data.blocked === true) {
          const host = hostOf(result.url);
          if (host) setBlockedHosts((current) => (current.includes(host) ? current : [...current, host]));
        }
        return;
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
    ? "Make this the star"
    : "Use for " + mealTargetLabel;

  const atTop = pickedNodes.length === 0;
  const heading = atTop
    ? "What\u2019s the star of tonight\u2019s table?"
    : currentNode && currentNode.children
      ? currentNode.label + ": which one?"
      : currentNode?.label ?? "";

  return (
    <main className="mx-auto min-h-[calc(100vh-92px)] w-full max-w-3xl px-5 pb-40 pt-6 text-base sm:px-6 md:py-10">
      <MealProgress current={recipe || results.length > 0 ? "recipe" : "star"} />

      {mealTarget && (
        <div className="mb-5 flex items-center justify-between gap-3 border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-3">
          <p className="text-base text-[var(--ivory)]">
            Choosing <span className="font-bold text-[var(--gold-light)]">{mealTargetLabel}</span> for your meal
          </p>
          <button
            type="button"
            onClick={() => router.push("/meal")}
            className="min-h-11 shrink-0 px-2 text-sm font-bold text-[var(--gold)]"
          >
            Back to meal
          </button>
        </div>
      )}

      <section>
        <h1 className="mm-display text-[2.1rem] leading-[1.1] text-[var(--ivory)] sm:text-5xl">
          {mealTarget && mealTarget !== MEAL_TARGET_MAIN && atTop ? "What sounds good on the side?" : heading}
        </h1>
        <p className="mt-2 text-[1.35rem] leading-tight text-[var(--gold)]" style={{ fontFamily: '"Caveat", cursive' }}>
          {atTop ? "Pick a favorite or let Monsu surprise you." : "Tap one to keep going."}
        </p>

        {!atTop && (
          <button
            type="button"
            onClick={() => goToPickerLevel(pickedNodes.length - 1)}
            className="mt-4 flex min-h-11 items-center gap-2 text-base font-semibold text-[var(--gold-light)]"
          >
            <span aria-hidden="true">{"\u2190"}</span> Back
          </button>
        )}

        {pickerOptions.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            {pickerOptions.map((node) => {
              const isGroup = !!node.children && node.children.length > 0;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => choosePickerNode(node)}
                  disabled={searching || surprising}
                  className="flex min-h-32 flex-col items-start justify-between border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--gold)] hover:bg-[var(--surface-raised)] active:scale-[0.98] disabled:opacity-50"
                >
                  <span aria-hidden="true" className="text-4xl leading-none">
                    {node.icon ?? "\u{1F37D}\uFE0F"}
                  </span>
                  <span className="mt-3 block text-lg font-bold leading-snug text-[var(--ivory)]">
                    {node.label}
                  </span>
                  {isGroup && (
                    <span className="mt-1 block text-sm leading-snug text-[var(--muted)]">
                      {node.children!.slice(0, 3).map((c) => c.label).join(", ")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {currentNode && currentNode.children && currentNode.component && (
          <button
            type="button"
            onClick={searchWholeFamily}
            disabled={searching}
            className="mm-button-secondary mt-3 min-h-12 w-full px-4 text-base font-bold disabled:opacity-50"
          >
            Show me all {currentNode.label.toLowerCase()} recipes
          </button>
        )}

        {atTop && (
          <button
            type="button"
            onClick={surpriseMe}
            disabled={searching || surprising}
            className="mm-button-secondary mt-4 flex min-h-14 w-full items-center justify-center gap-3 px-4 text-lg font-bold disabled:opacity-60"
          >
            <span aria-hidden="true" className={"text-2xl " + (surprising ? "animate-spin" : "")}>{"\u{1F3B2}"}</span>
            {surprising ? query || "Shuffling..." : "Surprise me"}
          </button>
        )}

        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="recipe-search" className={labelClass + " block"}>
            Or type any dish
          </label>
          <div className="mt-2 flex min-h-14 border border-[var(--border-strong)] bg-[var(--surface)] focus-within:border-[var(--gold)]">
            <input
              id="recipe-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Lasagna"
              disabled={searching}
              autoComplete="off"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent px-4 text-lg text-[var(--ivory)] outline-none placeholder:text-[var(--subtle)] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={searching}
              className="mm-button-primary min-w-28 px-4 text-base disabled:opacity-50"
            >
              {searching ? "Looking..." : "Find it"}
            </button>
          </div>
        </form>

        {searchError && (
          <p role="alert" className="mt-3 text-base font-semibold text-[var(--quality-low)]">
            {searchError}
          </p>
        )}
      </section>

      {searching && (
        <section className="mt-8 flex items-center gap-3 text-base text-[var(--muted)]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--gold)]" />
          Finding recipes...
        </section>
      )}

      {!searching && libraryOnly && results.length === 0 && searchedQuery && (
        <section id="search-results" className="mm-surface mt-10 scroll-mt-28 p-5">
          <h2 className="mm-display text-2xl text-[var(--ivory)]">
            No recipes for {searchedQuery} in your library yet
          </h2>
          <p className="mt-3 text-base leading-7 text-[var(--muted)]">
            Found one you like on another site? Bring it in with its link. It&rsquo;s free and it stays in your library.
          </p>
          <button
            type="button"
            onClick={() => router.push("/import-url")}
            className="mm-button-primary mt-4 min-h-13 w-full px-4 text-base"
          >
            Import a recipe link
          </button>
        </section>
      )}

      {!searching && results.length > 0 && (
        <section id="search-results" className="mt-10 scroll-mt-28">
          <div className="mm-rule mb-6" />
          <h2 className="mm-display text-[1.9rem] leading-tight text-[var(--ivory)]">
            {dishNote ? (
              <>
                <span className="capitalize">{searchedQuery}</span>
                <span className="text-[var(--muted)]"> {"\u2014"} {dishNote.charAt(0).toLowerCase() + dishNote.slice(1)}</span>
              </>
            ) : (
              <span className="capitalize">{searchedQuery}</span>
            )}
          </h2>
          <p className="mt-2 text-base text-[var(--muted)]">
            {results.length} {results.length === 1 ? "recipe" : "recipes"}
            {resultSource === "internal" ? " from your Monsu library" : ""}
          </p>

          {collectionsOnly && (
            <p className="mt-4 border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-3 text-base leading-7 text-[var(--ivory)]">
              These are recipe collections. Open one to find a single recipe, or try a more specific dish.
            </p>
          )}

          <div className="mt-5 space-y-4">
            {results.map((result, index) => {
              const quality = qualityStyle(result.analysisQuality);
              const isAnalyzing = analyzingUrl === result.url;

              return (
                <article key={`${result.url}-${index}`} className="mm-surface p-4">
                  <p className="text-sm font-semibold text-[var(--gold)]">
                    {siteName(result.source || result.url)}
                  </p>
                  <h3 className="mm-display mt-1 text-xl leading-snug text-[var(--ivory)]">
                    {result.title}
                  </h3>
                  {(quality.label || result.ingredientCount > 0) && (
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--muted)]">
                      {quality.label && <span className={"font-semibold " + quality.color.split(" ")[0]}>{quality.label}</span>}
                      {result.ingredientCount > 0 && (
                        <span>{result.ingredientCount} ingredients {"\u00B7"} {result.stepCount} steps</span>
                      )}
                    </p>
                  )}
                  {cardErrors[result.url] && (
                    <p role="alert" className="mt-3 border-l-2 border-[var(--quality-medium)] pl-3 text-base leading-6 text-[var(--ivory)]">
                      {cardErrors[result.url]}
                    </p>
                  )}
                  {(() => {
                    const blocked = blockedHosts.includes(hostOf(result.url));
                    return (
                      <div className={"mt-3 grid gap-2 " + (blocked ? "grid-cols-1" : "grid-cols-[1.4fr_1fr]")}>
                        {!blocked && (
                          <button
                            type="button"
                            onClick={() => executeAnalysis(result)}
                            disabled={analyzingUrl.length > 0}
                            className="mm-button-primary flex min-h-12 items-center justify-center px-3 text-base disabled:opacity-50"
                          >
                            {isAnalyzing ? "Opening..." : "Take a look"}
                          </button>
                        )}
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={(blocked ? "mm-button-primary" : "mm-button-secondary") + " flex min-h-12 items-center justify-center px-3 text-base font-semibold"}
                        >
                          Visit site {"\u2197"}
                        </a>
                      </div>
                    );
                  })()}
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
              <p className={labelClass}>Here&rsquo;s the recipe</p>
              <h2 className="mm-display mt-2 text-3xl leading-tight text-[var(--ivory)]">
                {recipe.title}
              </h2>
            </div>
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
            Visit the cook&rsquo;s website {"\u2197"}
          </a>

          {recipe.image && (
            <div className="mt-6 overflow-hidden border border-[var(--border)]">
              <img src={recipe.image} alt={recipe.title} className="max-h-[420px] w-full object-cover" />
            </div>
          )}

          <section className="mt-8">
            <div className="flex items-end justify-between gap-4">
              <div>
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
                  <p className={labelClass}>Shopping</p>
                  <h3 className="mm-display mt-2 text-2xl text-[var(--ivory)]">Add to your grocery list?</h3>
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
                Checked items go on your grocery list when you save this recipe to your Recipe Lab.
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
                <p className="font-bold text-[var(--ivory)]">Change the recipe</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {recipe.ingredients.length} ingredients {"\u00B7"} {recipe.steps.length} steps
                </p>
              </div>
              <span className="text-sm font-bold text-[var(--gold-light)]">{showEditor ? "Close" : "Edit"}</span>
            </button>

            {showEditor && (
              <div className="mt-6 space-y-7">
                <div>
                  <label htmlFor="recipe-title" className={labelClass + " block"}>Title</label>
                  <input
                    id="recipe-title"
                    value={recipe.title}
                    onChange={(event) => updateRecipeField("title", event.target.value)}
                    className={inputClass + " mt-2 min-h-12 font-semibold"}
                  />
                </div>

                <div>
                  <label htmlFor="recipe-description" className={labelClass + " block"}>Description</label>
                  <textarea
                    id="recipe-description"
                    value={recipe.description}
                    onChange={(event) => updateRecipeField("description", event.target.value)}
                    className={inputClass + " mt-2 min-h-28 p-3 leading-6"}
                  />
                </div>

                <div>
                  <p className={labelClass}>Chef Notes</p>
                  <textarea
                    value={chefNotes}
                    onChange={(event) => setChefNotes(event.target.value)}
                    className={inputClass + " mt-2 min-h-40 p-3 leading-6"}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <p className={labelClass}>Ingredients</p>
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
                    <p className={labelClass}>Instructions</p>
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
