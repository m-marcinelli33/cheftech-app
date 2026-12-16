export type SideCategory = "starch" | "vegetable" | "salad" | "bread" | "sauce" | "other";

export const sideCategories: { value: SideCategory; label: string; icon: string }[] = [
  { value: "starch", label: "Potatoes & Grains", icon: "\u{1F954}" },
  { value: "vegetable", label: "Vegetables", icon: "\u{1F966}" },
  { value: "salad", label: "Salad", icon: "\u{1F957}" },
  { value: "bread", label: "Bread", icon: "\u{1F956}" },
  { value: "sauce", label: "Sauce", icon: "\u{1F963}" },
  { value: "other", label: "Something else", icon: "\u{2728}" },
];

export type MealRecipe = {
  title: string;
  url: string;
  source: string;
  image: string;
  ingredients: string[];
  steps: string[];
  addedAt: string;
};

export type MealSide = {
  id: string;
  category: SideCategory | "";
  recipe: MealRecipe | null;
};

export type MealWorkspace = {
  version: 1;
  mainComponent: string;
  main: MealRecipe | null;
  sides: MealSide[];
  updatedAt: string;
};

export const MEAL_TARGET_MAIN = "main";
const STORAGE_KEY = "modern-monsu:meal-workspace:v1";

function newSideId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return "side-" + crypto.randomUUID().slice(0, 8);
  }
  return "side-" + Math.random().toString(36).slice(2, 10);
}

function isCategory(value: unknown): value is SideCategory {
  return sideCategories.some((c) => c.value === value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

function toRecipe(value: unknown): MealRecipe | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.title !== "string" || typeof v.url !== "string") return null;
  if (!isStringArray(v.ingredients) || !isStringArray(v.steps)) return null;
  return {
    title: v.title,
    url: v.url,
    source: typeof v.source === "string" ? v.source : "",
    image: typeof v.image === "string" ? v.image : "",
    ingredients: v.ingredients,
    steps: v.steps,
    addedAt: typeof v.addedAt === "string" ? v.addedAt : new Date().toISOString(),
  };
}

export function createSide(category: SideCategory | "" = ""): MealSide {
  return { id: newSideId(), category, recipe: null };
}

export function createEmptyWorkspace(): MealWorkspace {
  return {
    version: 1,
    mainComponent: "",
    main: null,
    sides: [createSide(), createSide()],
    updatedAt: new Date().toISOString(),
  };
}

export function loadMealWorkspace(): MealWorkspace {
  if (typeof window === "undefined") return createEmptyWorkspace();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyWorkspace();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed?.version !== 1 || !Array.isArray(parsed.sides)) return createEmptyWorkspace();
    const sides: MealSide[] = (parsed.sides as unknown[])
      .filter((s): s is Record<string, unknown> => !!s && typeof s === "object" && typeof (s as Record<string, unknown>).id === "string")
      .map((s) => ({
        id: s.id as string,
        category: isCategory(s.category) ? s.category : "",
        recipe: toRecipe(s.recipe),
      }));
    return {
      version: 1,
      mainComponent: typeof parsed.mainComponent === "string" ? parsed.mainComponent : "",
      main: toRecipe(parsed.main),
      sides,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveMealWorkspace(workspace: MealWorkspace): MealWorkspace {
  const next: MealWorkspace = { ...workspace, updatedAt: new Date().toISOString() };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: keep working in memory.
    }
  }
  return next;
}

export function clearMealWorkspace(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function assignRecipeToMeal(
  target: string,
  recipe: Omit<MealRecipe, "addedAt">,
  mainComponent?: string
): "main" | "side" {
  const workspace = loadMealWorkspace();
  const entry: MealRecipe = {
    ...recipe,
    ingredients: [...recipe.ingredients],
    steps: [...recipe.steps],
    addedAt: new Date().toISOString(),
  };
  if (target === MEAL_TARGET_MAIN) {
    workspace.main = entry;
    if (mainComponent) workspace.mainComponent = mainComponent;
    saveMealWorkspace(workspace);
    return "main";
  }
  const side = workspace.sides.find((s) => s.id === target);
  if (side) {
    side.recipe = entry;
  } else {
    workspace.sides.push({ ...createSide(), recipe: entry });
  }
  saveMealWorkspace(workspace);
  return "side";
}
