import fs from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";

type FoodRow = {
  fdc_id: string;
  data_type: string;
  description: string;
  food_category_id: string;
  publication_date: string;
};

type CategoryRow = {
  id: string;
  code: string;
  description: string;
};

type Lane =
  | "canonical-candidate"
  | "branded-reference"
  | "prepared-reference"
  | "review";

function findFile(
  root: string,
  filename: string
): string {
  const entries = fs.readdirSync(
    root,
    { withFileTypes: true }
  );

  for (const entry of entries) {
    const fullPath =
      path.join(root, entry.name);

    if (
      entry.isFile() &&
      entry.name === filename
    ) {
      return fullPath;
    }

    if (entry.isDirectory()) {
      const found = findFileSafe(
        fullPath,
        filename
      );

      if (found) {
        return found;
      }
    }
  }

  throw new Error(
    `${filename} was not found under ${root}`
  );
}

function findFileSafe(
  root: string,
  filename: string
): string | null {
  try {
    return findFile(root, filename);
  } catch {
    return null;
  }
}

function normalizeWhitespace(
  value: string
) {
  return value
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeKey(
  value: string
) {
  return normalizeWhitespace(
    value
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(
        /[^a-z0-9À-ÿ]+/gi,
        " "
      )
  );
}

const preparedCategoryIds =
  new Set([
    "3",
    "18",
    "21",
    "22",
    "23",
    "25",
  ]);

const likelyIngredientCategoryIds =
  new Set([
    "1",
    "2",
    "4",
    "5",
    "7",
    "9",
    "10",
    "11",
    "12",
    "13",
    "14",
    "15",
    "16",
    "17",
    "19",
    "20",
    "24",
  ]);

const brandPatterns = [
  /\binc\.?\b/i,
  /\bllc\b/i,
  /\bfoods?\b.*,/i,
  /\bcompany\b/i,
  /\bbrand\b/i,
  /\bpillsbury\b/i,
  /\bkraft\b/i,
  /\bgoya\b/i,
  /\bgamesa\b/i,
  /\bthomas'?s?\b/i,
  /\bready crust\b/i,
];

const preparedPatterns = [
  /\bcommercially prepared\b/i,
  /\bfast food\b/i,
  /\brestaurant\b/i,
  /\bready[- ]to[- ]eat\b/i,
  /\bready[- ]to[- ]heat\b/i,
  /\bmicrowaved\b/i,
  /\btoasted\b/i,
  /\bwith icing\b/i,
  /\bmeal\b/i,
  /\bentree\b/i,
  /\bdinner\b/i,
  /\bsandwich\b/i,
];

function classify(
  row: FoodRow
): {
  lane: Lane;
  reason: string;
} {
  const description =
    normalizeWhitespace(
      row.description
    );

  if (!description) {
    return {
      lane: "review",
      reason: "empty description",
    };
  }

  if (
    brandPatterns.some(
      (pattern) =>
        pattern.test(description)
    )
  ) {
    return {
      lane: "branded-reference",
      reason: "brand or manufacturer pattern",
    };
  }

  if (
    preparedCategoryIds.has(
      row.food_category_id
    ) ||
    preparedPatterns.some(
      (pattern) =>
        pattern.test(description)
    )
  ) {
    return {
      lane: "prepared-reference",
      reason: "prepared-food category or phrase",
    };
  }

  if (
    likelyIngredientCategoryIds.has(
      row.food_category_id
    )
  ) {
    return {
      lane: "canonical-candidate",
      reason: "ingredient-rich USDA category",
    };
  }

  return {
    lane: "review",
    reason: "unclassified category",
  };
}

const root =
  path.resolve(
    "data",
    "usda-sr-legacy"
  );

const foodPath =
  findFile(root, "food.csv");

const categoryPath =
  findFile(
    root,
    "food_category.csv"
  );

const foods = parse(
  fs.readFileSync(
    foodPath,
    "utf8"
  ),
  {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }
) as FoodRow[];

const categories = parse(
  fs.readFileSync(
    categoryPath,
    "utf8"
  ),
  {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }
) as CategoryRow[];

const categoryNames = new Map(
  categories.map(
    (category) => [
      category.id,
      category.description,
    ]
  )
);

const classified = foods.map(
  (food) => ({
    ...food,
    normalizedKey:
      normalizeKey(
        food.description
      ),
    category:
      categoryNames.get(
        food.food_category_id
      ) ?? "Unknown",
    ...classify(food),
  })
);

const laneOrder: Lane[] = [
  "canonical-candidate",
  "branded-reference",
  "prepared-reference",
  "review",
];

console.log(
  "===== USDA SR LEGACY CLASSIFICATION ====="
);
console.log(
  `Total records: ${classified.length}`
);

for (const lane of laneOrder) {
  const records =
    classified.filter(
      (item) => item.lane === lane
    );

  console.log(
    `${lane}: ${records.length}`
  );
}

const canonicalKeys =
  new Set(
    classified
      .filter(
        (item) =>
          item.lane ===
          "canonical-candidate"
      )
      .map(
        (item) =>
          item.normalizedKey
      )
      .filter(Boolean)
  );

console.log(
  `Unique canonical candidate keys: ${canonicalKeys.size}`
);

for (const lane of laneOrder) {
  console.log("");
  console.log(
    `===== SAMPLE ${lane.toUpperCase()} =====`
  );

  for (
    const item of classified
      .filter(
        (record) =>
          record.lane === lane
      )
      .slice(0, 30)
  ) {
    console.log(
      `${item.fdc_id} | ${item.category} | ${item.description}`
    );
    console.log(
      `  key: ${item.normalizedKey}`
    );
    console.log(
      `  reason: ${item.reason}`
    );
  }
}
