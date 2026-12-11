"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type GroceryItem = {
  id: string;
  user_id: string;
  recipe_id: string | null;
  ingredient: string;
  quantity: string;
  unit: string;
  category: string;
  checked: boolean;
  source_recipe_title: string | null;
  position: number;
  created_at: string;
  updated_at: string;
};

const categories = [
  "Produce",
  "Bakery",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Pantry",
  "Frozen",
  "Beverages",
  "Household",
  "Other",
];

const unitsByCategory: Record<string, string[]> = {
  Produce: [
    "each",
    "bunch",
    "head",
    "bag",
    "package",
    "oz",
    "lb",
    "g",
    "kg",
  ],
  Bakery: [
    "each",
    "loaf",
    "package",
    "dozen",
    "oz",
    "lb",
  ],
  "Meat & Seafood": [
    "each",
    "package",
    "oz",
    "lb",
    "g",
    "kg",
  ],
  "Dairy & Eggs": [
    "each",
    "dozen",
    "package",
    "oz",
    "lb",
    "cup",
    "pint",
    "quart",
    "gallon",
    "ml",
    "L",
  ],
  Pantry: [
    "each",
    "can",
    "jar",
    "box",
    "bag",
    "package",
    "tsp",
    "tbsp",
    "cup",
    "oz",
    "lb",
    "g",
    "kg",
    "ml",
    "L",
  ],
  Frozen: [
    "each",
    "box",
    "bag",
    "package",
    "oz",
    "lb",
  ],
  Beverages: [
    "each",
    "bottle",
    "can",
    "pack",
    "cup",
    "pint",
    "quart",
    "gallon",
    "fl oz",
    "ml",
    "L",
  ],
  Household: [
    "each",
    "box",
    "bag",
    "bottle",
    "pack",
    "roll",
  ],
  Other: [
    "each",
    "package",
    "box",
    "bag",
    "bottle",
    "can",
    "jar",
    "tsp",
    "tbsp",
    "cup",
    "fl oz",
    "oz",
    "lb",
    "g",
    "kg",
    "ml",
    "L",
  ],
};

const quantities = Array.from(
  { length: 20 },
  (_, index) => String(index + 1)
);

function categoryNumber(category: string) {
  const index = categories.indexOf(category);
  return index >= 0 ? index : categories.length;
}

function itemAmount(item: GroceryItem) {
  return [item.quantity, item.unit]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

export default function GroceryPage() {
  const router = useRouter();

  const [items, setItems] = useState<GroceryItem[]>([]);
  const [ingredient, setIngredient] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("Other");

  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [busyItemId, setBusyItemId] = useState("");
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error: itemError } = await supabase
        .from("grocery_items")
        .select(
          "id, user_id, recipe_id, ingredient, quantity, unit, category, checked, source_recipe_title, position, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("checked", {
          ascending: true,
        })
        .order("position", {
          ascending: true,
        })
        .order("created_at", {
          ascending: true,
        });

      if (itemError) {
        throw itemError;
      }

      setItems((data as GroceryItem[] | null) ?? []);
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load your grocery list."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  function decreaseQuantity() {
    setQuantity((current) =>
      String(
        Math.max(
          1,
          Number.parseInt(current || "1", 10) - 1
        )
      )
    );
  }

  function increaseQuantity() {
    setQuantity((current) =>
      String(
        Math.min(
          20,
          Number.parseInt(current || "1", 10) + 1
        )
      )
    );
  }

  function changeCategory(nextCategory: string) {
    setCategory(nextCategory);

    const nextUnits =
      unitsByCategory[nextCategory] ??
      unitsByCategory.Other;

    if (
      unit &&
      !nextUnits.includes(unit)
    ) {
      setUnit("");
    }
  }

  async function addItem(event: FormEvent) {
    event.preventDefault();

    const cleanIngredient = ingredient.trim();

    if (!cleanIngredient || adding) {
      if (!cleanIngredient) {
        setError("Enter an ingredient or grocery item.");
      }

      return;
    }

    setAdding(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        router.replace("/login");
        return;
      }

      const nextPosition =
        items.length > 0
          ? Math.max(...items.map((item) => item.position)) + 1
          : 0;

      const { data, error: insertError } = await supabase
        .from("grocery_items")
        .insert({
          user_id: user.id,
          recipe_id: null,
          ingredient: cleanIngredient,
          quantity: quantity.trim(),
          unit: unit.trim(),
          category,
          checked: false,
          source_recipe_title: null,
          position: nextPosition,
        })
        .select(
          "id, user_id, recipe_id, ingredient, quantity, unit, category, checked, source_recipe_title, position, created_at, updated_at"
        )
        .single();

      if (insertError) {
        throw insertError;
      }

      setItems((current) => [
        ...current,
        data as GroceryItem,
      ]);

      setIngredient("");
      setQuantity("1");
      setUnit("");

      window.setTimeout(() => {
        document
          .getElementById("grocery-item")
          ?.focus();
      }, 0);
    } catch (addError: unknown) {
      setError(
        addError instanceof Error
          ? addError.message
          : "Unable to add that item."
      );
    } finally {
      setAdding(false);
    }
  }

  async function toggleItem(item: GroceryItem) {
    if (busyItemId) {
      return;
    }

    const nextChecked = !item.checked;

    setBusyItemId(item.id);
    setError("");

    setItems((current) =>
      current.map((currentItem) =>
        currentItem.id === item.id
          ? {
              ...currentItem,
              checked: nextChecked,
            }
          : currentItem
      )
    );

    const { error: updateError } = await supabase
      .from("grocery_items")
      .update({
        checked: nextChecked,
      })
      .eq("id", item.id)
      .eq("user_id", item.user_id);

    if (updateError) {
      setItems((current) =>
        current.map((currentItem) =>
          currentItem.id === item.id
            ? {
                ...currentItem,
                checked: item.checked,
              }
            : currentItem
        )
      );

      setError(updateError.message);
    }

    setBusyItemId("");
  }

  async function deleteItem(item: GroceryItem) {
    if (busyItemId) {
      return;
    }

    setBusyItemId(item.id);
    setError("");

    const { error: deleteError } = await supabase
      .from("grocery_items")
      .delete()
      .eq("id", item.id)
      .eq("user_id", item.user_id);

    if (deleteError) {
      setError(deleteError.message);
      setBusyItemId("");
      return;
    }

    setItems((current) =>
      current.filter(
        (currentItem) => currentItem.id !== item.id
      )
    );

    setBusyItemId("");
  }

  async function clearCompleted() {
    const checkedItems = items.filter((item) => item.checked);

    if (checkedItems.length === 0 || clearing) {
      return;
    }

    setClearing(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        router.replace("/login");
        return;
      }

      const { error: deleteError } = await supabase
        .from("grocery_items")
        .delete()
        .eq("user_id", user.id)
        .eq("checked", true);

      if (deleteError) {
        throw deleteError;
      }

      setItems((current) =>
        current.filter((item) => !item.checked)
      );
    } catch (clearError: unknown) {
      setError(
        clearError instanceof Error
          ? clearError.message
          : "Unable to clear completed items."
      );
    } finally {
      setClearing(false);
    }
  }

  const activeItems = useMemo(
    () =>
      items
        .filter((item) => !item.checked)
        .sort((a, b) => {
          const categoryDifference =
            categoryNumber(a.category) -
            categoryNumber(b.category);

          if (categoryDifference !== 0) {
            return categoryDifference;
          }

          if (a.position !== b.position) {
            return a.position - b.position;
          }

          return a.ingredient.localeCompare(b.ingredient);
        }),
    [items]
  );

  const completedItems = useMemo(
    () =>
      items
        .filter((item) => item.checked)
        .sort((a, b) =>
          a.ingredient.localeCompare(b.ingredient)
        ),
    [items]
  );

  const groupedItems = useMemo(() => {
    return categories
      .map((section) => ({
        category: section,
        items: activeItems.filter(
          (item) => item.category === section
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeItems]);

  return (
    <main className="min-h-[calc(100vh-88px)] bg-[#eee5d3] text-[#142234] md:min-h-[calc(100vh-104px)]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.3]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(20,34,52,0.10) 0.7px, transparent 0.7px)",
          backgroundSize: "5px 5px",
        }}
      />

      <div className="relative mx-auto w-full max-w-3xl px-5 pb-24 pt-7 sm:px-8 sm:pt-10">
        <header className="border-b-2 border-[#142234] pb-5">
          <div className="flex items-start justify-between gap-5">
            <div>
              <p
                className="-rotate-2 text-[1.15rem] leading-none text-[#9b7b3f]"
                style={{
                  fontFamily: '"Caveat", cursive',
                }}
              >
                Plan it.
                <br />
                Pick it up.
                <br />
                Cross it off.
              </p>

              <h1
                className="mt-4 text-[3.4rem] leading-[0.82] tracking-[-0.04em] sm:text-6xl"
                style={{
                  fontFamily:
                    '"DM Serif Display", Georgia, serif',
                }}
              >
                Grocery
                <br />
                list.
              </h1>
            </div>

            <div className="shrink-0 rotate-2 border-2 border-[#142234] bg-[#f4eedf] px-3 py-3 text-center shadow-[3px_4px_0_rgba(20,34,52,0.14)]">
              <p className="text-3xl font-black text-[#9b7b3f]">
                {activeItems.length}
              </p>

              <p className="mt-1 text-[9px] font-black uppercase tracking-[0.16em] text-[#142234]">
                To pick up
              </p>
            </div>
          </div>
        </header>

        <section className="mt-6">
          <form
            onSubmit={addItem}
            className="border-2 border-[#142234] bg-[#f4eedf] p-3 shadow-[5px_6px_0_rgba(20,34,52,0.12)]"
          >
            <label
              htmlFor="grocery-item"
              className="text-[10px] font-black uppercase tracking-[0.18em] text-[#9b7b3f]"
            >
              Add to the list
            </label>

            <div className="mt-2 flex gap-2">
              <input
                id="grocery-item"
                value={ingredient}
                onChange={(event) =>
                  setIngredient(event.target.value)
                }
                placeholder="Milk, basil, paper towels..."
                autoComplete="off"
                disabled={adding}
                className="min-h-12 min-w-0 flex-1 border-b-2 border-[#7e827b] bg-transparent px-1 text-base font-semibold text-[#142234] outline-none placeholder:font-normal placeholder:text-[#81877f]"
              />

              <button
                type="submit"
                disabled={adding}
                className="min-h-12 shrink-0 bg-[#9b7b3f] px-5 text-xs font-black uppercase tracking-[0.14em] text-white hover:bg-[#755b2d] disabled:opacity-50"
              >
                {adding ? "Adding" : "Add"}
              </button>
            </div>

            <div className="mt-4 grid gap-4">
              <div>
                <span className="text-[9px] font-black uppercase tracking-[0.16em] text-[#747a74]">
                  Quantity
                </span>

                <div className="mt-1 flex h-11 w-full border border-[#aaa18e] bg-[#fbf7ee]">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={adding || quantity === "1"}
                    aria-label="Decrease quantity"
                    className="flex w-12 shrink-0 items-center justify-center border-r border-[#b9af9c] text-xl font-bold text-[#9b7b3f] disabled:text-[#c9c0ae]"
                  >
                    −
                  </button>

                  <label className="min-w-0 flex-1">
                    <span className="sr-only">
                      Quantity
                    </span>

                    <select
                      value={quantity}
                      onChange={(event) =>
                        setQuantity(event.target.value)
                      }
                      disabled={adding}
                      className="h-full w-full appearance-none bg-transparent px-3 text-center text-base font-black text-[#142234] outline-none"
                    >
                      {quantities.map((value) => (
                        <option
                          key={value}
                          value={value}
                        >
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={adding || quantity === "20"}
                    aria-label="Increase quantity"
                    className="flex w-12 shrink-0 items-center justify-center border-l border-[#b9af9c] text-xl font-bold text-[#9b7b3f] disabled:text-[#c9c0ae]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="text-[9px] font-black uppercase tracking-[0.16em] text-[#747a74]">
                    Store section
                  </span>

                  <select
                    value={category}
                    onChange={(event) =>
                      changeCategory(event.target.value)
                    }
                    disabled={adding}
                    className="mt-1 min-h-11 w-full border border-[#aaa18e] bg-[#fbf7ee] px-3 text-sm font-semibold text-[#142234] outline-none"
                  >
                    {categories.map((section) => (
                      <option
                        key={section}
                        value={section}
                      >
                        {section}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="text-[9px] font-black uppercase tracking-[0.16em] text-[#747a74]">
                    Unit
                  </span>

                  <select
                    value={unit}
                    onChange={(event) =>
                      setUnit(event.target.value)
                    }
                    disabled={adding}
                    className="mt-1 min-h-11 w-full border border-[#aaa18e] bg-[#fbf7ee] px-3 text-sm font-semibold text-[#142234] outline-none"
                  >
                    <option value="">
                      No unit
                    </option>

                    {(unitsByCategory[category] ??
                      unitsByCategory.Other
                    ).map((unitOption) => (
                      <option
                        key={unitOption}
                        value={unitOption}
                      >
                        {unitOption}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-4 border-l-4 border-[#a54545] bg-[#f5dfda] px-4 py-3 text-sm font-semibold text-[#913f3f]"
            >
              {error}
            </p>
          )}
        </section>

        {loading ? (
          <section className="py-16 text-center">
            <p
              className="text-2xl text-[#9b7b3f]"
              style={{
                fontFamily: '"Caveat", cursive',
              }}
            >
              Checking the list...
            </p>
          </section>
        ) : activeItems.length === 0 ? (
          <section className="py-14 text-center">
            <div className="mx-auto max-w-sm">
              <p
                className="text-4xl leading-[0.9] text-[#142234]"
                style={{
                  fontFamily: '"Caveat", cursive',
                }}
              >
                Nothing to pick up.
              </p>

              <span className="mx-auto mt-2 block h-[3px] w-40 -rotate-2 bg-[#9b7b3f]" />

              <p className="mt-5 text-sm leading-6 text-[#66717a]">
                Add something manually now. Recipe ingredients
                will join the list in the next step.
              </p>
            </div>
          </section>
        ) : (
          <section className="mt-8 space-y-8">
            {groupedItems.map((group) => (
              <section key={group.category}>
                <div className="flex items-end gap-3">
                  <h2
                    className="text-[1.8rem] leading-none text-[#142234]"
                    style={{
                      fontFamily: '"Caveat", cursive',
                    }}
                  >
                    {group.category}
                  </h2>

                  <span className="mb-1 h-px flex-1 bg-[#aaa18e]" />

                  <span className="mb-0.5 text-[10px] font-black uppercase tracking-[0.15em] text-[#747a74]">
                    {group.items.length}
                  </span>
                </div>

                <div className="mt-2 border-y-2 border-[#142234] bg-[#f4eedf]/75">
                  {group.items.map((item) => {
                    const amount = itemAmount(item);
                    const busy = busyItemId === item.id;

                    return (
                      <article
                        key={item.id}
                        className="flex min-h-[4.25rem] items-center gap-3 border-b border-[#c9c0ae] px-2 last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => toggleItem(item)}
                          disabled={Boolean(busyItemId)}
                          aria-label={`Mark ${item.ingredient} complete`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#26384a] bg-[#fbf7ee] text-[#9b7b3f] disabled:opacity-50"
                        >
                          {busy ? "·" : ""}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleItem(item)}
                          disabled={Boolean(busyItemId)}
                          className="min-w-0 flex-1 py-3 text-left disabled:opacity-50"
                        >
                          <div className="flex items-baseline gap-2">
                            <span className="text-[1.02rem] font-bold text-[#142234]">
                              {item.ingredient}
                            </span>

                            {amount && (
                              <span className="text-sm font-semibold text-[#9b7b3f]">
                                {amount}
                              </span>
                            )}
                          </div>

                          {item.source_recipe_title && (
                            <p
                              className="mt-1 text-sm leading-none text-[#66717a]"
                              style={{
                                fontFamily:
                                  '"Caveat", cursive',
                              }}
                            >
                              From {item.source_recipe_title}
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteItem(item)}
                          disabled={Boolean(busyItemId)}
                          aria-label={`Delete ${item.ingredient}`}
                          className="shrink-0 px-2 py-3 text-xl leading-none text-[#81877f] hover:text-[#913f3f] disabled:opacity-50"
                        >
                          ×
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </section>
        )}

        {completedItems.length > 0 && (
          <section className="mt-10 border-t-2 border-[#142234] pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  className="text-[1.8rem] leading-none text-[#66717a]"
                  style={{
                    fontFamily: '"Caveat", cursive',
                  }}
                >
                  In the cart
                </h2>

                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7e827b]">
                  {completedItems.length} checked off
                </p>
              </div>

              <button
                type="button"
                onClick={clearCompleted}
                disabled={clearing}
                className="min-h-10 border border-[#747a74] px-3 text-[10px] font-black uppercase tracking-[0.12em] text-[#536273] hover:bg-[#ded4c1] disabled:opacity-50"
              >
                {clearing ? "Clearing" : "Clear"}
              </button>
            </div>

            <div className="mt-3 divide-y divide-[#c9c0ae] border-y border-[#aaa18e]">
              {completedItems.map((item) => {
                const amount = itemAmount(item);

                return (
                  <article
                    key={item.id}
                    className="flex min-h-[3.6rem] items-center gap-3 px-2 opacity-60"
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(item)}
                      disabled={Boolean(busyItemId)}
                      aria-label={`Restore ${item.ingredient}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#9b7b3f] bg-[#9b7b3f] text-sm font-black text-white disabled:opacity-50"
                    >
                      ✓
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleItem(item)}
                      disabled={Boolean(busyItemId)}
                      className="min-w-0 flex-1 py-3 text-left disabled:opacity-50"
                    >
                      <span className="font-semibold text-[#536273] line-through decoration-2">
                        {item.ingredient}
                      </span>

                      {amount && (
                        <span className="ml-2 text-sm text-[#747a74] line-through">
                          {amount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteItem(item)}
                      disabled={Boolean(busyItemId)}
                      aria-label={`Delete ${item.ingredient}`}
                      className="shrink-0 px-2 py-3 text-xl leading-none text-[#747a74] hover:text-[#913f3f] disabled:opacity-50"
                    >
                      ×
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <footer className="mt-12 flex items-center justify-between border-t border-[#aaa18e] pt-4">
          <p
            className="text-lg text-[#66717a]"
            style={{
              fontFamily: '"Caveat", cursive',
            }}
          >
            Cook. Taste. Adjust. Repeat.
          </p>

          <p className="text-[9px] font-black uppercase tracking-[0.16em] text-[#9b7b3f]">
            1.0 Beta
          </p>
        </footer>
      </div>
    </main>
  );
}


