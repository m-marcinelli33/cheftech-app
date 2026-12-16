"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import MealProgress from "../../components/MealProgress";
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
import { suggestSides } from "../../lib/pairing";

function searchHref(target: string, dish?: string) {
  return "/search?mealTarget=" + encodeURIComponent(target) + (dish ? "&dish=" + encodeURIComponent(dish) : "");
}

function siteLabel(source: string) {
  const host = source.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  return host || "Recipe";
}

function MenuLine({ label, recipe, empty }: { label: string; recipe: MealRecipe | null; empty: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dotted border-[var(--border-strong)] py-3 last:border-b-0">
      <span className="text-sm text-[var(--gold)]">{label}</span>
      <span className={"mm-display text-right text-lg leading-snug " + (recipe ? "text-[var(--ivory)]" : "text-[var(--subtle)]")}>
        {recipe ? recipe.title : empty}
      </span>
    </div>
  );
}

export default function MealPage() {
  const [workspace, setWorkspace] = useState<MealWorkspace | null>(null);
  const [openPairing, setOpenPairing] = useState<string>("");

  useEffect(() => {
    setWorkspace(loadMealWorkspace());
  }, []);

  function update(change: (current: MealWorkspace) => MealWorkspace) {
    setWorkspace((current) => (current ? saveMealWorkspace(change(current)) : current));
  }

  const addSide = () => update((w) => ({ ...w, sides: [...w.sides, createSide()] }));
  const removeLastSide = () => update((w) => ({ ...w, sides: w.sides.slice(0, -1) }));
  const removeSide = (id: string) => update((w) => ({ ...w, sides: w.sides.filter((s) => s.id !== id) }));
  const setCategory = (id: string, category: SideCategory) =>
    update((w) => ({ ...w, sides: w.sides.map((s) => (s.id === id ? { ...s, category } : s)) }));
  const clearSideRecipe = (id: string) =>
    update((w) => ({ ...w, sides: w.sides.map((s) => (s.id === id ? { ...s, recipe: null } : s)) }));
  const removeMain = () => update((w) => ({ ...w, main: null }));

  function startOver() {
    if (!window.confirm("Clear this meal and start over?")) return;
    clearMealWorkspace();
    setWorkspace(saveMealWorkspace(createEmptyWorkspace()));
  }

  if (!workspace) {
    return (
      <main className="px-5 py-10">
        <p className="text-base text-[var(--muted)]">Setting the table...</p>
      </main>
    );
  }

  const chosenSides = workspace.sides.filter((s) => s.recipe).length;
  const ready = !!workspace.main && workspace.sides.every((s) => s.recipe);

  return (
    <main className="mx-auto min-h-[calc(100vh-92px)] max-w-3xl px-5 pb-44 pt-6 text-base sm:px-6 md:py-10">
      <MealProgress current={workspace.main ? "sides" : "star"} />

      <section className="mm-surface-raised relative px-5 py-6">
        <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-70" />
        <p className="text-center text-[1.35rem] text-[var(--gold)]" style={{ fontFamily: '"Caveat", cursive' }}>
          Tonight&rsquo;s Table
        </p>
        <div className="mx-auto my-3 flex max-w-[10rem] items-center gap-3">
          <span className="h-px flex-1 bg-[var(--gold-dark)]" />
          <span className="text-xs text-[var(--gold)]">{"\u25C6"}</span>
          <span className="h-px flex-1 bg-[var(--gold-dark)]" />
        </div>
        <MenuLine label="The star" recipe={workspace.main} empty="Not chosen yet" />
        {workspace.sides.map((side, index) => (
          <MenuLine key={side.id} label={"Side " + (index + 1)} recipe={side.recipe} empty="Waiting for a pick" />
        ))}
      </section>

      {!workspace.main ? (
        <Link
          href={searchHref(MEAL_TARGET_MAIN)}
          className="mm-button-primary mt-5 flex min-h-14 w-full items-center justify-center px-4 text-lg"
        >
          Choose the star of the meal
        </Link>
      ) : (
        <div className="mt-3 flex flex-wrap gap-x-5 text-sm">
          <Link href={searchHref(MEAL_TARGET_MAIN)} className="flex min-h-11 items-center font-semibold text-[var(--gold-light)]">
            Change the star
          </Link>
          <button type="button" onClick={removeMain} className="min-h-11 font-semibold text-[var(--muted)]">
            Remove it
          </button>
        </div>
      )}

      <section className="mt-9">
        <h1 className="mm-display text-[2rem] leading-tight text-[var(--ivory)]">Would you like side dishes?</h1>
        <p className="mt-1 text-[1.3rem] text-[var(--gold)]" style={{ fontFamily: '"Caveat", cursive' }}>
          Two is a good start. Zero is fine too.
        </p>

        <div className="mt-4 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={removeLastSide}
            disabled={workspace.sides.length === 0}
            aria-label="One fewer side"
            className="mm-button-secondary h-14 w-14 text-2xl font-bold disabled:opacity-30"
          >
            {"\u2212"}
          </button>
          <p className="mm-display min-w-28 text-center text-2xl text-[var(--ivory)]">
            {workspace.sides.length} {workspace.sides.length === 1 ? "side" : "sides"}
          </p>
          <button
            type="button"
            onClick={addSide}
            aria-label="One more side"
            className="mm-button-secondary h-14 w-14 text-2xl font-bold"
          >
            +
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {workspace.sides.map((side, index) => (
            <div key={side.id} className="mm-surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="mm-display text-xl text-[var(--ivory)]">Side {index + 1}</h2>
                <button
                  type="button"
                  onClick={() => removeSide(side.id)}
                  className="min-h-11 px-2 text-sm font-semibold text-[var(--muted)]"
                >
                  Remove
                </button>
              </div>

              {side.recipe ? (
                <>
                  <p className="mt-2 text-sm text-[var(--gold)]">{siteLabel(side.recipe.source)}</p>
                  <p className="mm-display text-xl leading-snug text-[var(--ivory)]">{side.recipe.title}</p>
                  <div className="mt-3 flex gap-5 text-sm">
                    <Link href={searchHref(side.id)} className="flex min-h-11 items-center font-semibold text-[var(--gold-light)]">
                      Change it
                    </Link>
                    <button type="button" onClick={() => clearSideRecipe(side.id)} className="min-h-11 font-semibold text-[var(--muted)]">
                      Clear
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-2 text-base text-[var(--muted)]">What kind of side?</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {sideCategories.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setCategory(side.id, c.value)}
                        className={
                          "flex min-h-12 items-center gap-2 border px-3 text-left text-base font-semibold transition " +
                          (side.category === c.value
                            ? "border-[var(--gold)] bg-[var(--gold)] text-[var(--ink)]"
                            : "border-[var(--border-strong)] text-[var(--ivory)] hover:border-[var(--gold)]")
                        }
                      >
                        <span aria-hidden="true">{c.icon}</span>
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {openPairing === side.id && workspace.main && (
                    <div className="mt-4 space-y-2">
                      {suggestSides({
                        star: workspace.main,
                        component: workspace.mainComponent,
                        category: side.category,
                        takenQueries: [],
                        limit: 3,
                      }).map((s) => (
                        <Link
                          key={s.query + s.name}
                          href={searchHref(side.id, s.query)}
                          className="block border border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 transition hover:border-[var(--gold)]"
                        >
                          <span className="mm-display block text-xl text-[var(--ivory)]">{s.name}</span>
                          <span className="mt-1 block text-base leading-6 text-[var(--muted)]">{s.reason}</span>
                          <span className="mt-2 block text-sm font-semibold text-[var(--gold-light)]">See recipes {"\u2192"}</span>
                        </Link>
                      ))}
                      <p className="text-sm text-[var(--subtle)]">
                        Monsu&rsquo;s first pairing rules {"\u2014"} they&rsquo;ll keep getting smarter.
                      </p>
                    </div>
                  )}
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setOpenPairing((current) => (current === side.id ? "" : side.id))}
                      disabled={!workspace.main}
                      className="mm-button-secondary min-h-13 px-3 text-base font-semibold disabled:opacity-50"
                    >
                      {"\u2728"} {workspace.main ? "Suggest a pairing" : "Choose a star first"}
                    </button>
                    <Link
                      href={searchHref(side.id)}
                      className="mm-button-primary flex min-h-13 items-center justify-center px-3 text-base"
                    >
                      Find my own
                    </Link>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={startOver}
          className="mt-8 min-h-11 text-sm font-semibold text-[var(--muted)] underline underline-offset-4"
        >
          Start over
        </button>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--background-deep)]/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <p className="mb-2 text-center text-sm text-[var(--muted)]">
            {workspace.main ? "Star chosen" : "No star yet"} {"\u00B7"} {chosenSides} of {workspace.sides.length} sides picked
          </p>
          <Link
            href={ready ? "/shop" : "/meal"}
            aria-disabled={!ready}
            className={"mm-button-primary flex min-h-13 w-full items-center justify-center px-4 text-base " + (!ready ? "pointer-events-none opacity-50" : "")}
          >
            {ready ? "Build my grocery list" : "Pick every dish to continue"}
          </Link>
        </div>
      </div>
    </main>
  );
}
