export type GroceryIngredient = {
  id: string;
  selected: boolean;
  quantity: string;
  measurement: string;
  ingredient: string;
  category: string;
  original: string;
  preparation: string;
  parseWarnings: string[];
};

export const groceryCategories = [
  "Produce",
  "Bakery",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Pantry",
  "Frozen",
  "Beverages",
  "Household",
  "Other",
] as const;

const unitAliases: Record<string, string> = {
  teaspoon: "tsp",
  teaspoons: "tsp",
  tsp: "tsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  tbsp: "tbsp",
  "fluid ounce": "fl oz",
  "fluid ounces": "fl oz",
  "fl oz": "fl oz",
  cup: "cup",
  cups: "cups",
  pint: "pint",
  pints: "pints",
  quart: "quart",
  quarts: "quarts",
  gallon: "gallon",
  gallons: "gallons",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",
  ml: "ml",
  liter: "L",
  liters: "L",
  litre: "L",
  litres: "L",
  ounce: "oz",
  ounces: "oz",
  oz: "oz",
  pound: "lb",
  pounds: "lb",
  lbs: "lb",
  lb: "lb",
  gram: "g",
  grams: "g",
  g: "g",
  kilogram: "kg",
  kilograms: "kg",
  kg: "kg",
  clove: "clove",
  cloves: "cloves",
  bunch: "bunch",
  bunches: "bunches",
  head: "head",
  heads: "heads",
  can: "can",
  cans: "cans",
  jar: "jar",
  jars: "jars",
  package: "package",
  packages: "packages",
  packet: "packet",
  packets: "packets",
  box: "box",
  boxes: "boxes",
  bag: "bag",
  bags: "bags",
  bottle: "bottle",
  bottles: "bottles",
  slice: "slice",
  slices: "slices",
  loaf: "loaf",
  loaves: "loaves",
  stick: "stick",
  sticks: "sticks",
  sprig: "sprig",
  sprigs: "sprigs",
  stalk: "stalk",
  stalks: "stalks",
  piece: "piece",
  pieces: "pieces",
  dozen: "dozen",
  pinch: "pinch",
  pinches: "pinches",
  inch: "inch",
  inches: "inches",
};

const unitPattern = Object.keys(unitAliases)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp)
  .join("|");

const produceTerms = [
  "apple",
  "artichoke",
  "asparagus",
  "avocado",
  "basil",
  "beet",
  "bell pepper",
  "broccoli",
  "cabbage",
  "carrot",
  "cauliflower",
  "celery",
  "chard",
  "chile",
  "chili",
  "cilantro",
  "cucumber",
  "dill",
  "eggplant",
  "fennel",
  "garlic",
  "ginger",
  "grape",
  "green bean",
  "herb",
  "jalapeño",
  "kale",
  "leek",
  "lemon",
  "lettuce",
  "lime",
  "mushroom",
  "onion",
  "orange",
  "oregano",
  "parsley",
  "peach",
  "pear",
  "potato",
  "rosemary",
  "sage",
  "scallion",
  "shallot",
  "spinach",
  "squash",
  "thyme",
  "tomato",
  "zucchini",
];

const dairyTerms = [
  "butter",
  "cheese",
  "cream",
  "crème",
  "egg",
  "half-and-half",
  "mascarpone",
  "milk",
  "mozzarella",
  "parmesan",
  "pecorino",
  "ricotta",
  "sour cream",
  "yogurt",
];

const meatTerms = [
  "anchovy",
  "bacon",
  "beef",
  "chicken",
  "chorizo",
  "cod",
  "crab",
  "fish",
  "guanciale",
  "ham",
  "lamb",
  "pancetta",
  "pork",
  "prosciutto",
  "salmon",
  "sausage",
  "scallop",
  "shrimp",
  "steak",
  "turkey",
  "tuna",
  "veal",
];

const bakeryTerms = [
  "bagel",
  "baguette",
  "bread",
  "bun",
  "ciabatta",
  "croissant",
  "pita",
  "roll",
  "tortilla",
];

const frozenTerms = [
  "frozen",
  "ice cream",
  "sorbet",
];

const beverageTerms = [
  "beer",
  "club soda",
  "coffee",
  "juice",
  "seltzer",
  "soda",
  "sparkling water",
  "tea",
  "wine",
];

const preparationStarters = [
  "divided",
  "finely chopped",
  "finely diced",
  "finely grated",
  "freshly ground",
  "grated",
  "minced",
  "peeled",
  "plus extra",
  "plus more",
  "room temperature",
  "roughly chopped",
  "ribs and stems removed",
  "sifted",
  "sliced",
  "softened",
  "to serve",
  "for sprinkling",
  "blanched",
  "chopped",
  "cubed",
  "cut into",
  "drained",
  "finely minced",
  "grated",
  "quartered",
  "rinsed",
  "squeezed dry",
  "torn",
  "washed",
];

function escapeRegExp(value: string) {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

function containsTerm(
  value: string,
  terms: string[]
) {
  return terms.some((term) =>
    value.includes(term)
  );
}

function normalizeWhitespace(value: string) {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeFractions(value: string) {
  return value
    .replace(/(\d)¼/g, "$1 1/4")
    .replace(/(\d)½/g, "$1 1/2")
    .replace(/(\d)¾/g, "$1 3/4")
    .replace(/(\d)⅓/g, "$1 1/3")
    .replace(/(\d)⅔/g, "$1 2/3")
    .replace(/(\d)⅛/g, "$1 1/8")
    .replace(/(\d)⅜/g, "$1 3/8")
    .replace(/(\d)⅝/g, "$1 5/8")
    .replace(/(\d)⅞/g, "$1 7/8")
    .replace(/¼/g, "1/4")
    .replace(/½/g, "1/2")
    .replace(/¾/g, "3/4")
    .replace(/⅓/g, "1/3")
    .replace(/⅔/g, "2/3")
    .replace(/⅛/g, "1/8")
    .replace(/⅜/g, "3/8")
    .replace(/⅝/g, "5/8")
    .replace(/⅞/g, "7/8");
}

function normalizeUnit(value: string) {
  const clean = value
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const normalizedLongUnits: Record<string, string> = {
    ounce: "oz",
    ounces: "oz",
    pound: "lb",
    pounds: "lb",
    gram: "g",
    grams: "g",
    kilogram: "kg",
    kilograms: "kg",
    milliliter: "ml",
    milliliters: "ml",
    liter: "L",
    liters: "L",
    litre: "L",
    litres: "L",
    "fluid ounce": "fl oz",
    "fluid ounces": "fl oz",
  };

  return (
    unitAliases[clean] ??
    normalizedLongUnits[clean] ??
    value.trim()
  );
}

function splitPreparation(value: string) {
  const commaIndex = value.indexOf(",");

  if (commaIndex < 0) {
    return {
      ingredient: value.trim(),
      preparation: "",
    };
  }

  const before = value
    .slice(0, commaIndex)
    .trim();

  const after = value
    .slice(commaIndex + 1)
    .trim();

  const lowerAfter = after.toLowerCase();

  if (
    /^(small|medium|large)$/i.test(after) ||
    preparationStarters.some(
      (starter) =>
        lowerAfter.startsWith(starter)
    )
  ) {
    return {
      ingredient: before,
      preparation: after,
    };
  }

  return {
    ingredient: value.trim(),
    preparation: "",
  };
}

function cleanIngredient(value: string) {
  return normalizeWhitespace(
    value
      .replace(/^[,;:\s-]+/, "")
      .replace(/^of\s+/i, "")
      .replace(/\s+[.;]$/, "")
  );
}

export function suggestGroceryCategory(
  ingredient: string
): string {
  const lower = ingredient.toLowerCase();

  if (containsTerm(lower, frozenTerms)) {
    return "Frozen";
  }

  if (containsTerm(lower, produceTerms)) {
    return "Produce";
  }

  if (containsTerm(lower, meatTerms)) {
    return "Meat & Seafood";
  }

  if (containsTerm(lower, dairyTerms)) {
    return "Dairy & Eggs";
  }

  if (containsTerm(lower, bakeryTerms)) {
    return "Bakery";
  }

  if (containsTerm(lower, beverageTerms)) {
    return "Beverages";
  }

  return "Pantry";
}

function removeMetricEquivalent(
  value: string
) {
  return value
    .replace(
      /^\(\s*\d+(?:\.\d+)?\s*(?:g|kg|ml|l|oz|lb)(?:\s+to\s+\d+(?:\.\d+)?\s*(?:g|kg|ml|l|oz|lb))?\s*\)\s*/i,
      ""
    )
    .trim();
}

function removeShoppingAnnotations(
  value: string
) {
  return normalizeWhitespace(
    value
      // Convert ingredient alternatives such as
      // vegetable (or chicken) broth.
      .replace(
        /\s*\(\s*or\s+([^)]+)\)/gi,
        " or $1"
      )

      // Remove explanatory aliases, examples, weights,
      // metric/count notes, and parenthetical preparation.
      .replace(
        /\s*\((?:[^)]*(?:preferred|optional|if desired|at room temperature|not over|each|w\/o shell|from a|details below|Japanese soup stock|Japanese parsley|dried mango powder|gosari|pepitas|like\s+)[^)]*|\s*\d+(?:\.\d+)?\s*(?:g|kg|ml|l|oz|lb)\s*(?:,\s*\d+(?:\.\d+)?\s*(?:g|kg|ml|l|oz|lb))?\s*(?:;\s*[^)]*)?)\)/gi,
        ""
      )

      // Remove remaining simple aliases immediately after a
      // single ingredient word, while preserving alternatives.
      .replace(
        /^([A-Za-zÀ-ÿ-]+)\s+\([A-Za-zÀ-ÿ\s-]+\)(?=\s|$)/,
        "$1"
      )

      .replace(
        /\s*,\s*(?:optional|if desired)\s*$/i,
        ""
      )

      .replace(
        /\s+for sprinkling on the pan$/i,
        ""
      )
  );
}

function splitGroceryPreparation(
  value: string
) {
  const preparationPattern =
    /,\s*(finely grated|finely chopped|finely diced|finely minced|roughly chopped|chopped|cubed|quartered|grated|peeled|sliced|torn|washed and drained|drained and rinsed|drained|rinsed twice in cold water and drained|blanched, rinsed and squeezed dry|blanched and washed with the excess water squeezed out by hand|cut into [^,]+|each chicken cut into [^,]+|for marinating [^,]+|for sautéing|for sauteing|such as [^,]+(?: or [^,]+)?|fresh or soaked from .+|from .+)$/i;

  const match =
    value.match(preparationPattern);

  if (!match || match.index === undefined) {
    return {
      ingredient: value.trim(),
      preparation: "",
    };
  }

  return {
    ingredient: value
      .slice(0, match.index)
      .trim(),
    preparation: match[1].trim(),
  };
}

function shouldDefaultToEach(
  quantity: string,
  measurement: string,
  ingredient: string
) {
  if (!quantity || measurement) {
    return false;
  }

  const lower =
    ingredient.toLowerCase();

  const nonCountPatterns = [
    /\bwater\b/,
    /\boil\b/,
    /\bsalt\b/,
    /\bpepper\b/,
    /\bflour\b/,
    /\bsugar\b/,
    /\brice\b/,
    /\bstock\b/,
    /\bbroth\b/,
  ];

  return !nonCountPatterns.some(
    (pattern) => pattern.test(lower)
  );
}
function splitTrailingSourceDetail(
  value: string
) {
  const match = value.match(
    /^(.*?),\s*(from\s+.+)$/i
  );

  if (!match) {
    return {
      ingredient: value.trim(),
      preparation: "",
    };
  }

  return {
    ingredient: match[1].trim(),
    preparation: match[2].trim(),
  };
}
export function parseGroceryIngredient(
  original: string,
  index: number
): GroceryIngredient {
  const parseWarnings: string[] = [];

  let remainder = normalizeWhitespace(
    normalizeFractions(original)
  );

  let quantity = "";
  let measurement = "";
  let preparation = "";

  const leadingPinchMatch =
    remainder.match(
      /^pinch\s+(.+)$/i
    );

  if (leadingPinchMatch) {
    const pinchName =
      removeShoppingAnnotations(
        leadingPinchMatch[1]
      );

    return {
      id: `grocery-${index}`,
      selected: true,
      quantity: "1",
      measurement: "pinch",
      ingredient:
        cleanIngredient(pinchName),
      category:
        suggestGroceryCategory(
          pinchName
        ),
      original,
      preparation: "",
      parseWarnings: [],
    };
  }

  const leadingQualifierMatch =
    remainder.match(
      /^(rounded|heaping|scant|level|about|approximately)\s+/i
    );

  if (leadingQualifierMatch) {
    preparation =
      leadingQualifierMatch[1]
        .toLowerCase();

    remainder = remainder
      .slice(
        leadingQualifierMatch[0].length
      )
      .trim();
  }

  const zestMatch = remainder.match(
    /^zest\s+of\s+(\d+(?:\s+\d+\/\d+|\/\d+)?)\s+(.+)$/i
  );

  if (zestMatch) {
    const zestQuantity =
      normalizeWhitespace(
        zestMatch[1]
      );

    const zestIngredient =
      cleanIngredient(
        zestMatch[2]
      );

    return {
      id: `grocery-${index}`,
      selected: true,
      quantity: zestQuantity,
      measurement: "each",
      ingredient: zestIngredient,
      category:
        suggestGroceryCategory(
          zestIngredient
        ),
      original,
      preparation: "zest only",
      parseWarnings: [],
    };
  }

  const trailingQuantityMatch = remainder.match(
    /^(.*?),\s*(\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?)?)\s+([A-Za-z][A-Za-z.\s-]*)\s*$/i
  );

  if (trailingQuantityMatch) {
    const trailingUnit = normalizeWhitespace(
      trailingQuantityMatch[3]
    )
      .replace(/\.$/, "")
      .toLowerCase();

    if (unitAliases[trailingUnit]) {
      quantity = normalizeWhitespace(
        trailingQuantityMatch[2]
      ).replace(/\s*[–]\s*/g, "-");

      measurement = normalizeUnit(
        trailingUnit
      );

      remainder = trailingQuantityMatch[1].trim();
    }
  }

  const quantityMatch = quantity
    ? null
    : remainder.match(
        /^(\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?(?:(?:\s*[-–]\s*|\s+to\s+)\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?)?)\s*/i
      );

  if (quantityMatch) {
    quantity = normalizeWhitespace(
      quantityMatch[1]
    ).replace(
      /\s+to\s+/i,
      " to "
    );

    remainder = remainder
      .slice(quantityMatch[0].length)
      .trim();
  }

  const containerPackageMatch =
    quantity && !measurement
      ? remainder.match(
          /^(can|cans|jar|jars|bottle|bottles|box|boxes|bag|bags|package|packages|packet|packets|carton|cartons)\s*\(\s*(\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?)\s*(fluid[\s-]*ounces?|fl\.?\s*oz|ounces?|ounce|oz|pounds?|pound|lbs?|lb|grams?|gram|g|kilograms?|kilogram|kg|milliliters?|milliliter|ml|liters?|liter|litres?|litre|l)\s*(?:\/\s*\d+(?:\.\d+)?\s*(?:fluid[\s-]*ounces?|fl\.?\s*oz|ounces?|ounce|oz|pounds?|pound|lbs?|lb|grams?|gram|g|kilograms?|kilogram|kg|milliliters?|milliliter|ml|liters?|liter|litres?|litre|l))?\s+each\s*\)\s*(?:of\s+)?/i
        )
      : null;

  const parenthesizedPackageMatch =
    remainder.match(
      /^\(\s*(\d+(?:\s+\d+\/\d+|\/\d+)?)[-–\s]*(fluid[\s-]*ounces?|fl\.?\s*oz|ounces?|ounce|oz|pounds?|pound|lbs?|lb|grams?|gram|g|kilograms?|kilogram|kg|milliliters?|milliliter|ml|liters?|liter|litres?|litre|l)\s*\)\s*(packet|packets|package|packages|can|cans|jar|jars|bottle|bottles|box|boxes|bag|bags|carton|cartons|piece|pieces)\s+(?:of\s+)?/i
    );

  const xPackageMatch = remainder.match(
    /^x\s*(\d+(?:\.\d+)?)\s*(g|kg|oz|lb|ml|l)\s+(piece|pieces|can|cans|jar|jars|bottle|bottles|box|boxes|bag|bags|package|packages|packet|packets)\s+(?:of\s+)?/i
  );

  const sizedMeasurementMatch = remainder.match(
    /^(\d+(?:\.\d+)?)\s*[-–]?\s*(fluid[\s-]*ounces?|fl\.?\s*oz|ounces?|ounce|oz|pounds?|pound|lbs?|lb|grams?|gram|g|kilograms?|kilogram|kg|milliliters?|milliliter|ml|liters?|liter|litres?|litre|l)\b\.?\s*/i
  );

  if (containerPackageMatch) {
    const container =
      containerPackageMatch[1].toLowerCase();

    const packageAmount =
      containerPackageMatch[2];

    const packageUnit =
      normalizeUnit(
        containerPackageMatch[3].replace(/\./g, "")
      );

    measurement =
      `${packageAmount} ${packageUnit} ${container}`;

    remainder = remainder
      .slice(containerPackageMatch[0].length)
      .trim();
  } else if (parenthesizedPackageMatch) {
    const packageAmount =
      parenthesizedPackageMatch[1];

    const packageUnit =
      normalizeUnit(
        parenthesizedPackageMatch[2]
          .replace(/\./g, "")
      );

    const packageType =
      parenthesizedPackageMatch[3]
        .toLowerCase();

    measurement =
      `${packageAmount} ${packageUnit} ${packageType}`;

    remainder = remainder
      .slice(
        parenthesizedPackageMatch[0].length
      )
      .trim();
  } else if (xPackageMatch) {
    const amount =
      xPackageMatch[1];

    const unit =
      normalizeUnit(
        xPackageMatch[2]
      );

    const container =
      xPackageMatch[3]
        .toLowerCase();

    measurement =
      `${amount} ${unit} ${container}`;

    remainder = remainder
      .slice(
        xPackageMatch[0].length
      )
      .trim();
  } else if (sizedMeasurementMatch) {
    const amount =
      sizedMeasurementMatch[1];

    const unit =
      normalizeUnit(
        sizedMeasurementMatch[2]
          .replace(/\./g, "")
      );

    remainder = remainder
      .slice(
        sizedMeasurementMatch[0].length
      )
      .trim();

    const containerMatch =
      remainder.match(
        /^(can|cans|jar|jars|bottle|bottles|box|boxes|bag|bags|package|packages|packet|packets|carton|cartons|piece|pieces)\b\s*(?:of\s+)?/i
      );

    if (containerMatch) {
      measurement =
        `${amount} ${unit} ${containerMatch[1].toLowerCase()}`;

      remainder = remainder
        .slice(
          containerMatch[0].length
        )
        .trim();
    } else {
      measurement =
        `${amount} ${unit} each`;
    }
  } else {
    const normalUnitMatch =
      remainder.match(
        new RegExp(
          `^(${unitPattern})\\.?\\b\\s*`,
          "i"
        )
      );

    if (normalUnitMatch) {
      measurement =
        normalizeUnit(
          normalUnitMatch[1]
        );

      remainder = remainder
        .slice(
          normalUnitMatch[0].length
        )
        .trim();
    } else {
      const sizeWordMatch =
        remainder.match(
          /^(large|medium|small)\b\s*/i
        );

      if (
        sizeWordMatch &&
        quantity
      ) {
        measurement = "each";
        preparation =
          sizeWordMatch[1]
            .toLowerCase();

        remainder = remainder
          .slice(
            sizeWordMatch[0].length
          )
          .trim();
      }
    }
  }
  remainder = remainder
    .replace(/^\.\s*/, "")
    .trim();

  const postQuantityQualifierMatch =
    remainder.match(
      /^(rounded|heaping|scant|level|about|approximately)\s+(?=teaspoons?|tsp|tablespoons?|tbsp|cups?|pints?|quarts?|gallons?|milliliters?|millilitres?|ml|liters?|litres?|ounces?|oz|pounds?|lbs?|lb|grams?|g|kilograms?|kg)\b/i
    );

  if (postQuantityQualifierMatch) {
    preparation = [
      preparation,
      postQuantityQualifierMatch[1].toLowerCase(),
    ]
      .filter(Boolean)
      .join(", ");

    remainder = remainder
      .slice(postQuantityQualifierMatch[0].length)
      .trim();
  }

  const postQualifierUnitMatch =
    remainder.match(
      new RegExp(
        `^(${unitPattern})\\.?\\b\\s*`,
        "i"
      )
    );

  if (
    postQualifierUnitMatch &&
    !measurement
  ) {
    measurement =
      normalizeUnit(
        postQualifierUnitMatch[1]
      );

    remainder = remainder
      .slice(postQualifierUnitMatch[0].length)
      .trim();
  }

  remainder = remainder
    .replace(
      new RegExp(
        `^\\/\\s*\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+|\\/\\d+)?\\s*(?:${unitPattern})\\.?\\b\\s*`,
        "i"
      ),
      ""
    )
    .trim();

  remainder =
    removeMetricEquivalent(
      remainder
    );

  const prefixPreparationMatch =
    remainder.match(
      /^(freshly ground|freshly cracked|finely grated|finely chopped|finely diced|finely minced|roughly chopped|chopped|minced|peeled|softened|sifted|sliced)\s+/i
    );

  if (prefixPreparationMatch) {
    preparation = [
      preparation,
      prefixPreparationMatch[1]
        .toLowerCase(),
    ]
      .filter(Boolean)
      .join(", ");

    remainder = remainder
      .slice(
        prefixPreparationMatch[0].length
      )
      .trim();
  }

  const toTasteMatch =
    remainder.match(
      /\s+(to taste)\s*$/i
    );

  if (toTasteMatch) {
    preparation = [
      preparation,
      toTasteMatch[1]
        .toLowerCase(),
    ]
      .filter(Boolean)
      .join(", ");

    remainder = remainder
      .slice(
        0,
        toTasteMatch.index
      )
      .trim();
  }

  remainder =
    removeShoppingAnnotations(
      remainder
    );

  const groceryPreparation =
    splitGroceryPreparation(
      remainder
    );

  remainder =
    groceryPreparation.ingredient;

  preparation = [
    preparation,
    groceryPreparation.preparation,
  ]
    .filter(Boolean)
    .join(", ");

  const sourceDetail =
    splitTrailingSourceDetail(
      remainder
    );

  const separated =
    splitPreparation(
      sourceDetail.ingredient
    );

  const ingredient =
    cleanIngredient(
      separated.ingredient
    );

  preparation = [
    preparation,
    sourceDetail.preparation,
    separated.preparation,
  ]
    .filter(Boolean)
    .join(", ");

  if (!ingredient) {
    parseWarnings.push(
      "Ingredient name was not identified."
    );
  }

  if (
    shouldDefaultToEach(
      quantity,
      measurement,
      ingredient
    )
  ) {
    measurement = "each";
  }

  if (!quantity) {
    parseWarnings.push(
      "No quantity supplied by source."
    );
  }

  return {
    id: `grocery-${index}`,
    selected: true,
    quantity,
    measurement,
    ingredient:
      ingredient || original.trim(),
    category:
      suggestGroceryCategory(
        ingredient || original
      ),
    original,
    preparation,
    parseWarnings,
  };
}









