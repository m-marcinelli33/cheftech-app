import {
  parseGroceryIngredient,
} from "../lib/grocery-ingredients";

import {
  groceryParserCases,
  type GroceryParserExpected,
} from "./grocery-parser-corpus";
let totalFields = 0;
let passedFields = 0;
let exactLines = 0;

const recipeStats = new Map<
  string,
  { lines: number; exact: number; fields: number; passedFields: number }
>();

for (let index = 0; index < groceryParserCases.length; index += 1) {
  const test = groceryParserCases[index];
  const parsed = parseGroceryIngredient(
    test.source,
    index
  );

  const actual: GroceryParserExpected = {
    quantity: parsed.quantity,
    measurement: parsed.measurement,
    ingredient: parsed.ingredient,
  };

  const fields: Array<keyof GroceryParserExpected> = [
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
  `${exactLines}/${groceryParserCases.length} exact ingredient lines`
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





