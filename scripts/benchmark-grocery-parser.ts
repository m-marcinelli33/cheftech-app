import {
  parseGroceryIngredient,
} from "../lib/grocery-ingredients";

type Expected = {
  quantity: string;
  measurement: string;
  ingredient: string;
};

type Case = {
  recipe: string;
  source: string;
  expected: Expected;
};

const cases: Case[] = [
  // --------------------------------------------------
  // RECIPE 1: Gennaro's Classic Spaghetti Carbonara
  // --------------------------------------------------
  {
    recipe: "Carbonara",
    source: "3 large free-range egg yolks",
    expected: {
      quantity: "3",
      measurement: "each",
      ingredient: "free-range egg yolks",
    },
  },
  {
    recipe: "Carbonara",
    source: "40g Parmesan cheese, plus extra to serve",
    expected: {
      quantity: "40",
      measurement: "g",
      ingredient: "Parmesan cheese",
    },
  },
  {
    recipe: "Carbonara",
    source: "1 x 150g piece of higher-welfare pancetta",
    expected: {
      quantity: "1",
      measurement: "150 g piece",
      ingredient: "higher-welfare pancetta",
    },
  },
  {
    recipe: "Carbonara",
    source: "200g dried spaghetti",
    expected: {
      quantity: "200",
      measurement: "g",
      ingredient: "dried spaghetti",
    },
  },
  {
    recipe: "Carbonara",
    source: "1 clove of garlic",
    expected: {
      quantity: "1",
      measurement: "clove",
      ingredient: "garlic",
    },
  },
  {
    recipe: "Carbonara",
    source: "extra virgin olive oil",
    expected: {
      quantity: "",
      measurement: "",
      ingredient: "extra virgin olive oil",
    },
  },

  // --------------------------------------------------
  // RECIPE 2: Serious Eats Sheet-Pan Chicken Fajitas
  // --------------------------------------------------
  {
    recipe: "Chicken Fajitas",
    source: "1/2 cup (120 ml) soy sauce",
    expected: {
      quantity: "1/2",
      measurement: "cup",
      ingredient: "soy sauce",
    },
  },
  {
    recipe: "Chicken Fajitas",
    source: "1/2 cup (120 ml) fresh lime juice, from 6 to 8 limes",
    expected: {
      quantity: "1/2",
      measurement: "cup",
      ingredient: "fresh lime juice",
    },
  },
  {
    recipe: "Chicken Fajitas",
    source: "1/2 cup (120 ml) canola or other neutral oil",
    expected: {
      quantity: "1/2",
      measurement: "cup",
      ingredient: "canola or other neutral oil",
    },
  },
  {
    recipe: "Chicken Fajitas",
    source: "1/4 cup (55 g) packed light brown sugar",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "packed light brown sugar",
    },
  },
  {
    recipe: "Chicken Fajitas",
    source: "2 teaspoons ground cumin seeds",
    expected: {
      quantity: "2",
      measurement: "tsp",
      ingredient: "ground cumin seeds",
    },
  },
  {
    recipe: "Chicken Fajitas",
    source: "2 teaspoons freshly ground black pepper",
    expected: {
      quantity: "2",
      measurement: "tsp",
      ingredient: "black pepper",
    },
  },

  // --------------------------------------------------
  // RECIPE 3: King Arthur Everyday Olive Oil Cake
  // --------------------------------------------------
  {
    recipe: "Olive Oil Cake",
    source: "1 1/4 cups (150g) King Arthur Unbleached All-Purpose Flour or King Arthur Gluten-Free Measure for Measure Flour",
    expected: {
      quantity: "1 1/4",
      measurement: "cups",
      ingredient: "King Arthur Unbleached All-Purpose Flour or King Arthur Gluten-Free Measure for Measure Flour",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1 cup (198g) granulated sugar",
    expected: {
      quantity: "1",
      measurement: "cup",
      ingredient: "granulated sugar",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1/2 teaspoon baking powder",
    expected: {
      quantity: "1/2",
      measurement: "tsp",
      ingredient: "baking powder",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1/2 teaspoon baking soda",
    expected: {
      quantity: "1/2",
      measurement: "tsp",
      ingredient: "baking soda",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "rounded 1/2 teaspoon table salt",
    expected: {
      quantity: "1/2",
      measurement: "tsp",
      ingredient: "table salt",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "2 large eggs",
    expected: {
      quantity: "2",
      measurement: "each",
      ingredient: "eggs",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1/2 cup (100g) extra-virgin olive oil",
    expected: {
      quantity: "1/2",
      measurement: "cup",
      ingredient: "extra-virgin olive oil",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "3/4 cup (170g) milk (whole preferred) or plant-based milk (like oat, soy, almond)",
    expected: {
      quantity: "3/4",
      measurement: "cup",
      ingredient: "milk or plant-based milk",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "zest of 1 orange",
    expected: {
      quantity: "1",
      measurement: "each",
      ingredient: "orange",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1/4 cup (57g) orange juice",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "orange juice",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1 teaspoon King Arthur Pure Vanilla Extract",
    expected: {
      quantity: "1",
      measurement: "tsp",
      ingredient: "King Arthur Pure Vanilla Extract",
    },
  },
  {
    recipe: "Olive Oil Cake",
    source: "1/4 teaspoon King Arthur Fiori di Sicilia, optional",
    expected: {
      quantity: "1/4",
      measurement: "tsp",
      ingredient: "King Arthur Fiori di Sicilia",
    },
  },

  // --------------------------------------------------
  // RECIPE 4: King Arthur Hearth Bread
  // --------------------------------------------------
  {
    recipe: "Hearth Bread",
    source: "1 (1/4-ounce) packet active dry yeast or 2 1/4 teaspoons instant yeast",
    expected: {
      quantity: "1",
      measurement: "1/4 oz packet",
      ingredient: "active dry yeast or 2 1/4 teaspoons instant yeast",
    },
  },
  {
    recipe: "Hearth Bread",
    source: "1 tablespoon (14g) granulated sugar",
    expected: {
      quantity: "1",
      measurement: "tbsp",
      ingredient: "granulated sugar",
    },
  },
  {
    recipe: "Hearth Bread",
    source: "1 tablespoon (18g) table salt",
    expected: {
      quantity: "1",
      measurement: "tbsp",
      ingredient: "table salt",
    },
  },
  {
    recipe: "Hearth Bread",
    source: "2 cups (454g) lukewarm water (not over 110°F)",
    expected: {
      quantity: "2",
      measurement: "cups",
      ingredient: "lukewarm water",
    },
  },
  {
    recipe: "Hearth Bread",
    source: "5 1/2 to 6 cups (660g to 720g) King Arthur Unbleached All-Purpose Flour",
    expected: {
      quantity: "5 1/2 to 6",
      measurement: "cups",
      ingredient: "King Arthur Unbleached All-Purpose Flour",
    },
  },
  {
    recipe: "Hearth Bread",
    source: "cornmeal or semolina for sprinkling on the pan, optional",
    expected: {
      quantity: "",
      measurement: "",
      ingredient: "cornmeal or semolina",
    },
  },

  // --------------------------------------------------
  // RECIPE 5: Budget Bytes White Bean Soup
  // --------------------------------------------------
  {
    recipe: "White Bean Soup",
    source: "2 Tbsp olive oil",
    expected: {
      quantity: "2",
      measurement: "tbsp",
      ingredient: "olive oil",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "4 cloves garlic",
    expected: {
      quantity: "4",
      measurement: "cloves",
      ingredient: "garlic",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "3 15oz. cans cannellini beans",
    expected: {
      quantity: "3",
      measurement: "15 oz cans",
      ingredient: "cannellini beans",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "2 cups vegetable (or chicken) broth",
    expected: {
      quantity: "2",
      measurement: "cups",
      ingredient: "vegetable or chicken broth",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "1/2 tsp dried rosemary",
    expected: {
      quantity: "1/2",
      measurement: "tsp",
      ingredient: "dried rosemary",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "1/4 tsp dried thyme",
    expected: {
      quantity: "1/4",
      measurement: "tsp",
      ingredient: "dried thyme",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "1 pinch crushed red pepper",
    expected: {
      quantity: "1",
      measurement: "pinch",
      ingredient: "crushed red pepper",
    },
  },
  {
    recipe: "White Bean Soup",
    source: "freshly cracked black pepper to taste",
    expected: {
      quantity: "",
      measurement: "",
      ingredient: "black pepper",
    },
  },

  // --------------------------------------------------
  // RECIPE 6: Bon Appetit Super Seedy Kale Salad
  // --------------------------------------------------
  {
    recipe: "Kale Salad",
    source: "1 large garlic clove, finely grated",
    expected: {
      quantity: "1",
      measurement: "each",
      ingredient: "garlic clove",
    },
  },
  {
    recipe: "Kale Salad",
    source: "⅓ cup extra-virgin olive oil",
    expected: {
      quantity: "1/3",
      measurement: "cup",
      ingredient: "extra-virgin olive oil",
    },
  },
  {
    recipe: "Kale Salad",
    source: "¼ cup almond butter",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "almond butter",
    },
  },
  {
    recipe: "Kale Salad",
    source: "¼ cup fresh lemon juice",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "fresh lemon juice",
    },
  },
  {
    recipe: "Kale Salad",
    source: "¼ cup white wine vinegar",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "white wine vinegar",
    },
  },
  {
    recipe: "Kale Salad",
    source: "2 tsp. Calabrian chile paste",
    expected: {
      quantity: "2",
      measurement: "tsp",
      ingredient: "Calabrian chile paste",
    },
  },
  {
    recipe: "Kale Salad",
    source: "2 tsp. onion powder",
    expected: {
      quantity: "2",
      measurement: "tsp",
      ingredient: "onion powder",
    },
  },
  {
    recipe: "Kale Salad",
    source: "2 tsp. sugar",
    expected: {
      quantity: "2",
      measurement: "tsp",
      ingredient: "sugar",
    },
  },
  {
    recipe: "Kale Salad",
    source: "Kosher salt",
    expected: {
      quantity: "",
      measurement: "",
      ingredient: "Kosher salt",
    },
  },
  {
    recipe: "Kale Salad",
    source: "2 Tbsp. extra-virgin olive oil",
    expected: {
      quantity: "2",
      measurement: "tbsp",
      ingredient: "extra-virgin olive oil",
    },
  },
  {
    recipe: "Kale Salad",
    source: "¼ cup pine nuts or raw shelled sunflower seeds",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "pine nuts or raw shelled sunflower seeds",
    },
  },
  {
    recipe: "Kale Salad",
    source: "3 Tbsp. raw shelled pumpkin seeds (pepitas)",
    expected: {
      quantity: "3",
      measurement: "tbsp",
      ingredient: "raw shelled pumpkin seeds",
    },
  },
  {
    recipe: "Kale Salad",
    source: "Zest of 1 lemon",
    expected: {
      quantity: "1",
      measurement: "each",
      ingredient: "lemon",
    },
  },
  {
    recipe: "Kale Salad",
    source: "⅓ cup golden raisins",
    expected: {
      quantity: "1/3",
      measurement: "cup",
      ingredient: "golden raisins",
    },
  },
  {
    recipe: "Kale Salad",
    source: "2 bunches Tuscan kale, ribs and stems removed, leaves thinly sliced",
    expected: {
      quantity: "2",
      measurement: "bunches",
      ingredient: "Tuscan kale",
    },
  },

  // --------------------------------------------------
  // RECIPE 7: Japanese Oyakodon
  // --------------------------------------------------
  {
    recipe: "Japanese Oyakodon",
    source: "1/2 onion (4 oz, 113 g; peeled)",
    expected: {
      quantity: "1/2",
      measurement: "each",
      ingredient: "onion",
    },
  },
  {
    recipe: "Japanese Oyakodon",
    source: "283 g boneless, skinless chicken thighs",
    expected: {
      quantity: "283",
      measurement: "g",
      ingredient: "boneless, skinless chicken thighs",
    },
  },
  {
    recipe: "Japanese Oyakodon",
    source: "1 Tbsp sake, for marinating the chicken",
    expected: {
      quantity: "1",
      measurement: "tbsp",
      ingredient: "sake",
    },
  },
  {
    recipe: "Japanese Oyakodon",
    source: "3-4 large eggs (50 g each w/o shell)",
    expected: {
      quantity: "3-4",
      measurement: "each",
      ingredient: "eggs",
    },
  },
  {
    recipe: "Japanese Oyakodon",
    source: "120 ml dashi (Japanese soup stock)",
    expected: {
      quantity: "120",
      measurement: "ml",
      ingredient: "dashi",
    },
  },
  {
    recipe: "Japanese Oyakodon",
    source: "4 sprigs mitsuba (Japanese parsley) or green onion/scallion",
    expected: {
      quantity: "4",
      measurement: "sprigs",
      ingredient: "mitsuba or green onion/scallion",
    },
  },

  // --------------------------------------------------
  // RECIPE 8: Sichuan Mapo Tofu
  // --------------------------------------------------
  {
    recipe: "Sichuan Mapo Tofu",
    source: "6 ounces ground pork",
    expected: {
      quantity: "6",
      measurement: "oz",
      ingredient: "ground pork",
    },
  },
  {
    recipe: "Sichuan Mapo Tofu",
    source: "3/4 teaspoon cornstarch",
    expected: {
      quantity: "3/4",
      measurement: "tsp",
      ingredient: "cornstarch",
    },
  },
  {
    recipe: "Sichuan Mapo Tofu",
    source: "1/8 teaspoon white pepper powder",
    expected: {
      quantity: "1/8",
      measurement: "tsp",
      ingredient: "white pepper powder",
    },
  },
  {
    recipe: "Sichuan Mapo Tofu",
    source: "3 tablespoons finely minced fresh ginger (from a 2-inch piece)",
    expected: {
      quantity: "3",
      measurement: "tbsp",
      ingredient: "fresh ginger",
    },
  },
  {
    recipe: "Sichuan Mapo Tofu",
    source: "1 1/2 tablespoons fermented black beans, rinsed twice in cold water and drained",
    expected: {
      quantity: "1 1/2",
      measurement: "tbsp",
      ingredient: "fermented black beans",
    },
  },
  {
    recipe: "Sichuan Mapo Tofu",
    source: "1 pound silken or soft tofu, cut into 1-inch cubes",
    expected: {
      quantity: "1",
      measurement: "lb",
      ingredient: "silken or soft tofu",
    },
  },

  // --------------------------------------------------
  // RECIPE 9: Indian Chana Masala
  // --------------------------------------------------
  {
    recipe: "Indian Chana Masala",
    source: "1 cup dried chickpeas or 2 15-ounce cans",
    expected: {
      quantity: "1",
      measurement: "cup",
      ingredient: "dried chickpeas or 2 15-ounce cans",
    },
  },
  {
    recipe: "Indian Chana Masala",
    source: "1 1/2 cups finely chopped onions",
    expected: {
      quantity: "1 1/2",
      measurement: "cups",
      ingredient: "onions",
    },
  },
  {
    recipe: "Indian Chana Masala",
    source: "3/4 tablespoon ginger garlic paste",
    expected: {
      quantity: "3/4",
      measurement: "tbsp",
      ingredient: "ginger garlic paste",
    },
  },
  {
    recipe: "Indian Chana Masala",
    source: "1 1/2 teaspoons Kashmiri red chili powder",
    expected: {
      quantity: "1 1/2",
      measurement: "tsp",
      ingredient: "Kashmiri red chili powder",
    },
  },
  {
    recipe: "Indian Chana Masala",
    source: "1/4 teaspoon amchur (dried mango powder), optional",
    expected: {
      quantity: "1/4",
      measurement: "tsp",
      ingredient: "amchur",
    },
  },
  {
    recipe: "Indian Chana Masala",
    source: "1 inch cinnamon",
    expected: {
      quantity: "1",
      measurement: "inch",
      ingredient: "cinnamon",
    },
  },

  // --------------------------------------------------
  // RECIPE 10: Thai Green Curry
  // --------------------------------------------------
  {
    recipe: "Thai Green Curry",
    source: "2 tbsp (30 g) Thai green curry paste",
    expected: {
      quantity: "2",
      measurement: "tbsp",
      ingredient: "Thai green curry paste",
    },
  },
  {
    recipe: "Thai Green Curry",
    source: "2 cans (13.5 fl oz / 400 ml each) full-fat coconut milk",
    expected: {
      quantity: "2",
      measurement: "13.5 fl oz cans",
      ingredient: "full-fat coconut milk",
    },
  },
  {
    recipe: "Thai Green Curry",
    source: "1 lb (450 g) boneless, skinless chicken thighs, cut into 1-inch pieces",
    expected: {
      quantity: "1",
      measurement: "lb",
      ingredient: "boneless, skinless chicken thighs",
    },
  },
  {
    recipe: "Thai Green Curry",
    source: "1 cup (150 g) bamboo shoots, drained and rinsed",
    expected: {
      quantity: "1",
      measurement: "cup",
      ingredient: "bamboo shoots",
    },
  },
  {
    recipe: "Thai Green Curry",
    source: "3 kaffir lime leaves, torn",
    expected: {
      quantity: "3",
      measurement: "each",
      ingredient: "kaffir lime leaves",
    },
  },
  {
    recipe: "Thai Green Curry",
    source: "1 tbsp (15 g) palm sugar or brown sugar",
    expected: {
      quantity: "1",
      measurement: "tbsp",
      ingredient: "palm sugar or brown sugar",
    },
  },

  // --------------------------------------------------
  // RECIPE 11: Korean Bibimbap
  // --------------------------------------------------
  {
    recipe: "Korean Bibimbap",
    source: "5 cups cooked short-grain rice",
    expected: {
      quantity: "5",
      measurement: "cups",
      ingredient: "cooked short-grain rice",
    },
  },
  {
    recipe: "Korean Bibimbap",
    source: "12 ounces soybean sprouts, washed and drained",
    expected: {
      quantity: "12",
      measurement: "oz",
      ingredient: "soybean sprouts",
    },
  },
  {
    recipe: "Korean Bibimbap",
    source: "8 ounces spinach, blanched, rinsed and squeezed dry",
    expected: {
      quantity: "8",
      measurement: "oz",
      ingredient: "spinach",
    },
  },
  {
    recipe: "Korean Bibimbap",
    source: "3 to 4 green onions, chopped",
    expected: {
      quantity: "3 to 4",
      measurement: "each",
      ingredient: "green onions",
    },
  },
  {
    recipe: "Korean Bibimbap",
    source: "1/2 pound fresh lean beef, such as fillet mignon or flank steak",
    expected: {
      quantity: "1/2",
      measurement: "lb",
      ingredient: "fresh lean beef",
    },
  },
  {
    recipe: "Korean Bibimbap",
    source: "4 ounces fernbrake (gosari), fresh or soaked from 1/2 ounce dried gosari",
    expected: {
      quantity: "4",
      measurement: "oz",
      ingredient: "fernbrake",
    },
  },

  // --------------------------------------------------
  // RECIPE 12: Vietnamese Beef Pho
  // --------------------------------------------------
  {
    recipe: "Vietnamese Pho",
    source: "1 1/2 kg / 3 lb beef brisket",
    expected: {
      quantity: "1 1/2",
      measurement: "kg",
      ingredient: "beef brisket",
    },
  },
  {
    recipe: "Vietnamese Pho",
    source: "150g / 5oz ginger, sliced down the centre",
    expected: {
      quantity: "150",
      measurement: "g",
      ingredient: "ginger",
    },
  },
  {
    recipe: "Vietnamese Pho",
    source: "3.5 litres / 3.75 quarts water",
    expected: {
      quantity: "3.5",
      measurement: "L",
      ingredient: "water",
    },
  },
  {
    recipe: "Vietnamese Pho",
    source: "40 ml / 3 tbsp fish sauce",
    expected: {
      quantity: "40",
      measurement: "ml",
      ingredient: "fish sauce",
    },
  },
  {
    recipe: "Vietnamese Pho",
    source: "50g / 1.5 oz dried rice sticks or 120g fresh",
    expected: {
      quantity: "50",
      measurement: "g",
      ingredient: "dried rice sticks or 120g fresh",
    },
  },
  {
    recipe: "Vietnamese Pho",
    source: "Thai basil, 3-5 sprigs",
    expected: {
      quantity: "3-5",
      measurement: "sprigs",
      ingredient: "Thai basil",
    },
  },

  // --------------------------------------------------
  // RECIPE 13: Greek Moussaka
  // --------------------------------------------------
  {
    recipe: "Greek Moussaka",
    source: "2 zucchinis, medium",
    expected: {
      quantity: "2",
      measurement: "each",
      ingredient: "zucchinis",
    },
  },
  {
    recipe: "Greek Moussaka",
    source: "2 tablespoons olive oil, for sautéing",
    expected: {
      quantity: "2",
      measurement: "tbsp",
      ingredient: "olive oil",
    },
  },
  {
    recipe: "Greek Moussaka",
    source: "1 level teaspoon cinnamon",
    expected: {
      quantity: "1",
      measurement: "tsp",
      ingredient: "cinnamon",
    },
  },
  {
    recipe: "Greek Moussaka",
    source: "500 g ground beef",
    expected: {
      quantity: "500",
      measurement: "g",
      ingredient: "ground beef",
    },
  },
  {
    recipe: "Greek Moussaka",
    source: "1/2 bunch parsley",
    expected: {
      quantity: "1/2",
      measurement: "bunch",
      ingredient: "parsley",
    },
  },
  {
    recipe: "Greek Moussaka",
    source: "100 g parmesan cheese, grated",
    expected: {
      quantity: "100",
      measurement: "g",
      ingredient: "parmesan cheese",
    },
  },

  // --------------------------------------------------
  // RECIPE 14: North African Shakshuka
  // --------------------------------------------------
  {
    recipe: "North African Shakshuka",
    source: "3 tablespoons extra virgin olive oil",
    expected: {
      quantity: "3",
      measurement: "tbsp",
      ingredient: "extra virgin olive oil",
    },
  },
  {
    recipe: "North African Shakshuka",
    source: "1 large yellow onion, chopped",
    expected: {
      quantity: "1",
      measurement: "each",
      ingredient: "yellow onion",
    },
  },
  {
    recipe: "North African Shakshuka",
    source: "Pinch red pepper flakes, optional",
    expected: {
      quantity: "1",
      measurement: "pinch",
      ingredient: "red pepper flakes",
    },
  },
  {
    recipe: "North African Shakshuka",
    source: "6 medium tomatoes, chopped",
    expected: {
      quantity: "6",
      measurement: "each",
      ingredient: "tomatoes",
    },
  },
  {
    recipe: "North African Shakshuka",
    source: "1/4 cup chopped fresh parsley leaves",
    expected: {
      quantity: "1/4",
      measurement: "cup",
      ingredient: "fresh parsley leaves",
    },
  },
  {
    recipe: "North African Shakshuka",
    source: "Kosher salt and black pepper",
    expected: {
      quantity: "",
      measurement: "",
      ingredient: "Kosher salt and black pepper",
    },
  },

  // --------------------------------------------------
  // RECIPE 15: French Coq au Vin
  // --------------------------------------------------
  {
    recipe: "French Coq au Vin",
    source: "2 whole small chickens (about 3 pounds each), each chicken cut into 4 pieces",
    expected: {
      quantity: "2",
      measurement: "each",
      ingredient: "whole small chickens",
    },
  },
  {
    recipe: "French Coq au Vin",
    source: "1/4 pound slab bacon or salt pork, cut into sticks",
    expected: {
      quantity: "1/4",
      measurement: "lb",
      ingredient: "slab bacon or salt pork",
    },
  },
  {
    recipe: "French Coq au Vin",
    source: "8 ounces pearl onions",
    expected: {
      quantity: "8",
      measurement: "oz",
      ingredient: "pearl onions",
    },
  },
  {
    recipe: "French Coq au Vin",
    source: "8 ounces button or cremini mushrooms, quartered",
    expected: {
      quantity: "8",
      measurement: "oz",
      ingredient: "button or cremini mushrooms",
    },
  },
  {
    recipe: "French Coq au Vin",
    source: "2 cups gelatinous homemade chicken stock or low-sodium chicken broth",
    expected: {
      quantity: "2",
      measurement: "cups",
      ingredient: "gelatinous homemade chicken stock or low-sodium chicken broth",
    },
  },
  {
    recipe: "French Coq au Vin",
    source: "3 tablespoons cold unsalted butter, cubed",
    expected: {
      quantity: "3",
      measurement: "tbsp",
      ingredient: "cold unsalted butter",
    },
  },
];

let totalFields = 0;
let passedFields = 0;
let exactLines = 0;

const recipeStats = new Map<
  string,
  { lines: number; exact: number; fields: number; passedFields: number }
>();

for (let index = 0; index < cases.length; index += 1) {
  const test = cases[index];
  const parsed = parseGroceryIngredient(
    test.source,
    index
  );

  const actual: Expected = {
    quantity: parsed.quantity,
    measurement: parsed.measurement,
    ingredient: parsed.ingredient,
  };

  const fields: Array<keyof Expected> = [
    "quantity",
    "measurement",
    "ingredient",
  ];

  let linePassed = true;
  let linePassedFields = 0;

  for (const field of fields) {
    totalFields += 1;

    if (
      actual[field] ===
      test.expected[field]
    ) {
      passedFields += 1;
      linePassedFields += 1;
    } else {
      linePassed = false;
    }
  }

  if (linePassed) {
    exactLines += 1;
  }

  const stats =
    recipeStats.get(test.recipe) ?? {
      lines: 0,
      exact: 0,
      fields: 0,
      passedFields: 0,
    };

  stats.lines += 1;
  stats.fields += fields.length;
  stats.passedFields += linePassedFields;

  if (linePassed) {
    stats.exact += 1;
  }

  recipeStats.set(test.recipe, stats);

  console.log(
    `${linePassed ? "PASS" : "FAIL"} [${test.recipe}] ${test.source}`
  );

  if (!linePassed) {
    for (const field of fields) {
      if (
        actual[field] !==
        test.expected[field]
      ) {
        console.log(
          `  ${field}`
        );
        console.log(
          `    expected: "${test.expected[field]}"`
        );
        console.log(
          `    actual:   "${actual[field]}"`
        );
      }
    }

    console.log(
      `  original preserved: "${parsed.original}"`
    );

    if (parsed.preparation) {
      console.log(
        `  preparation: "${parsed.preparation}"`
      );
    }
  }
}

console.log("\n===== BY RECIPE =====");

for (const [recipe, stats] of recipeStats) {
  const accuracy =
    (stats.passedFields / stats.fields) *
    100;

  console.log(
    `${recipe}: ${stats.exact}/${stats.lines} exact lines | ${accuracy.toFixed(1)}% field accuracy`
  );
}

const fieldAccuracy =
  (passedFields / totalFields) * 100;

console.log("\n===== TOTAL =====");
console.log(
  `${exactLines}/${cases.length} exact ingredient lines`
);
console.log(
  `${passedFields}/${totalFields} fields correct`
);
console.log(
  `${fieldAccuracy.toFixed(1)}% field accuracy`
);

if (fieldAccuracy < 95) {
  process.exitCode = 1;
}


