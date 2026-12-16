"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import MealProgress from "../../components/MealProgress";
import { loadMealWorkspace, type MealRecipe } from "../../lib/meal-workspace";
import { parseGroceryIngredient, groceryCategories } from "../../lib/grocery-ingredients";

type Line = { id: string; ingredient: string; quantity: string; unit: string; category: string; original: string; from: string; checked: boolean; };
type Task = { id: string; dish: string; text: string; checked: boolean; };
const key = "modern-monsu:shop-cook:v3";
function numberOf(s: string): number | null {
  const v = s.trim();
  if (!v || /(?:-|\bto\b)/i.test(v)) return null;
  const parts = v.split(/\s+/);
  let total = 0;
  for (const p of parts) {
    if (/^\d+(?:\.\d+)?$/.test(p)) total += Number(p);
    else if (/^\d+\/\d+$/.test(p)) { const [a,b] = p.split("/").map(Number); if (!b) return null; total += a/b; }
    else return null;
  }
  return Number.isFinite(total) ? total : null;
}
function displayNumber(n: number): string { return String(Math.round(n * 1000) / 1000); }
function groceryName(raw: string): string {
  return raw.replace(/\s*\*+$/, "").replace(/\s*\([^)]*\)/g, "").replace(/^(?:uniformly sized\s+)?(?:small|medium|large)\s+/i, "").replace(/^(?:(?:coarsely|finely|roughly)\s+)?(?:chopped|sliced|diced|grated|peeled|fresh)\s+/i, "").replace(/\s+/g, " ").trim();
}
function groceryCategory(name: string, fallback: string): string {
  const n = name.toLowerCase();
  if (/\b(?:garlic|onion|ginger|chili|paprika|mustard)\s+(?:powder|granules|flakes)\b|\b(?:dried|ground)\s+(?:garlic|onion|herbs|spices)\b/.test(n)) return "Pantry";
  if (/\b(?:olive oil|vegetable oil|canola oil|sesame oil|coconut oil|flour|yeast|salt|pepper|sugar|baking powder|baking soda|broth|stock|bouillon)\b/.test(n)) return "Pantry";
  return fallback;
}
function unitKey(unit: string): string {
  const n = unit.toLowerCase().trim();
  const pairs: Record<string,string> = { cups:"cup", teaspoons:"tsp", tablespoons:"tbsp", pounds:"lb", ounces:"oz", grams:"g", kilograms:"kg", cloves:"clove", pinches:"pinch", each:"each" };
  return pairs[n] || n;
}
function makeLines(recipes: MealRecipe[]): Line[] {
  const lines: Line[] = [];
  recipes.forEach((recipe, ri) => recipe.ingredients.forEach((raw, i) => {
    const p = parseGroceryIngredient(raw, ri * 10000 + i);
    const ingredient = groceryName(p.ingredient.trim() || raw);
    const unit = unitKey(p.measurement.trim());
    const category = groceryCategory(ingredient, p.category);
    const value = numberOf(p.quantity);
    const existing = lines.find(x => x.ingredient.toLocaleLowerCase() === ingredient.toLocaleLowerCase() && unitKey(x.unit) === unit && x.category === category && numberOf(x.quantity) !== null && value !== null && !/\b(?:about|approximately|scant|heaping|rounded|divided|optional|to taste)\b/i.test(raw));
    if (existing && value !== null) {
      existing.quantity = displayNumber((numberOf(existing.quantity) || 0) + value);
      existing.original += " | " + raw;
      existing.from += ", " + recipe.title;
    } else {
      lines.push({ id: ri + ":" + i, ingredient, quantity: p.quantity, unit, category, original: raw, from: recipe.title, checked: true });
    }
  }));
  return lines;
}
export default function ShopPage() {
  const [recipes, setRecipes] = useState<MealRecipe[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tab, setTab] = useState<"shop" | "cook">("shop");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const workspace = loadMealWorkspace();
    const selected = [workspace.main, ...workspace.sides.map(s => s.recipe)].filter((r): r is MealRecipe => !!r);
    setRecipes(selected);
    const signature = JSON.stringify(selected.map(r => [r.url, r.addedAt]));
    const initial = makeLines(selected);
    const steps = selected.flatMap((r, ri) => r.steps.map((text, i) => ({ id: ri + ":" + i, dish: r.title, text, checked: false })));
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved?.signature === signature && Array.isArray(saved.lines) && Array.isArray(saved.tasks)) {
        setLines(saved.lines); setTasks(saved.tasks);
      } else { setLines(initial); setTasks(steps); }
    } catch { setLines(initial); setTasks(steps); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const signature = JSON.stringify(recipes.map(r => [r.url, r.addedAt]));
    try { localStorage.setItem(key, JSON.stringify({signature, lines, tasks})); } catch { /* private browser */ }
  }, [ready, recipes, lines, tasks]);
  const grouped = useMemo(() => groceryCategories.map(category => ({ category, items: lines.filter(x => x.category === category) })).filter(g => g.items.length), [lines]);
  const input = "min-h-11 w-full border border-[var(--border-strong)] bg-[var(--surface-raised)] px-2 py-2 text-base text-[var(--ivory)]";
  return <main className="mx-auto max-w-3xl px-4 pb-28 pt-6 text-base text-[var(--ivory)] sm:px-6">
    <MealProgress current={tab === "shop" ? "shop" : "cook"} />
    <h1 className="mm-display mt-5 text-3xl">{tab === "shop" ? "One list for tonight's table" : "Let's cook together"}</h1>
    <p className="mt-2 text-[var(--muted)]">{recipes.length} selected {recipes.length === 1 ? "dish" : "dishes"}. Everything here runs on your device, without paid AI.</p>
    <div className="mt-5 grid grid-cols-2 gap-3">
      <button type="button" onClick={() => setTab("shop")} className={(tab === "shop" ? "mm-button-primary" : "mm-button-secondary") + " min-h-12"}>Shop</button>
      <button type="button" onClick={() => setTab("cook")} className={(tab === "cook" ? "mm-button-primary" : "mm-button-secondary") + " min-h-12"}>Cook</button>
    </div>
    {!ready ? <p className="mt-8">Preparing your table...</p> : !recipes.length ? <div className="mm-surface mt-6 p-5"><p>Choose a star and sides first.</p><Link className="mm-button-primary mt-4 inline-flex min-h-12 items-center px-5" href="/meal">Build a meal</Link></div> : tab === "shop" ? <>
      <p className="mt-5 text-[var(--muted)]">Everything is selected by default. Uncheck what you already have. Quantities are combined only when the ingredient and unit match exactly and both amounts are clear.</p>
      <div className="mt-4 flex gap-3"><button type="button" className="mm-button-secondary min-h-11 flex-1" onClick={() => setLines(a => a.map(x => ({...x, checked:true})))}>Select all</button><button type="button" className="mm-button-secondary min-h-11 flex-1" onClick={() => setLines(a => a.map(x => ({...x, checked:false})))}>Select none</button></div>
      {grouped.map(group => <section className="mm-surface mt-5 p-3 sm:p-4" key={group.category}>
        <h2 className="mm-display mb-2 text-2xl text-[var(--gold)]">{group.category}</h2>
        {group.items.map(item => <article key={item.id} className="border-t border-[var(--border-strong)] py-3">
          <div className="flex items-center gap-2">
            <input aria-label={"Select " + item.ingredient} type="checkbox" checked={item.checked} onChange={e => setLines(a => a.map(x => x.id === item.id ? {...x,checked:e.target.checked} : x))} className="h-6 w-6 shrink-0 accent-[#b89b61]" />
            <input aria-label="Ingredient" className={input + " min-w-0 flex-1"} value={item.ingredient} onChange={e => setLines(a => a.map(x => x.id === item.id ? {...x,ingredient:e.target.value} : x))} />
          </div>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 pl-8">
            <label className="min-w-0"><span className="sr-only">Quantity</span><input aria-label="Quantity" className={input} value={item.quantity} placeholder="Quantity" onChange={e => setLines(a => a.map(x => x.id === item.id ? {...x,quantity:e.target.value} : x))}/></label>
            <label className="min-w-0"><span className="sr-only">Unit</span><input aria-label="Unit" className={input} value={item.unit} placeholder="Unit" onChange={e => setLines(a => a.map(x => x.id === item.id ? {...x,unit:e.target.value} : x))}/></label>
          </div>
          <details className="mt-2 pl-8 text-sm text-[var(--muted)]"><summary className="min-h-10 cursor-pointer py-2 text-[var(--gold-light)]">Recipe details</summary><p className="break-words pb-2">From: {item.from}<br/>As written: {item.original}</p><label className="block">Store section<select aria-label="Store section" className={input + " mt-1"} value={item.category} onChange={e => setLines(a => a.map(x => x.id === item.id ? {...x,category:e.target.value} : x))}>{groceryCategories.map(c => <option key={c} value={c}>{c}</option>)}</select></label></details>
        </article>)}
      </section>)}
      <button type="button" onClick={() => setTab("cook")} className="mm-button-primary mt-6 min-h-14 w-full text-lg">Ready to cook</button>
    </> : <>
      <div className="mm-surface mt-5 p-4"><p className="font-semibold text-[var(--gold)]">Free cooking-plan preview</p><p className="mt-2 text-[var(--muted)]">Steps are grouped by dish in their original order. A coordinated start-time schedule is not yet available. Review timing, equipment, resting and food safety in each source recipe before cooking.</p></div>
      {recipes.map((recipe, ri) => <section key={ri} className="mm-surface mt-5 p-4"><h2 className="mm-display text-2xl text-[var(--gold)]">{recipe.title}</h2>{recipe.url && <a className="mt-2 inline-block min-h-11 text-[var(--gold-light)] underline" href={recipe.url} target="_blank" rel="noopener noreferrer">Original recipe</a>}<h3 className="mt-3 font-semibold">Ingredients</h3><ul className="mt-2 list-disc space-y-1 pl-5">{recipe.ingredients.map((x,i) => <li key={i}>{x}</li>)}</ul><h3 className="mt-5 font-semibold">Steps</h3>{tasks.filter(t => t.id.startsWith(ri + ":")).map((task, i) => <label key={task.id} className="mt-3 flex min-h-14 gap-3 border-t border-[var(--border-strong)] py-3"><input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-[#b89b61]" checked={task.checked} onChange={e => setTasks(a => a.map(t => t.id === task.id ? {...t,checked:e.target.checked} : t))}/><span className={task.checked ? "text-[var(--muted)] line-through" : ""}>{i+1}. {task.text}</span></label>)}</section>)}
    </>}
    <Link href="/meal" className="mt-8 inline-flex min-h-12 items-center text-[var(--gold-light)] underline">Back to Tonight's Table</Link>
  </main>;
}
