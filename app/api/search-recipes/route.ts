import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as cheerio from "cheerio";
import { calculateParseConfidence } from "@/lib/parse-confidence";
import { cleanRecipeTitle, isBlockedSource, isRecipePageCandidate } from "@/lib/recipe-eligibility";

export const runtime = "nodejs";
export const maxDuration = 60;

type JsonObject = {
  [key: string]: unknown;
};

type SearchResult = {
  title: string;
  url: string;
  source: string;
  description: string;
  analysisQuality: number;
  ingredientCount: number;
  stepCount: number;
};

type RawSearchResult = Omit<
  SearchResult,
  "analysisQuality" | "ingredientCount" | "stepCount"
>;

function isObject(
  value: unknown
): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isRecipeType(value: unknown): boolean {
  if (typeof value === "string") {
    return value.toLowerCase() === "recipe";
  }

  if (Array.isArray(value)) {
    return value.some(
      (item) =>
        typeof item === "string" &&
        item.toLowerCase() === "recipe"
    );
  }

  return false;
}

function findRecipe(
  value: unknown
): JsonObject | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const recipe = findRecipe(item);

      if (recipe) {
        return recipe;
      }
    }

    return null;
  }

  if (!isObject(value)) {
    return null;
  }

  if (isRecipeType(value["@type"])) {
    return value;
  }

  for (const child of Object.values(value)) {
    if (
      Array.isArray(child) ||
      isObject(child)
    ) {
      const recipe = findRecipe(child);

      if (recipe) {
        return recipe;
      }
    }
  }

  return null;
}

function countInstructions(
  value: unknown
): number {
  const instructions: string[] = [];

  function walk(item: unknown) {
    if (typeof item === "string") {
      const text = cheerio
        .load(item)
        .root()
        .text()
        .trim();

      if (text) {
        instructions.push(text);
      }

      return;
    }

    if (Array.isArray(item)) {
      for (const child of item) {
        walk(child);
      }

      return;
    }

    if (!isObject(item)) {
      return;
    }

    if (typeof item["text"] === "string") {
      const text = cheerio
        .load(item["text"])
        .root()
        .text()
        .trim();

      if (text) {
        instructions.push(text);
      }
    }

    if (item["itemListElement"]) {
      walk(item["itemListElement"]);
    }
  }

  walk(value);

  return new Set(instructions).size;
}

async function inspectCandidate(
  result: RawSearchResult
): Promise<SearchResult> {
  const fallback: SearchResult = {
    ...result,
    analysisQuality: 0,
    ingredientCount: 0,
    stepCount: 0,
  };

  try {
    const response = await fetch(result.url, {
      headers: {
        Accept:
          "text/html,application/xhtml+xml",
        "Accept-Language":
          "en-US,en;q=0.9",
        "User-Agent":
          "Modern Monsu Recipe Inspector",
      },
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return fallback;
    }

    const html = await response.text();

    if (!html.trim()) {
      return fallback;
    }

    const $ = cheerio.load(html);
    let recipeData: JsonObject | null = null;

    $('script[type="application/ld+json"]').each(
      (_, element) => {
        if (recipeData) {
          return;
        }

        const rawJson =
          $(element).html()?.trim();

        if (!rawJson) {
          return;
        }

        try {
          const parsed: unknown =
            JSON.parse(rawJson);

          const found = findRecipe(parsed);

          if (found) {
            recipeData = found;
          }
        } catch {
          // Ignore malformed JSON-LD blocks.
        }
      }
    );

    if (!recipeData) {
      return fallback;
    }

    const data = recipeData as JsonObject;

    const rawIngredients =
      data["recipeIngredient"];

    const ingredients: string[] =
      Array.isArray(rawIngredients)
        ? rawIngredients.filter(
            (item): item is string =>
              typeof item === "string" &&
              item.trim().length > 0
          )
        : [];

    const ingredientCount =
      ingredients.length;

    const stepCount =
      countInstructions(
        data["recipeInstructions"]
      );

    const parseConfidence =
      calculateParseConfidence({
        hasRecipeSchema: true,
        ingredientCount,
        stepCount,
      });

    return {
      ...result,
      analysisQuality: Math.min(
        100,
        parseConfidence
      ),
      ingredientCount,
      stepCount,
    };
  } catch (error) {
    console.error(
      `Candidate inspection failed for ${result.url}:`,
      error
    );

    return fallback;
  }
}
export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
    }
    const token = authorization.slice(7);
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Invalid or expired session." }, { status: 401 });
    }
    const body = await request.json();

    const query =
      typeof body?.query === "string"
        ? body.query.trim()
        : "";

    if (!query) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Enter a dish or recipe to search for.",
        },
        { status: 400 }
      );
    }

    // Search the shared internal index before external providers.
    const normalizedQuery = query
      .toLowerCase()
      .replace(/\s+recipes?$/i, "")
      .trim();

    const safeQuery = normalizedQuery
      .replace(/[%_\\]/g, "\\$&");

    const { data: indexedRecipes, error: indexError } =
      await supabase
        .from("recipe_discovery_index")
        .select("title, source_url, source_name, main_component")
        .or(`normalized_title.ilike.%${safeQuery}%,main_component.ilike.%${safeQuery}%,search_keywords.cs.{"${safeQuery.toLowerCase().trim()}"}`)
        .limit(20);

    if (indexError) {
      console.error("Internal recipe search failed:", indexError);
      return NextResponse.json(
        { success: false, error: "Internal recipe search is temporarily unavailable." },
        { status: 503 }
      );
    }

    const eligibleIndexed = (indexedRecipes ?? [])
      .filter((item) => isRecipePageCandidate(item.source_url, item.title))
      .slice(0, 10);

    const internalResults: SearchResult[] = eligibleIndexed.map((item) => {
      let source = item.source_name || "";
      if (!source) {
        try {
          source = new URL(item.source_url).hostname.replace(/^www\./, "");
        } catch {
          source = "Indexed recipe";
        }
      }
      return {
        title: cleanRecipeTitle(item.title),
        url: item.source_url,
        source,
        description: "",
        analysisQuality: 0,
        ingredientCount: 0,
        stepCount: 0,
      };
    });

    if (body?.internalOnly === true) {
      return NextResponse.json({
        success: true,
        query,
        source: "internal",
        results: internalResults,
      });
    }

    if (internalResults.length >= 3) {
      return NextResponse.json({
        success: true,
        query,
        source: "internal",
        results: internalResults,
      });
    }

    // Paid external search is OFF unless explicitly enabled.
    // Set ENABLE_PAID_SEARCH=true in .env.local (and Vercel) to allow Serper calls.
    if (process.env.ENABLE_PAID_SEARCH !== "true") {
      return NextResponse.json({
        success: true,
        query,
        source: "internal",
        paidSearchDisabled: true,
        results: internalResults,
      });
    }

    const indexingClient = process.env.SUPABASE_SECRET_KEY ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

    const serperApiKey =
      process.env.SERPER_API_KEY;

    if (!serperApiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Recipe search is not configured yet.",
        },
        { status: 500 }
      );
    }

    const searchStartedAt =
      Date.now();

    const serperResponse = await fetch(
      "https://google.serper.dev/search",
      {
        method: "POST",
        headers: {
          "X-API-KEY": serperApiKey,
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify({
          q: `${query} recipe`,
          num: 10,
        }),
        cache: "no-store",
      }
    );

    const searchLatencyMs =
      Date.now() - searchStartedAt;

    if (!serperResponse.ok) {
      const errorText =
        await serperResponse.text();

      console.error(
        "Serper recipe search failed:",
        serperResponse.status,
        errorText
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Recipe search failed. Please try again.",
        },
        { status: 502 }
      );
    }

    type SerperOrganicResult = {
      title?: string;
      link?: string;
      snippet?: string;
    };

    type SerperResponse = {
      organic?: SerperOrganicResult[];
    };

    const serperData =
      (await serperResponse.json()) as
        SerperResponse;

    const serperCandidates: RawSearchResult[] =
      (serperData.organic ?? [])
        .filter(
          (
            item
          ): item is SerperOrganicResult & {
            title: string;
            link: string;
          } =>
            typeof item.title === "string" &&
            item.title.trim().length > 0 &&
            typeof item.link === "string" &&
            item.link.trim().length > 0
        )
        .map((item) => {
          let source = "";

          try {
            source =
              new URL(item.link).hostname
                .replace(/^www\./, "");
          } catch {
            source = "";
          }

          return {
            title: item.title.trim(),
            url: item.link.trim(),
            source,
            description:
              typeof item.snippet === "string"
                ? item.snippet.trim()
                : "",
          };
        })
        .filter((item) => {
          try {
            const parsedUrl =
              new URL(item.url);

            return (
              parsedUrl.protocol === "http:" ||
              parsedUrl.protocol === "https:"
            );
          } catch {
            return false;
          }
        })
        .map((item) => ({ ...item, title: cleanRecipeTitle(item.title) }));

    const eligibleCandidates = serperCandidates.filter((item) =>
      isRecipePageCandidate(item.url, item.title)
    );

    const rejectedCandidates = serperCandidates.filter(
      (item) => !isRecipePageCandidate(item.url, item.title)
    );

    if (rejectedCandidates.length > 0) {
      console.info(
        "[SEARCH FILTERED]",
        JSON.stringify(rejectedCandidates.map((item) => item.source + " | " + item.title))
      );
    }

    // If every result is a collection page, show the non-video ones so the
    // cook can open a collection and pick a recipe. These are never indexed.
    const collectionsOnly = eligibleCandidates.length === 0;

    const rawResults: RawSearchResult[] = (
      collectionsOnly
        ? serperCandidates.filter((item) => !isBlockedSource(item.url))
        : eligibleCandidates
    ).slice(0, 5);

    console.info(
      "[SEARCH COST]",
      JSON.stringify({
        provider: "serper",
        query,
        requests: 1,
        estimatedCostUsd: 0.001,
        latencyMs: searchLatencyMs,
        results: rawResults.length,
      })
    );

    if (rawResults.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No usable recipe results were found. Try a different search.",
        },
        { status: 422 }
      );
    }

    const results = await Promise.all(
      rawResults.map(inspectCandidate)
    );

    results.sort(
      (a, b) =>
        b.analysisQuality -
        a.analysisQuality
    );

    // Index eligible public-source metadata without affecting search.
    if (indexingClient) {
      try {
        const rawMain = (body as unknown as Record<string, unknown> | null)?.mainComponent;
        const indexMainComponent = typeof rawMain === "string" && rawMain.trim() ? rawMain.toLowerCase().trim() : null;
        const indexKeywords = Array.from(new Set([query.toLowerCase().trim(), ...(indexMainComponent ? [indexMainComponent] : [])]));
        const seen = new Set<string>();

        const rows = rawResults
          .filter((item) => {
            if (!item.title || !item.source || !item.url) return false;
            if (!isRecipePageCandidate(item.url, item.title)) return false;
            if (seen.has(item.url)) return false;
            seen.add(item.url);
            return true;
          })
          .map((item) => ({
            source_url: item.url,
            title: cleanRecipeTitle(item.title),
            normalized_title: cleanRecipeTitle(item.title).toLowerCase(),
            source_name: item.source,
            main_component: indexMainComponent,
            search_keywords: indexKeywords,
            provenance: "serper",
            review_status: "unreviewed",
          }));

        if (rows.length > 0) {
          const { error: indexingError } = await indexingClient
            .from("recipe_discovery_index")
            .upsert(rows, {
              onConflict: "source_url",
              ignoreDuplicates: true,
            });

          if (indexingError) {
            console.error("Recipe indexing failed:", indexingError);
          }
        }
      } catch (indexingError) {
        console.error("Recipe indexing failed:", indexingError);
      }
    }

    return NextResponse.json({
      success: true,
      query,
      source: "external",
      collectionsOnly,
      results,
    });
  } catch (error: unknown) {
    console.error(
      "Recipe search route failed:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Recipe search failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
