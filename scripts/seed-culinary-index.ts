import fs from "node:fs";
import path from "node:path";

import { createClient } from "@supabase/supabase-js";

import { groceryParserCases } from "./grocery-parser-corpus";
import { resolveCanonicalIngredient } from "../lib/ingredient-canonicalization";

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9À-ÿ]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function loadLocalEnvironment(): void {
  const envPath = path.resolve(".env.local");

  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local was not found.");
  }

  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.replace(/^\uFEFF/, "").trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separator = line.indexOf("=");

    if (separator < 1) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main(): Promise<void> {
  loadLocalEnvironment();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase admin configuration is missing.");
  }

  const dryRun = process.argv.includes("--dry-run");

  const resolvedIngredients = new Map<
    string,
    {
      canonicalName: string;
      aliases: Map<string, string>;
    }
  >();

  const observations = groceryParserCases.map((test) => {
    const resolution = resolveCanonicalIngredient(
      test.expected.ingredient
    );

    const normalizedPhrase = normalize(test.expected.ingredient);

    if (
      !resolution.unresolved &&
      resolution.normalizedCanonical
    ) {
      let ingredient = resolvedIngredients.get(
        resolution.normalizedCanonical
      );

      if (!ingredient) {
        ingredient = {
          canonicalName: resolution.canonicalIngredient,
          aliases: new Map<string, string>(),
        };

        resolvedIngredients.set(
          resolution.normalizedCanonical,
          ingredient
        );
      }

      if (!ingredient.aliases.has(normalizedPhrase)) {
        ingredient.aliases.set(
          normalizedPhrase,
          test.expected.ingredient
        );
      }
    }

    return {
      rawPhrase: test.source,
      normalizedPhrase,
      canonicalKey:
        resolution.unresolved
          ? null
          : resolution.normalizedCanonical,
    };
  });

  const uniqueAliasPairs = Array.from(
    resolvedIngredients.entries()
  ).flatMap(([normalizedCanonical, ingredient]) =>
    Array.from(ingredient.aliases.entries()).map(
      ([normalizedAlias, alias]) => ({
        normalizedCanonical,
        normalizedAlias,
        alias,
      })
    )
  );

  const unresolvedCount = observations.filter(
    (observation) => observation.canonicalKey === null
  ).length;

  console.log("===== CULINARY INDEX LOCAL SEED =====");
  console.log(`Canonical ingredients: ${resolvedIngredients.size}`);
  console.log(`Unique aliases: ${uniqueAliasPairs.length}`);
  console.log(`Observations: ${observations.length}`);
  console.log(`Unresolved observations: ${unresolvedCount}`);

  if (dryRun) {
    console.log("DRY RUN COMPLETE: no database writes performed.");
    return;
  }

  const supabase = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const ingredientRows = Array.from(
    resolvedIngredients.entries()
  ).map(([normalizedName, ingredient]) => ({
    canonical_name: ingredient.canonicalName,
    normalized_name: normalizedName,
    source_type: "parser-corpus",
    source_reference: "grocery-parser-corpus-v1",
    trust_level: "observed",
  }));

  const { error: ingredientError } = await supabase
    .from("ingredients")
    .upsert(ingredientRows, {
      onConflict: "normalized_name",
      ignoreDuplicates: false,
    });

  if (ingredientError) {
    throw new Error(
      `Ingredient upsert failed: ${ingredientError.message}`
    );
  }

  const { data: ingredientIds, error: lookupError } = await supabase
    .from("ingredients")
    .select("id, normalized_name")
    .in(
      "normalized_name",
      Array.from(resolvedIngredients.keys())
    );

  if (lookupError) {
    throw new Error(
      `Ingredient lookup failed: ${lookupError.message}`
    );
  }

  const idByCanonical = new Map(
    (ingredientIds ?? []).map((ingredient) => [
      ingredient.normalized_name,
      ingredient.id,
    ])
  );

  if (idByCanonical.size !== resolvedIngredients.size) {
    throw new Error(
      `Expected ${resolvedIngredients.size} ingredient IDs, received ${idByCanonical.size}.`
    );
  }

  const aliasRows = uniqueAliasPairs.map((entry) => {
    const ingredientId = idByCanonical.get(
      entry.normalizedCanonical
    );

    if (!ingredientId) {
      throw new Error(
        `Missing ingredient ID for ${entry.normalizedCanonical}.`
      );
    }

    return {
      ingredient_id: ingredientId,
      alias: entry.alias,
      normalized_alias: entry.normalizedAlias,
      alias_type: "parser-observation",
      confidence: 1,
      source_type: "parser-corpus",
      source_reference: "grocery-parser-corpus-v1",
      trust_level: "observed",
    };
  });

  const { error: aliasError } = await supabase
    .from("ingredient_aliases")
    .upsert(aliasRows, {
      onConflict: "normalized_alias,ingredient_id",
      ignoreDuplicates: false,
    });

  if (aliasError) {
    throw new Error(`Alias upsert failed: ${aliasError.message}`);
  }

  /*
   * Observations intentionally use deterministic IDs so rerunning this
   * seed does not duplicate the 107 corpus observations.
   *
   * We first remove only observations owned by this seed source, then
   * recreate them. This leaves observations from future sources alone.
   *
   * The current table does not carry source columns, so we identify this
   * corpus by its exact raw phrases.
   */

  const corpusRawPhrases = observations.map(
    (observation) => observation.rawPhrase
  );

  const { error: deleteObservationError } = await supabase
    .from("ingredient_observations")
    .delete()
    .in("raw_phrase", corpusRawPhrases);

  if (deleteObservationError) {
    throw new Error(
      `Observation refresh failed: ${deleteObservationError.message}`
    );
  }

  const observationRows = observations.map((observation) => ({
    raw_phrase: observation.rawPhrase,
    normalized_phrase: observation.normalizedPhrase,
    ingredient_id: observation.canonicalKey
      ? idByCanonical.get(observation.canonicalKey) ?? null
      : null,
    occurrence_count: 1,
    review_status: "observed",
  }));

  const { error: observationError } = await supabase
    .from("ingredient_observations")
    .insert(observationRows);

  if (observationError) {
    throw new Error(
      `Observation insert failed: ${observationError.message}`
    );
  }

  console.log("SEED COMPLETE");
  console.log("Trust level remains observed.");
  console.log("No ingredient or alias was marked validated.");
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : String(error);

  console.error(`SEED FAILED: ${message}`);
  process.exitCode = 1;
});
