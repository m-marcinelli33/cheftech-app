import {
  groceryParserCases,
} from "./grocery-parser-corpus";

import {
  resolveCanonicalIngredient,
} from "../lib/ingredient-canonicalization";

const resolutions =
  groceryParserCases.map((test) => ({
    recipe: test.recipe,
    source: test.source,
    parsedIngredient:
      test.expected.ingredient,
    resolution:
      resolveCanonicalIngredient(
        test.expected.ingredient
      ),
  }));

const resolved =
  resolutions.filter(
    (item) => !item.resolution.unresolved
  );

const unresolved =
  resolutions.filter(
    (item) => item.resolution.unresolved
  );

const canonicalNames = new Set(
  resolved
    .map(
      (item) =>
        item.resolution.normalizedCanonical
    )
    .filter(Boolean)
);

console.log(
  "===== CANONICAL INGREDIENT DRY RUN ====="
);
console.log(
  `Corpus lines: ${resolutions.length}`
);
console.log(
  `Safely resolved: ${resolved.length}`
);
console.log(
  `Needs review: ${unresolved.length}`
);
console.log(
  `Resolved canonical keys: ${canonicalNames.size}`
);

console.log("");
console.log("===== NEEDS REVIEW =====");

for (const item of unresolved) {
  console.log(
    `[${item.recipe}] ${item.parsedIngredient}`
  );
  console.log(
    `  proposed: ${item.resolution.canonicalIngredient}`
  );

  if (
    item.resolution.alternatives.length > 0
  ) {
    console.log(
      `  alternatives: ${item.resolution.alternatives.join(
        " | "
      )}`
    );
  }

  for (
    const issue of item.resolution.issues
  ) {
    console.log(`  issue: ${issue}`);
  }
}

console.log("");
console.log("===== SAMPLE RESOLVED =====");

for (const item of resolved.slice(0, 30)) {
  console.log(
    `${item.parsedIngredient} -> ${item.resolution.canonicalIngredient}`
  );
}
