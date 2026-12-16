export type ComponentNode = {
  id: string;
  label: string;
  query?: string;
  children?: ComponentNode[];
};

function slug(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function dish(label: string): ComponentNode {
  return { id: slug(label), label, query: label.toLowerCase() };
}

function group(label: string, children: ComponentNode[]): ComponentNode {
  return { id: slug(label), label, children };
}

// Discover New Dish taxonomy: top level > family > top four dishes.
export const mainComponentTree: ComponentNode[] = [
  group("Protein", [
    group("Beef", [dish("Steak"), dish("Ground Beef"), dish("Short Ribs"), dish("Beef Roast")]),
    group("Poultry", [dish("Chicken Breast"), dish("Chicken Thighs"), dish("Whole Chicken"), dish("Turkey")]),
    group("Pork", [dish("Pork Chops"), dish("Pork Tenderloin"), dish("Pork Shoulder"), dish("Sausage")]),
    group("Seafood", [dish("Salmon"), dish("Shrimp"), dish("White Fish"), dish("Scallops")]),
  ]),
  group("Pasta & Grains", [
    group("Pasta", [dish("Lasagna"), dish("Spaghetti"), dish("Baked Ziti"), dish("Carbonara")]),
    group("Rice", [dish("Risotto"), dish("Fried Rice"), dish("Paella"), dish("Rice Pilaf")]),
    group("Grains", [dish("Polenta"), dish("Quinoa"), dish("Farro"), dish("Couscous")]),
    group("Noodles", [dish("Ramen"), dish("Pad Thai"), dish("Lo Mein"), dish("Udon")]),
  ]),
  group("Vegetables", [
    group("Leafy Greens", [dish("Spinach"), dish("Kale"), dish("Swiss Chard"), dish("Cabbage")]),
    group("Root Vegetables", [dish("Potatoes"), dish("Carrots"), dish("Beets"), dish("Sweet Potatoes")]),
    group("Squash", [dish("Butternut Squash"), dish("Zucchini"), dish("Spaghetti Squash"), dish("Acorn Squash")]),
    group("Mushrooms", [dish("Portobello Mushrooms"), dish("Cremini Mushrooms"), dish("Wild Mushrooms"), dish("Stuffed Mushrooms")]),
  ]),
  group("Eggs & Dairy", [
    group("Eggs", [dish("Frittata"), dish("Quiche"), dish("Shakshuka"), dish("Omelet")]),
    group("Cheese-Forward", [dish("Mac and Cheese"), dish("Eggplant Parmesan"), dish("Cheese Souffle"), dish("Fondue")]),
    group("Custards", [dish("Creme Brulee"), dish("Panna Cotta"), dish("Flan"), dish("Bread Pudding")]),
    group("Yogurt & Cream", [dish("Labneh"), dish("Tzatziki"), dish("Alfredo Sauce"), dish("Homemade Ricotta")]),
  ]),
  group("Baked Goods", [
    group("Breads", [dish("Focaccia"), dish("Sourdough"), dish("Dinner Rolls"), dish("Cornbread")]),
    group("Savory Bakes", [dish("Pot Pie"), dish("Calzone"), dish("Savory Galette"), dish("Empanadas")]),
    group("Pies & Tarts", [dish("Apple Pie"), dish("Lemon Tart"), dish("Pecan Pie"), dish("Cherry Pie")]),
    group("Cakes", [dish("Chocolate Cake"), dish("Cheesecake"), dish("Pound Cake"), dish("Carrot Cake")]),
  ]),
  { id: "other", label: "Other" },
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
