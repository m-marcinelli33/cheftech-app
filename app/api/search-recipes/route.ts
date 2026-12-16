import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as cheerio from "cheerio";
import { calculateParseConfidence } from "@/lib/parse-confidence";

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

type OpenAIOutput = {
  type?: string;
  content?: Array<{
    type?: string;
    text?: string;
  }>;
};

type OpenAIResponse = {
  output_text?: string;
  output?: OpenAIOutput[];
};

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

function hasImage(value: unknown): boolean {
  if (
    typeof value === "string" &&
    value.trim()
  ) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.some(hasImage);
  }

  if (isObject(value)) {
    return (
      (typeof value["url"] === "string" &&
        value["url"].trim().length > 0) ||
      (typeof value["contentUrl"] === "string" &&
        value["contentUrl"].trim().length > 0)
    );
  }

  return false;
}

function getOutputText(
  data: OpenAIResponse
): string {
  if (
    typeof data.output_text === "string" &&
    data.output_text.trim()
  ) {
    return data.output_text.trim();
  }

  const parts: string[] = [];

  for (const item of data.output ?? []) {
    if (item.type !== "message") {
      continue;
    }

    for (const content of item.content ?? []) {
      if (
        content.type === "output_text" &&
        typeof content.text === "string"
      ) {
        parts.push(content.text);
      }
    }
  }

  return parts.join("\n").trim();
}

function parseResults(
  text: string
): RawSearchResult[] {
  let cleaned = text.trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
  }

  const parsed: unknown = JSON.parse(cleaned);

  if (!Array.isArray(parsed)) {
    throw new Error(
      "Search response was not an array."
    );
  }

  return parsed
    .filter(
      (
        item
      ): item is Record<string, unknown> => {
        return (
          typeof item === "object" &&
          item !== null &&
          typeof item.title === "string" &&
          typeof item.url === "string"
        );
      }
    )
    .map((item) => ({
      title: String(item.title).trim(),
      url: String(item.url).trim(),
      source:
        typeof item.source === "string"
          ? item.source.trim()
          : "",
      description:
        typeof item.description === "string"
          ? item.description.trim()
          : "",
    }))
    .filter((item) => {
      try {
        const url = new URL(item.url);

        return (
          url.protocol === "http:" ||
          url.protocol === "https:"
        );
      } catch {
        return false;
      }
    })
    .slice(0, 5);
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
          "ST Recipe Quality Inspector",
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
        .limit(10);

    if (indexError) {
      console.error("Internal recipe search failed:", indexError);
      return NextResponse.json(
        { success: false, error: "Internal recipe search is temporarily unavailable." },
        { status: 503 }
      );
    }

    if (body?.internalOnly === true) { return NextResponse.json({ success: true, query, source: "internal", results: (indexedRecipes ?? []).map((item) => ({ title: item.title, url: item.source_url, source: item.source_name || "Indexed recipe", description: "", analysisQuality: 0, ingredientCount: 0, stepCount: 0 })) }); }

    if (indexedRecipes && indexedRecipes.length >= 3) {
      const results: SearchResult[] = indexedRecipes.map((item) => ({
        title: item.title,
        url: item.source_url,
        source: item.source_name || new URL(item.source_url).hostname,
        description: "",
        analysisQuality: 0,
        ingredientCount: 0,
        stepCount: 0,
      }));

      return NextResponse.json({
        success: true,
        query,
        source: "internal",
        results,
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

    const rawResults: RawSearchResult[] =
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
        .slice(0, 5);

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
        const cleanIndexTitle = (value: string) => {
          let cleaned = value.replace(/\s*(\.\.\.|\u2026)\s*$/, "").trim();
          const withoutSite = cleaned.replace(/\s+[-|\u2013\u2014]\s+[^-|\u2013\u2014]{2,40}$/, "").trim();
          if (withoutSite.length >= 10) cleaned = withoutSite;
          return cleaned.replace(/\s+/g, " ").trim();
        };
        const blockedIndexHosts = ["nytimes.com", "youtube.com", "pinterest.com", "facebook.com", "instagram.com", "tiktok.com", "reddit.com"];
        const isIndexableRecipe = (url: string, title: string) => {
          let host = "";
          let path = "";
          try {
            const parsed = new URL(url);
            host = parsed.hostname.replace(/^www\./, "").toLowerCase();
            path = parsed.pathname.toLowerCase();
          } catch {
            return false;
          }
          if (blockedIndexHosts.some((h) => host === h || host.endsWith("." + h))) return false;
          if (/\/(collections?|galler(y|ies)|roundups?|categor(y|ies)|tags?)\//.test(path)) return false;
          if (/\brecipes\b/i.test(title)) return false;
          return true;
        };
        const seen = new Set<string>();

        const rows = rawResults
          .filter((item) => {
            if (!item.title || !item.source || !item.url) return false;
            if (!/^https?:\/\//i.test(item.url)) return false;
            if (!isIndexableRecipe(item.url, cleanIndexTitle(item.title))) return false;
            if (seen.has(item.url)) return false;
            seen.add(item.url);
            return true;
          })
          .map((item) => ({
            source_url: item.url,
            title: cleanIndexTitle(item.title),
            normalized_title: cleanIndexTitle(item.title).toLowerCase(),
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


