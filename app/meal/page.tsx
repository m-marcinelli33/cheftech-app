"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  MEAL_TARGET_MAIN,
  clearMealWorkspace,
  createEmptyWorkspace,
  createSide,
  loadMealWorkspace,
  saveMealWorkspace,
  sideCategories,
  type MealRecipe,
  type MealWorkspace,
  type SideCategory,
} from "../../lib/meal-workspace";

function searchHref(target: string) {
  return "/search?mealTarget=" + encodeURIComponent(target);
}

function RecipeSummary({ recipe }: { recipe: MealRecipe }) {
  return (
    <div>
      <p className="text-lg font-bold leading-snug text-[var(--ivory)]">{recipe.title}</p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--gold)]">
        {recipe.source || "Recipe"}
      </p>
      <p className="mt-2 text-sm text-[var(--muted)]">
        {recipe.ingredients.length} ingredients {"\u00b7"} {recipe.steps.length} steps
      </p>
    </div>
  );
}

export default function MealPage() {
  const [workspace, setWorkspace] = useState<MealWorkspace | null>(null);

  useEffect(() => {
    setWorkspace(loadMealWorkspace());
  }, []);

  function update(change: (current: MealWorkspace) => MealWorkspace) {
    setWorkspace((current) => (current ? saveMealWorkspace(change(current)) : current));
  }

  function addSide() {
    update((w) => ({ ...w, sides: [...w.sides, createSide()] }));
  }

  function removeLastSide() {
    update((w) => ({ ...w, sides: w.sides.slice(0, -1) }));
  }

  function removeSide(id: string) {
    update((w) => ({ ...w, sides: w.sides.filter((s) => s.id !== id) }));
  }

  function setCategory(id: string, category: SideCategory) {
    update((w) => ({
      ...w,
      sides: w.sides.map((s) => (s.id === id ? { ...s, category } : s)),
    }));
  }

  function clearSideRecipe(id: string) {
    update((w) => ({
      ...w,
      sides: w.sides.map((s) => (s.id === id ? { ...s, recipe: null } : s)),
    }));
  }

  function removeMain() {
    update((w) => ({ ...w, main: null }));
  }

  function startOver() {
    if (!window.confirm("Clear this meal and start over?")) return;
    clearMealWorkspace();
    setWorkspace(saveMealWorkspace(createEmptyWorkspace()));
  }

  if (!workspace) {
    return (
      <main className="min-h-screen px-5 py-10">
        <p className="text-sm text-[var(--muted)]">Loading your meal...</p>
      </main>
    );
  }

  const chosenSides = workspace.sides.filter((s) => s.recipe).length;
  const ready = !!workspace.main && workspace.sides.every((s) => s.recipe);

  return (
    <main className="min-h-[calc(100vh-92px)] px-5 pb-40 pt-8 sm:px-6 md:pt-12">
      <div className="mx-auto max-w-3xl">
        <header className="text-center">
        <p className="mm-label">
          Discover New Dish
        </p>
        <h1 className="mm-display mt-3 text-4xl leading-[1.05] text-[var(--ivory)] sm:text-5xl">
          Build Your Meal
        </h1>
        <div className="mx-auto my-5 flex max-w-xs items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--gold-dark)]" />
          <span className="text-sm text-[var(--gold)]">{"\u25C6"}</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--gold-dark)]" />
        </div>
        <p className="mx-auto max-w-xl text-sm leading-6 text-[var(--muted)]">
          Choose a main recipe, add sides, then turn it all into one grocery list and one cooking plan.
        </p>
        </header>

        <section className="mt-6 mm-surface-raised p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="mm-display text-xl">Main Dish</h2>
            {workspace.mainComponent && (
              <span className="border border-[var(--gold)] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--gold)]">
                {workspace.mainComponent}
              </span>
            )}
          </div>
          <div className="mt-3">
            {workspace.main ? (
              <>
                <RecipeSummary recipe={workspace.main} />
                <div className="mt-4 flex gap-2">
                  <Link
                    href={searchHref(MEAL_TARGET_MAIN)}
                    className="min-h-10 border border-[var(--border-strong)] px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]"
                  >
                    Replace
                  </Link>
                  <button
                    type="button"
                    onClick={removeMain}
                    className="min-h-10 border border-[var(--border-strong)] px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]"
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <Link
                href={searchHref(MEAL_TARGET_MAIN)}
                className="flex min-h-12 w-full items-center justify-center mm-button-primary px-4 text-sm"
              >
                Choose a main recipe
              </Link>
            )}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mm-display text-2xl">Would you like to add side dishes?</h2>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={removeLastSide}
              disabled={workspace.sides.length === 0}
              aria-label="Remove a side"
              className="h-11 w-11 border border-[var(--border-strong)] text-xl font-bold disabled:opacity-30"
            >
              -
            </button>
            <p className="min-w-24 text-center text-sm font-bold">
              {workspace.sides.length} {workspace.sides.length === 1 ? "side" : "sides"}
            </p>
            <button
              type="button"
              onClick={addSide}
              aria-label="Add a side"
              className="h-11 w-11 border border-[var(--border-strong)] text-xl font-bold"
            >
              +
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {workspace.sides.map((side, index) => (
              <div key={side.id} className="mm-surface p-4">
                <div className="flex items-center justify-between">
                  <h3 className="mm-display text-lg">Side {index + 1}</h3>
                  <button
                    type="button"
                    onClick={() => removeSide(side.id)}
                    className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--subtle)]"
                  >
                    Remove
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {sideCategories.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setCategory(side.id, c.value)}
                      className={
                        "min-h-9 border px-3 text-[10px] font-bold uppercase tracking-[0.12em] " +
                        (side.category === c.value
                          ? "border-[var(--gold)] bg-[var(--gold)] text-[var(--ink)]"
                          : "border-[var(--border-strong)] text-[var(--muted)]")
                      }
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="mt-4">
                  {side.recipe ? (
                    <>
                      <RecipeSummary recipe={side.recipe} />
                      <div className="mt-3 flex gap-2">
                        <Link
                          href={searchHref(side.id)}
                          className="min-h-10 border border-[var(--border-strong)] px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]"
                        >
                          Replace
                        </Link>
                        <button
                          type="button"
                          onClick={() => clearSideRecipe(side.id)}
                          className="min-h-10 border border-[var(--border-strong)] px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]"
                        >
                          Clear
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Link
                        href={searchHref(side.id)}
                        className="flex min-h-11 items-center justify-center border border-[var(--border-strong)] px-3 text-sm font-bold"
                      >
                        Find a recipe
                      </Link>
                      <button
                        type="button"
                        disabled
                        className="min-h-11 border-2 border-dashed border-[var(--gold)] px-3 text-sm font-bold text-[var(--gold)] opacity-60"
                      >
                        Suggest a Pairing (soon)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={startOver}
          className="mt-8 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--subtle)] underline"
        >
          Start over
        </button>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--background-deep)]/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <p className="mb-2 text-center text-xs font-semibold text-[var(--muted)]">
            {workspace.main ? "Main chosen" : "No main yet"} {"\u00b7"} {chosenSides} of {workspace.sides.length} sides chosen
          </p>
          <button
            type="button"
            disabled
            className="min-h-12 w-full mm-button-primary px-4 text-sm opacity-50"
          >
            {ready ? "Grocery List (next step)" : "Choose all recipes to continue"}
          </button>
        </div>
      </div>
    </main>
  );
}