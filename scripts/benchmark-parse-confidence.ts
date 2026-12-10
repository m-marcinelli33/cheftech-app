import { calculateParseConfidence } from "../lib/parse-confidence";

type TestCase = {
  name: string;
  hasRecipeSchema: boolean;
  ingredientCount: number;
  stepCount: number;
  expected: number;
};

const cases: TestCase[] = [
  {
    name: "No recipe schema",
    hasRecipeSchema: false,
    ingredientCount: 0,
    stepCount: 0,
    expected: 0,
  },
  {
    name: "No schema ignores apparent content",
    hasRecipeSchema: false,
    ingredientCount: 12,
    stepCount: 8,
    expected: 0,
  },
  {
    name: "Schema only",
    hasRecipeSchema: true,
    ingredientCount: 0,
    stepCount: 0,
    expected: 40,
  },
  {
    name: "Schema with partial ingredients",
    hasRecipeSchema: true,
    ingredientCount: 1,
    stepCount: 0,
    expected: 55,
  },
  {
    name: "Schema with full ingredients",
    hasRecipeSchema: true,
    ingredientCount: 5,
    stepCount: 0,
    expected: 70,
  },
  {
    name: "Schema with partial instructions",
    hasRecipeSchema: true,
    ingredientCount: 0,
    stepCount: 1,
    expected: 55,
  },
  {
    name: "Schema with full instructions",
    hasRecipeSchema: true,
    ingredientCount: 0,
    stepCount: 3,
    expected: 70,
  },
  {
    name: "Partial ingredients and partial instructions",
    hasRecipeSchema: true,
    ingredientCount: 4,
    stepCount: 2,
    expected: 70,
  },
  {
    name: "Full ingredients with partial instructions",
    hasRecipeSchema: true,
    ingredientCount: 5,
    stepCount: 2,
    expected: 85,
  },
  {
    name: "Partial ingredients with full instructions",
    hasRecipeSchema: true,
    ingredientCount: 4,
    stepCount: 3,
    expected: 85,
  },
  {
    name: "Complete structured extraction",
    hasRecipeSchema: true,
    ingredientCount: 5,
    stepCount: 3,
    expected: 100,
  },
  {
    name: "Large counts remain capped at 100",
    hasRecipeSchema: true,
    ingredientCount: 100,
    stepCount: 100,
    expected: 100,
  },
];

let passed = 0;

for (const test of cases) {
  const actual = calculateParseConfidence({
    hasRecipeSchema: test.hasRecipeSchema,
    ingredientCount: test.ingredientCount,
    stepCount: test.stepCount,
  });

  if (actual === test.expected) {
    passed += 1;
    console.log(
      `PASS ${test.name}: ${actual}%`
    );
  } else {
    console.log(
      `FAIL ${test.name}`
    );
    console.log(
      `  expected: ${test.expected}%`
    );
    console.log(
      `  actual:   ${actual}%`
    );
  }
}

console.log("");
console.log("===== TOTAL =====");
console.log(
  `${passed}/${cases.length} Parse Confidence cases passed`
);

if (passed !== cases.length) {
  process.exitCode = 1;
}
