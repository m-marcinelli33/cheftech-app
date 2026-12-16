// Free, rule-based side-dish pairing (no paid AI).
// Each suggestion searches a dish that exists in the Discover menu,
// so results come from the user's own recipe library.

import type { MealRecipe, SideCategory } from "./meal-workspace";

type Trait =
  | "rich" | "light" | "oven" | "quick" | "creamy" | "crisp"
  | "bright" | "acidic" | "starchy" | "sweet" | "earthy" | "cooling" | "spicy" | "hearty";

type SideIdea = {
  name: string;
  query: string;
  category: SideCategory;
  traits: Trait[];
};

export type PairingSuggestion = {
  name: string;
  query: string;
  reason: string;
};

const IDEAS: SideIdea[] = [
  { name: "Roasted potatoes", query: "potatoes", category: "starch", traits: ["oven", "starchy", "crisp", "hearty"] },
  { name: "Sweet potatoes", query: "sweet potatoes", category: "starch", traits: ["oven", "sweet", "starchy"] },
  { name: "Creamy polenta", query: "polenta", category: "starch", traits: ["creamy", "starchy", "hearty"] },
  { name: "Herbed quinoa", query: "quinoa", category: "starch", traits: ["light", "bright", "quick"] },
  { name: "Nutty farro", query: "farro", category: "starch", traits: ["hearty", "earthy"] },
  { name: "Fluffy couscous", query: "couscous", category: "starch", traits: ["light", "quick"] },
  { name: "Risotto", query: "risotto", category: "starch", traits: ["creamy", "rich"] },

  { name: "Roasted carrots", query: "carrots", category: "vegetable", traits: ["oven", "sweet"] },
  { name: "Garlicky Swiss chard", query: "swiss chard", category: "vegetable", traits: ["bright", "quick"] },
  { name: "Sauteed spinach", query: "spinach", category: "vegetable", traits: ["quick", "light", "bright"] },
  { name: "Roasted butternut squash", query: "butternut squash", category: "vegetable", traits: ["oven", "sweet"] },
  { name: "Acorn squash", query: "acorn squash", category: "vegetable", traits: ["oven", "sweet", "hearty"] },
  { name: "Wild mushrooms", query: "wild mushrooms", category: "vegetable", traits: ["earthy", "rich"] },
  { name: "Braised cabbage", query: "cabbage", category: "vegetable", traits: ["acidic", "crisp"] },
  { name: "Roasted beets", query: "beets", category: "vegetable", traits: ["oven", "earthy", "sweet"] },

  { name: "Crisp kale salad", query: "kale", category: "salad", traits: ["bright", "crisp", "acidic", "light"] },
  { name: "Beet salad", query: "beets", category: "salad", traits: ["bright", "acidic", "earthy"] },
  { name: "Tangy cabbage slaw", query: "cabbage", category: "salad", traits: ["crisp", "acidic", "cooling"] },
  { name: "Quinoa salad", query: "quinoa", category: "salad", traits: ["light", "bright"] },

  { name: "Focaccia", query: "focaccia", category: "bread", traits: ["oven", "hearty"] },
  { name: "Sourdough", query: "sourdough", category: "bread", traits: ["hearty", "acidic"] },
  { name: "Soft dinner rolls", query: "dinner rolls", category: "bread", traits: ["oven", "hearty"] },
  { name: "Cornbread", query: "cornbread", category: "bread", traits: ["oven", "sweet", "hearty"] },

  { name: "Tzatziki", query: "tzatziki", category: "sauce", traits: ["cooling", "bright", "acidic"] },
  { name: "Alfredo sauce", query: "alfredo sauce", category: "sauce", traits: ["creamy", "rich"] },
];

function starTraits(star: MealRecipe | null, component: string): Set<Trait> {
  const text = ((star?.title ?? "") + " " + component).toLowerCase();
  const t = new Set<Trait>();
  if (/beef|steak|short rib|pork|sausage|lamb|duck|roast|braise|cheese|cream|alfredo|lasagna|ziti|mac and/.test(text)) t.add("rich");
  if (/salmon|shrimp|fish|scallop|seafood|chicken breast|quinoa|salad|frittata/.test(text)) t.add("light");
  if (/roast|baked|bake|oven|whole chicken|turkey|lasagna|ziti|pie|casserole/.test(text)) t.add("oven");
  if (/fried|crispy|crisp|seared|grill/.test(text)) t.add("crisp");
  if (/cream|cheese|alfredo|carbonara|mac and|risotto|polenta/.test(text)) t.add("creamy");
  if (/spicy|chili|curry|cajun|buffalo|harissa|jerk|sriracha/.test(text)) t.add("spicy");
  if (/stir|quick|10 minute|15 minute|20 minute|pan-seared|seared|shrimp/.test(text)) t.add("quick");
  if (/pasta|lasagna|ziti|spaghetti|rice|risotto|potato|noodle|ramen|bread|pie/.test(text)) t.add("starchy");
  return t;
}

function scoreIdea(idea: SideIdea, star: Set<Trait>): { score: number; reason: string } {
  const has = (x: Trait) => idea.traits.includes(x);
  const reasons: { points: number; text: string }[] = [];

  if (star.has("rich") && has("bright"))
    reasons.push({ points: 4, text: "Bright and fresh, it cuts through a rich main." });
  else if (star.has("rich") && has("acidic"))
    reasons.push({ points: 3, text: "A little tang to balance a rich main." });
  if (star.has("creamy") && has("crisp"))
    reasons.push({ points: 3, text: "A crisp bite to balance something creamy." });
  if (star.has("oven") && has("oven"))
    reasons.push({ points: 3, text: "It can share the oven with your main." });
  if (star.has("quick") && has("quick"))
    reasons.push({ points: 2, text: "Ready in about the same time as your main." });
  if (star.has("light") && (has("hearty") || has("starchy") || has("creamy")))
    reasons.push({ points: 3, text: "Adds comfort and substance to a lighter main." });
  if (star.has("spicy") && has("cooling"))
    reasons.push({ points: 4, text: "Cool and tangy, it calms the heat." });
  if (star.has("starchy") && has("starchy"))
    reasons.push({ points: -4, text: "" });
  if (star.has("rich") && has("rich"))
    reasons.push({ points: -3, text: "" });

  const score = reasons.reduce((sum, r) => sum + r.points, 0);
  const best = reasons.filter((r) => r.points > 0).sort((a, b) => b.points - a.points)[0];
  return { score, reason: best?.text ?? "A dependable partner for most mains." };
}

export function suggestSides(options: {
  star: MealRecipe | null;
  component: string;
  category: SideCategory | "";
  takenQueries: string[];
  limit?: number;
}): PairingSuggestion[] {
  const traits = starTraits(options.star, options.component);
  const starText = (options.star?.title ?? "").toLowerCase();
  const pool = IDEAS.filter((idea) => {
    if (options.category && options.category !== "other" && idea.category !== options.category) return false;
    if (options.takenQueries.includes(idea.query)) return false;
    if (starText.includes(idea.query)) return false;
    return true;
  });

  const seen = new Set<string>();
  const usedCategories = new Set<string>();
  const anyCategory = !options.category || options.category === "other";
  return pool
    .map((idea) => ({ idea, ...scoreIdea(idea, traits) }))
    .sort((a, b) => b.score - a.score)
    .filter((x) => (seen.has(x.idea.query) ? false : (seen.add(x.idea.query), true)))
    // With no category chosen, offer variety: one idea per kind of side.
    .filter((x) => !anyCategory || (usedCategories.has(x.idea.category) ? false : (usedCategories.add(x.idea.category), true)))
    .slice(0, options.limit ?? 3)
    .map((x) => ({ name: x.idea.name, query: x.idea.query, reason: x.reason }));
}
