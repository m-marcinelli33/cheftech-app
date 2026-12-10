import fs from "node:fs";
import path from "node:path";

import { createClient } from "@supabase/supabase-js";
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

type IngredientRow = {
  id: string;
  canonical_name: string;
  normalized_name: string;
};

type AliasRow = {
  ingredient_id: string;
  normalized_alias: string;
};

type Lane =
  | "canonical-candidate"
  | "alias-candidate"
  | "prepared-reference"
  | "branded-reference"
  | "review"
  | "rejected";

type ExternalRecord = {
  source_name: string;
  external_id: string;
  original_description: string;
  normalized_description: string;
  external_category_id: string | null;
  external_category_name: string | null;
  data_type: string | null;
  publication_date: string | null;
  classification_lane: Lane;
  ingredient_id: string | null;
  canonical_candidate: string | null;
  normalized_canonical_candidate: string | null;
  forms: string[];
  qualifiers: string[];
  preparation_states: string[];
  cooking_methods: string[];
  confidence: number;
  source_metadata: Record<string, unknown>;
  review_status: "unreviewed" | "auto-linked";
};

const SOURCE_NAME = "USDA FoodData Central SR Legacy";
const DEFAULT_BATCH_SIZE = 250;
const PAGE_SIZE = 1000;

function loadLocalEnvironment(): void {
  const envPath = path.resolve(".env.local");

  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local was not found.");
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.replace(/^\uFEFF/, "").trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex < 1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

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

function findFile(root: string, filename: string): string {
  const entries = fs.readdirSync(root, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(root, entry.name);

    if (entry.isFile() && entry.name === filename) {
      return fullPath;
    }

    if (entry.isDirectory()) {
      const found = findFileSafe(fullPath, filename);

      if (found) {
        return found;
      }
    }
  }

  throw new Error(`${filename} was not found under ${root}`);
}

function findFileSafe(root: string, filename: string): string | null {
  try {
    return findFile(root, filename);
  } catch {
    return null;
  }
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeKey(value: string): string {
  return normalizeWhitespace(
    value
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9À-ÿ]+/gi, " ")
  );
}

function nullable(value: string | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

const preparedCategoryIds = new Set([
  "3",
  "18",
  "21",
  "22",
  "23",
  "25",
]);

const likelyIngredientCategoryIds = new Set([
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

function classify(row: FoodRow): {
  lane: Lane;
  reason: string;
} {
  const description = normalizeWhitespace(row.description);

  if (!description) {
    return {
      lane: "review",
      reason: "empty description",
    };
  }

  if (brandPatterns.some((pattern) => pattern.test(description))) {
    return {
      lane: "branded-reference",
      reason: "brand or manufacturer pattern",
    };
  }

  if (
    preparedCategoryIds.has(row.food_category_id) ||
    preparedPatterns.some((pattern) => pattern.test(description))
  ) {
    return {
      lane: "prepared-reference",
      reason: "prepared-food category or phrase",
    };
  }

  if (likelyIngredientCategoryIds.has(row.food_category_id)) {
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

function getBatchSize(): number {
  const batchArgument = process.argv.find((argument) =>
    argument.startsWith("--batch-size=")
  );

  if (!batchArgument) {
    return DEFAULT_BATCH_SIZE;
  }

  const parsed = Number(batchArgument.split("=")[1]);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
    throw new Error("--batch-size must be an integer from 1 through 1000.");
  }

  return parsed;
}

async function fetchAll<T>(
  fetchPage: (
    from: number,
    to: number
  ) => Promise<{
    data: T[] | null;
    error: { message: string } | null;
  }>
): Promise<T[]> {
  const records: T[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await fetchPage(from, to);

    if (error) {
      throw new Error(error.message);
    }

    const page = data ?? [];
    records.push(...page);

    if (page.length < PAGE_SIZE) {
      return records;
    }
  }
}

async function main(): Promise<void> {
  loadLocalEnvironment();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const adminKey =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing from .env.local.");
  }

  if (!adminKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY is missing."
    );
  }

  const dryRun = process.argv.includes("--dry-run");
  const batchSize = getBatchSize();

  const supabase = createClient(supabaseUrl, adminKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const root = path.resolve("data", "usda-sr-legacy");
  const foodPath = findFile(root, "food.csv");
  const categoryPath = findFile(root, "food_category.csv");

  const foods = parse(fs.readFileSync(foodPath, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }) as FoodRow[];

  const categories = parse(fs.readFileSync(categoryPath, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }) as CategoryRow[];

  const categoryNames = new Map(
    categories.map((category) => [
      category.id,
      normalizeWhitespace(category.description),
    ])
  );

  const ingredients = await fetchAll<IngredientRow>(async (from, to) =>
    supabase
      .from("ingredients")
      .select("id, canonical_name, normalized_name")
      .range(from, to)
  );

  const aliases = await fetchAll<AliasRow>(async (from, to) =>
    supabase
      .from("ingredient_aliases")
      .select("ingredient_id, normalized_alias")
      .range(from, to)
  );

  const canonicalByNormalizedName = new Map(
    ingredients
      .filter((ingredient) => ingredient.normalized_name)
      .map((ingredient) => [ingredient.normalized_name, ingredient])
  );

  const ingredientById = new Map(
    ingredients.map((ingredient) => [ingredient.id, ingredient])
  );

  const ingredientIdByAlias = new Map(
    aliases
      .filter((alias) => alias.normalized_alias)
      .map((alias) => [alias.normalized_alias, alias.ingredient_id])
  );

  let canonicalMatches = 0;
  let aliasMatches = 0;
  let unresolved = 0;

  const records: ExternalRecord[] = foods.map((food) => {
    const description = normalizeWhitespace(food.description);
    const normalizedDescription = normalizeKey(description);
    const classification = classify(food);

    const canonicalMatch =
      canonicalByNormalizedName.get(normalizedDescription) ?? null;

    const aliasIngredientId =
      canonicalMatch === null
        ? ingredientIdByAlias.get(normalizedDescription) ?? null
        : null;

    const aliasIngredient =
      aliasIngredientId === null
        ? null
        : ingredientById.get(aliasIngredientId) ?? null;

    const linkedIngredient = canonicalMatch ?? aliasIngredient;
    const matchType = canonicalMatch
      ? "exact-canonical"
      : aliasIngredient
        ? "exact-alias"
        : null;

    if (matchType === "exact-canonical") {
      canonicalMatches += 1;
    } else if (matchType === "exact-alias") {
      aliasMatches += 1;
    } else {
      unresolved += 1;
    }

    return {
      source_name: SOURCE_NAME,
      external_id: food.fdc_id,
      original_description: description,
      normalized_description: normalizedDescription,
      external_category_id: nullable(food.food_category_id),
      external_category_name:
        categoryNames.get(food.food_category_id) ?? null,
      data_type: nullable(food.data_type),
      publication_date: nullable(food.publication_date),
      classification_lane: classification.lane,
      ingredient_id: linkedIngredient?.id ?? null,
      canonical_candidate: linkedIngredient?.canonical_name ?? null,
      normalized_canonical_candidate:
        linkedIngredient?.normalized_name ?? null,
      forms: [],
      qualifiers: [],
      preparation_states: [],
      cooking_methods: [],
      confidence: linkedIngredient ? 1 : 0,
      source_metadata: {
        dataset: "SR Legacy",
        classification_reason: classification.reason,
        deterministic_match_type: matchType,
      },
      review_status: linkedIngredient ? "auto-linked" : "unreviewed",
    };
  });

  const laneCounts = new Map<Lane, number>();

  for (const record of records) {
    laneCounts.set(
      record.classification_lane,
      (laneCounts.get(record.classification_lane) ?? 0) + 1
    );
  }

  console.log("===== USDA SR LEGACY IMPORT =====");
  console.log(`Source: ${SOURCE_NAME}`);
  console.log(`Food records: ${records.length}`);
  console.log(`Existing canonical ingredients loaded: ${ingredients.length}`);
  console.log(`Existing aliases loaded: ${aliases.length}`);
  console.log(`Exact canonical links: ${canonicalMatches}`);
  console.log(`Exact alias links: ${aliasMatches}`);
  console.log(`Unresolved external references: ${unresolved}`);
  console.log(`Batch size: ${batchSize}`);

  for (const [lane, count] of laneCounts) {
    console.log(`${lane}: ${count}`);
  }

  if (dryRun) {
    console.log("DRY RUN COMPLETE: no external records were written.");
    return;
  }

  let processed = 0;

  for (let index = 0; index < records.length; index += batchSize) {
    const batch = records.slice(index, index + batchSize);

    const { error } = await supabase
      .from("ingredient_external_records")
      .upsert(batch, {
        onConflict: "source_name,external_id",
        ignoreDuplicates: false,
      });

    if (error) {
      const firstExternalId = batch[0]?.external_id ?? "unknown";
      const lastExternalId =
        batch[batch.length - 1]?.external_id ?? "unknown";

      throw new Error(
        `Batch failed for external IDs ${firstExternalId}-${lastExternalId}: ${error.message}`
      );
    }

    processed += batch.length;
    console.log(`Imported ${processed}/${records.length}`);
  }

  console.log("IMPORT COMPLETE");
  console.log(
    "All mappings remain deterministic auto-links or unreviewed references."
  );
  console.log("No record was marked validated.");
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : String(error);

  console.error(`IMPORT FAILED: ${message}`);
  process.exitCode = 1;
});

