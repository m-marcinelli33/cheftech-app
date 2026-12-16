export type ComponentNode = {
  id: string;
  label: string;
  icon?: string;
  // Name used for the shared recipe index (matches seeded main_component).
  component?: string;
  query?: string;
  note?: string;
  children?: ComponentNode[];
};

function slug(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function dish(label: string, note?: string): ComponentNode {
  return { id: slug(label), label, query: label.toLowerCase(), note };
}

function family(
  label: string,
  icon: string,
  component: string,
  children: ComponentNode[]
): ComponentNode {
  return { id: slug(label), label, icon, component, children };
}

function group(label: string, icon: string, children: ComponentNode[]): ComponentNode {
  return { id: slug(label), label, icon, children };
}

// Discover New Dish menu: group > family > top four dishes.
export const mainComponentTree: ComponentNode[] = [
  group("Meat & Fish", "\u{1F969}", [
    family("Beef", "\u{1F404}", "Beef", [
      dish("Steak", "A hot pan, a little patience, and a proper rest."),
      dish("Ground Beef", "The weeknight workhorse."),
      dish("Short Ribs", "Low, slow, and worth every minute."),
      dish("Beef Roast", "Sunday dinner, any day of the week."),
    ]),
    family("Chicken & Turkey", "\u{1F414}", "Poultry", [
      dish("Chicken Breast", "Lean and quick. The trick is not overcooking it."),
      dish("Chicken Thighs", "Forgiving, flavorful, hard to ruin."),
      dish("Whole Chicken", "The roast that makes a house smell like home."),
      dish("Turkey", "Not just for holidays."),
    ]),
    family("Pork", "\u{1F416}", "Pork", [
      dish("Pork Chops", "Brown them well and let them rest."),
      dish("Pork Tenderloin", "Elegant, quick, and easy to slice."),
      dish("Pork Shoulder", "Give it time and it gives you everything."),
      dish("Sausage", "Big flavor with almost no effort."),
    ]),
    family("Seafood", "\u{1F41F}", "Seafood", [
      dish("Salmon", "Rich, quick, and hard to get wrong."),
      dish("Shrimp", "Dinner in ten minutes."),
      dish("White Fish", "Light, delicate, and done in minutes."),
      dish("Scallops", "A very hot pan and a light touch."),
    ]),
  ]),
  group("Pasta & Grains", "\u{1F35D}", [
    family("Pasta", "\u{1F35D}", "Pasta", [dish("Lasagna"), dish("Spaghetti"), dish("Baked Ziti"), dish("Carbonara")]),
    family("Rice", "\u{1F35A}", "Rice", [dish("Risotto"), dish("Fried Rice"), dish("Paella"), dish("Rice Pilaf")]),
    family("Grains", "\u{1F33E}", "Grains", [dish("Polenta"), dish("Quinoa"), dish("Farro"), dish("Couscous")]),
    family("Noodles", "\u{1F35C}", "Noodles", [dish("Ramen"), dish("Pad Thai"), dish("Lo Mein"), dish("Udon")]),
  ]),
  group("Vegetables", "\u{1F955}", [
    family("Leafy Greens", "\u{1F96C}", "Leafy Greens", [dish("Spinach"), dish("Kale"), dish("Swiss Chard"), dish("Cabbage")]),
    family("Root Vegetables", "\u{1F954}", "Root Vegetables", [dish("Potatoes"), dish("Carrots"), dish("Beets"), dish("Sweet Potatoes")]),
    family("Squash", "\u{1F383}", "Squash", [dish("Butternut Squash"), dish("Zucchini"), dish("Spaghetti Squash"), dish("Acorn Squash")]),
    family("Mushrooms", "\u{1F344}", "Mushrooms", [dish("Portobello Mushrooms"), dish("Cremini Mushrooms"), dish("Wild Mushrooms"), dish("Stuffed Mushrooms")]),
  ]),
  group("Eggs & Dairy", "\u{1F95A}", [
    family("Eggs", "\u{1F373}", "Eggs", [dish("Frittata"), dish("Quiche"), dish("Shakshuka"), dish("Omelet")]),
    family("Cheese-Forward", "\u{1F9C0}", "Cheese-Forward", [dish("Mac and Cheese"), dish("Eggplant Parmesan"), dish("Cheese Souffle"), dish("Fondue")]),
    family("Custards", "\u{1F36E}", "Custards", [dish("Creme Brulee"), dish("Panna Cotta"), dish("Flan"), dish("Bread Pudding")]),
    family("Yogurt & Cream", "\u{1F95B}", "Yogurt & Cream", [dish("Labneh"), dish("Tzatziki"), dish("Alfredo Sauce"), dish("Homemade Ricotta")]),
  ]),
  group("Baked Goods", "\u{1F956}", [
    family("Breads", "\u{1F35E}", "Breads", [dish("Focaccia"), dish("Sourdough"), dish("Dinner Rolls"), dish("Cornbread")]),
    family("Savory Bakes", "\u{1F967}", "Savory Bakes", [dish("Pot Pie"), dish("Calzone"), dish("Savory Galette"), dish("Empanadas")]),
    family("Pies & Tarts", "\u{1F968}", "Pies & Tarts", [dish("Apple Pie"), dish("Lemon Tart"), dish("Pecan Pie"), dish("Cherry Pie")]),
    family("Cakes", "\u{1F370}", "Cakes", [dish("Chocolate Cake"), dish("Cheesecake"), dish("Pound Cake"), dish("Carrot Cake")]),
  ]),
];

export function resolveComponentPath(ids: string[]): ComponentNode[] {
  const nodes: ComponentNode[] = [];
  let level: ComponentNode[] | undefined = mainComponentTree;
  for (const id of ids) {
    const found: ComponentNode | undefined = level?.find((n) => n.id === id);
    if (!found) break;
    nodes.push(found);
    level = found.children;
  }
  return nodes;
}

// Every dish with its full path of ids, for "Surprise me".
export function allDishPaths(): string[][] {
  const out: string[][] = [];
  function walk(nodes: ComponentNode[], path: string[]) {
    for (const n of nodes) {
      const next = [...path, n.id];
      if (n.children && n.children.length > 0) walk(n.children, next);
      else if (n.query) out.push(next);
    }
  }
  walk(mainComponentTree, []);
  return out;
}
