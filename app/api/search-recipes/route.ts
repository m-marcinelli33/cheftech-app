import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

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
    analysisQuality: 25,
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
      const hasDescription =
        Boolean(
          $('meta[name="description"]')
            .attr("content")
            ?.trim()
        );

      const hasOpenGraphImage =
        Boolean(
          $('meta[property="og:image"]')
            .attr("content")
            ?.trim()
        );

      return {
        ...result,
        analysisQuality:
          25 +
          (hasDescription ? 10 : 0) +
          (hasOpenGraphImage ? 10 : 0),
        ingredientCount: 0,
        stepCount: 0,
      };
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

    let quality = 40;

    if (ingredientCount >= 5) {
      quality += 20;
    } else if (ingredientCount > 0) {
      quality += 10;
    }

    if (stepCount >= 3) {
      quality += 20;
    } else if (stepCount > 0) {
      quality += 10;
    }

    const recipeDescription =
      data["description"];

    if (
      typeof recipeDescription === "string" &&
      recipeDescription.trim().length > 0
    ) {
      quality += 10;
    }

    if (hasImage(data["image"])) {
      quality += 10;
    }

    return {
      ...result,
      analysisQuality: Math.min(
        100,
        quality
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
    const apiKey =
      process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Recipe search is not configured yet.",
        },
        { status: 500 }
      );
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

    const prompt = [
      `Search the live web for recipes for "${query}".`,
      "Return exactly 5 strong recipe candidates from real recipe pages.",
      "Prefer established cooking or recipe sources and actual recipe pages rather than category pages, search pages, or general articles.",
      "Do not invent URLs.",
      "Return ONLY valid JSON.",
      "The response must be a JSON array.",
      "Each item must contain exactly these string fields:",
      '"title", "url", "source", "description".',
      "Keep description to one short sentence.",
      "Do not wrap the JSON in markdown.",
    ].join(" ");

    const openAIResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          Authorization:
            `Bearer ${apiKey}`,
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify({
          model: "gpt-6.2-astra",
          tools: [
            {
              type: "web_search",
            },
          ],
          input: prompt,
        }),
      }
    );

    if (!openAIResponse.ok) {
      const errorText =
        await openAIResponse.text();

      console.error(
        "Recipe search OpenAI error:",
        openAIResponse.status,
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

    const data =
      (await openAIResponse.json()) as
        OpenAIResponse;

    const text = getOutputText(data);

    if (!text) {
      throw new Error(
        "Recipe search returned no text."
      );
    }

    const rawResults =
      parseResults(text);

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

    return NextResponse.json({
      success: true,
      query,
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

