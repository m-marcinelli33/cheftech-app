import {
  groceryParserCases,
} from "./grocery-parser-corpus";

import {
  resolveCanonicalIngredient,
} from "../lib/ingredient-canonicalization";

function sql(value: string) {
  return `'${value.replace(/'/g, "''")}'`;
}

const resolvedIngredients = new Map<
  string,
  {
    canonicalName: string;
    aliases: Set<string>;
  }
>();

const observations = groceryParserCases.map(
  (test) => {
    const resolution =
      resolveCanonicalIngredient(
        test.expected.ingredient
      );

    if (
      !resolution.unresolved &&
      resolution.normalizedCanonical
    ) {
      const existing =
        resolvedIngredients.get(
          resolution.normalizedCanonical
        );

      if (existing) {
        existing.aliases.add(
          test.expected.ingredient
        );
      } else {
        resolvedIngredients.set(
          resolution.normalizedCanonical,
          {
            canonicalName:
              resolution.canonicalIngredient,
            aliases: new Set([
              test.expected.ingredient,
            ]),
          }
        );
      }
    }

    return {
      rawPhrase: test.source,
      normalizedPhrase:
        test.expected.ingredient
          .normalize("NFKC")
          .toLowerCase()
          .replace(/[’']/g, "")
          .replace(
            /[^a-z0-9À-ÿ]+/gi,
            " "
          )
          .replace(/\s+/g, " ")
          .trim(),
      canonicalKey:
        resolution.unresolved
          ? null
          : resolution.normalizedCanonical,
      reviewStatus: "observed",
    };
  }
);

const lines: string[] = [];

lines.push("begin;");
lines.push("");

for (
  const [
    normalizedName,
    ingredient,
  ] of Array.from(
    resolvedIngredients.entries()
  ).sort((a, b) =>
    a[0].localeCompare(b[0])
  )
) {
  lines.push(
    [
      "insert into ingredients (",
      "  canonical_name,",
      "  normalized_name,",
      "  source_type,",
      "  source_reference,",
      "  trust_level",
      ") values (",
      `  ${sql(ingredient.canonicalName)},`,
      `  ${sql(normalizedName)},`,
      "  'parser-corpus',",
      "  'grocery-parser-corpus-v1',",
      "  'observed'",
      ")",
      "on conflict (normalized_name)",
      "do update set",
      "  canonical_name = excluded.canonical_name,",
      "  updated_at = now();",
      "",
    ].join("\n")
  );

  for (
    const alias of Array.from(
      ingredient.aliases
    ).sort()
  ) {
    const normalizedAlias = alias
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(
        /[^a-z0-9À-ÿ]+/gi,
        " "
      )
      .replace(/\s+/g, " ")
      .trim();

    lines.push(
      [
        "insert into ingredient_aliases (",
        "  ingredient_id,",
        "  alias,",
        "  normalized_alias,",
        "  alias_type,",
        "  confidence,",
        "  source_type,",
        "  source_reference,",
        "  trust_level",
        ")",
        "select",
        "  id,",
        `  ${sql(alias)},`,
        `  ${sql(normalizedAlias)},`,
        "  'parser-observation',",
        "  1.0000,",
        "  'parser-corpus',",
        "  'grocery-parser-corpus-v1',",
        "  'observed'",
        "from ingredients",
        `where normalized_name = ${sql(normalizedName)}`,
        "on conflict (normalized_alias, ingredient_id)",
        "do nothing;",
        "",
      ].join("\n")
    );
  }
}

for (const observation of observations) {
  const ingredientLookup =
    observation.canonicalKey
      ? [
          "(",
          "  select id",
          "  from ingredients",
          `  where normalized_name = ${sql(
            observation.canonicalKey
          )}`,
          ")",
        ].join("\n")
      : "null";

  lines.push(
    [
      "insert into ingredient_observations (",
      "  raw_phrase,",
      "  normalized_phrase,",
      "  ingredient_id,",
      "  occurrence_count,",
      "  review_status",
      ") values (",
      `  ${sql(observation.rawPhrase)},`,
      `  ${sql(
        observation.normalizedPhrase
      )},`,
      `  ${ingredientLookup},`,
      "  1,",
      `  ${sql(
        observation.reviewStatus
      )}`,
      ");",
      "",
    ].join("\n")
  );
}

lines.push("commit;");
lines.push("");

const output = lines.join("\n");

console.log(
  "===== CULINARY INDEX SQL PREVIEW ====="
);
console.log(
  `Canonical records: ${resolvedIngredients.size}`
);
console.log(
  `Observations: ${observations.length}`
);
console.log(
  `Unresolved observations: ${
    observations.filter(
      (item) => item.canonicalKey === null
    ).length
  }`
);
console.log("");
console.log(output);

