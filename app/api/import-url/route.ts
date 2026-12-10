import { NextResponse } from "next/server";
import { extractFromHtml } from "@extractus/article-extractor";
import * as cheerio from "cheerio";

type JsonObject = {
  [key: string]: unknown;
};

function isObject(value: unknown): value is JsonObject {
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

function findRecipe(value: unknown): JsonObject | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipe(item);

      if (found) {
        return found;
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
      const found = findRecipe(child);

      if (found) {
        return found;
      }
    }
  }

  return null;
}

function getString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function getImage(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const image = getImage(item);

      if (image) {
        return image;
      }
    }

    return "";
  }

  if (isObject(value)) {
    const url = getString(value["url"]);

    if (url) {
      return url;
    }

    const contentUrl = getString(
      value["contentUrl"]
    );

    if (contentUrl) {
      return contentUrl;
    }
  }

  return "";
}

function getIngredients(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string"
    )
    .map((item) => item.trim())
    .filter(Boolean);
}

function getInstructions(value: unknown): string[] {
  const results: string[] = [];

  function walk(item: unknown) {
    if (typeof item === "string") {
      const text = item.trim();

      if (text) {
        results.push(text);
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

    const text = getString(item["text"]);

    if (text) {
      results.push(text);
    }

    const itemListElement =
      item["itemListElement"];

    if (itemListElement) {
      walk(itemListElement);
    }
  }

  walk(value);

  return Array.from(new Set(results));
}

type OpenAIOutputItem = {
  type?: string;
  content?: Array<{
    type?: string;
    text?: string;
    refusal?: string;
  }>;
};

type OpenAIResponse = {
  output_text?: string;
  output?: OpenAIOutputItem[];
  error?: {
    message?: string;
  };
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  };
};

type ChefNotesAnalysis = {
  notes: string[];
  confidence: number;
};

function extractOutputText(
  response: OpenAIResponse
): string {
  if (
    typeof response.output_text === "string" &&
    response.output_text.trim()
  ) {
    return response.output_text.trim();
  }

  const textParts: string[] = [];

  for (const outputItem of response.output ?? []) {
    for (
      const contentItem of
      outputItem.content ?? []
    ) {
      if (
        contentItem.type === "output_text" &&
        typeof contentItem.text === "string"
      ) {
        textParts.push(contentItem.text);
      }

      if (
        contentItem.type === "refusal" &&
        typeof contentItem.refusal === "string"
      ) {
        throw new Error(contentItem.refusal);
      }
    }
  }

  return textParts.join("\n").trim();
}

function cleanArticleContent(
  value: string
): string {
  if (!value.trim()) {
    return "";
  }

  const $ = cheerio.load(value);

  $(
    [
      "script",
      "style",
      "noscript",
      "iframe",
      "svg",
      "form",
      "button",
      "nav",
      "footer",
      "header",
      "aside",
      ".advertisement",
      ".ad",
      ".social-share",
      ".newsletter",
    ].join(",")
  ).remove();

  return $.root()
    .text()
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

function buildCulinaryEvidence(
  articleText: string
): string {
  const signalPattern =
    /\b(?:avoid|careful|crucial|important|key|tip|tips|substitute|substitution|instead|don't|do not|should|texture|temperature|heat|rest|chill|refrigerate|freeze|reheat|store|storage|make ahead|until|look for|prevent|curdle|burn|split|seize|crisp|crispy|tender|golden|brown|browned|emulsify|emulsion|whisk|stir|fold|season|salt|acid|acidity|moisture|dry|overcook|undercook|room temperature|cold|hot|warm|cool|thicken|thin|simmer|boil|bake|roast|fry|saute|sauté|steam|grill|broil)\b/i;

  const lowValuePattern =
    /\b(?:subscribe|newsletter|advertisement|affiliate|privacy policy|terms of use|copyright|follow us|instagram|facebook|pinterest|nutrition facts|calories|leave a comment|rate this recipe|sign up|shop now)\b/i;

  const paragraphs = articleText
    .split(/\n{2,}|(?<=[.!?])\s+(?=[A-Z])/)
    .map((paragraph) =>
      paragraph
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(
      (paragraph) =>
        paragraph.length >= 40 &&
        paragraph.length <= 1200
    );

  const seen =
    new Set<string>();

  const ranked = paragraphs
    .map((paragraph, index) => {
      const normalized =
        paragraph.toLowerCase();

      let score = 0;

      const signalMatches =
        paragraph.match(
          new RegExp(
            signalPattern.source,
            "gi"
          )
        );

      score +=
        (signalMatches?.length ?? 0) * 3;

      if (
        /\b(?:because|so that|which helps|this helps|the goal|the trick|the secret|best results|for best|be sure|make sure)\b/i.test(
          paragraph
        )
      ) {
        score += 4;
      }

      if (
        /\b\d+\s*(?:minutes?|hours?|degrees?|°[FC]|[FC])\b/i.test(
          paragraph
        )
      ) {
        score += 2;
      }

      if (
        lowValuePattern.test(
          paragraph
        )
      ) {
        score -= 10;
      }

      return {
        paragraph,
        normalized,
        score,
        index,
      };
    })
    .filter((item) => {
      if (item.score <= 0) {
        return false;
      }

      if (seen.has(item.normalized)) {
        return false;
      }

      seen.add(item.normalized);
      return true;
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.index - b.index
    );

  const selected: string[] = [];
  let totalLength = 0;

  for (const item of ranked) {
    if (
      totalLength +
        item.paragraph.length +
        2 >
      8000
    ) {
      continue;
    }

    selected.push(item.paragraph);

    totalLength +=
      item.paragraph.length + 2;
  }

  if (selected.length > 0) {
    return selected.join("\n\n");
  }

  return articleText.slice(0, 5000);
}

function cleanChefNotes(
  value: unknown
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .filter(
          (item): item is string =>
            typeof item === "string"
        )
        .map((item) =>
          item
            .replace(/^[\s\-*\u2022\d.)]+/, "")
            .replace(/\s+/g, " ")
            .trim()
        )
        .filter(Boolean)
    )
  ).slice(0, 12);
}

function calculateAnalysisConfidence(
  ingredients: string[],
  steps: string[],
  articleText: string,
  chefNotes: string[]
): number {
  let score = 0;

  if (ingredients.length >= 5) {
    score += 25;
  } else if (ingredients.length > 0) {
    score += 15;
  }

  if (steps.length >= 3) {
    score += 25;
  } else if (steps.length > 0) {
    score += 15;
  }

  const cleanSteps = steps.filter(
    (step) =>
      !/[<>]/.test(step) &&
      !/\b(?:href|class|style)=/i.test(step)
  );

  if (
    steps.length > 0 &&
    cleanSteps.length === steps.length
  ) {
    score += 15;
  }

  if (articleText.length >= 1000) {
    score += 15;
  } else if (articleText.length >= 300) {
    score += 8;
  }

  if (chefNotes.length >= 5) {
    score += 20;
  } else if (chefNotes.length >= 3) {
    score += 15;
  } else if (chefNotes.length > 0) {
    score += 8;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(score))
  );
}

async function analyzeChefNotes(
  articleContent: string,
  title: string,
  ingredients: string[],
  steps: string[]
): Promise<ChefNotesAnalysis> {
  const apiKey = process.env.OPENAI_API_KEY;
  const articleText =
    cleanArticleContent(articleContent);

  if (!apiKey || articleText.length < 200) {
    return {
      notes: [],
      confidence:
        calculateAnalysisConfidence(
          ingredients,
          steps,
          articleText,
          []
        ),
    };
  }

  const culinaryEvidence =
    buildCulinaryEvidence(articleText);

  const prompt = [
    "You are analyzing a recipe article for practical cooking intelligence.",
    `Recipe title: ${title || "Untitled recipe"}.`,
    "Extract the most useful chef notes that help a cook execute the dish successfully.",
    "Rank notes from most important to least important.",
    "Prioritize failure prevention, technique, sensory doneness cues, ingredient handling, temperature control, timing, substitutions, make-ahead guidance, storage, reheating, and serving advice.",
    "Do not summarize the recipe.",
    "Do not simply repeat ordinary ingredients or instruction steps.",
    "Do not include personal stories, advertisements, navigation, nutrition claims, or publisher boilerplate.",
    "Do not invent advice that is not supported by the article.",
    "Each note must be concise, specific, useful, and understandable on its own.",
    "Return no more than 12 notes.",
    "",
    "Structured ingredients:",
    JSON.stringify(ingredients),
    "",
    "Structured steps:",
    JSON.stringify(steps),
    "",
    "Article:",
    culinaryEvidence,
  ].join("\n");

  try {
    const aiStartedAt = Date.now();

    const openAIResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-6-luna",
          input: [
            {
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: prompt,
                },
              ],
            },
          ],
          text: {
            format: {
              type: "json_schema",
              name: "recipe_chef_notes",
              strict: true,
              schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                  notes: {
                    type: "array",
                    items: {
                      type: "string",
                    },
                  },
                },
                required: ["notes"],
              },
            },
          },
        }),
      }
    );

    const responseBody =
      (await openAIResponse.json()) as
        OpenAIResponse;

    const aiLatencyMs =
      Date.now() - aiStartedAt;

    const inputTokens =
      responseBody.usage?.input_tokens ?? 0;

    const outputTokens =
      responseBody.usage?.output_tokens ?? 0;

    const totalTokens =
      responseBody.usage?.total_tokens ??
      inputTokens + outputTokens;

    const estimatedCostUsd =
      (inputTokens / 1_000_000) * 0.10 +
      (outputTokens / 1_000_000) * 0.50;

    console.info(
      "[AI COST] Chef Notes",
      JSON.stringify({
        provider: "openai",
        model: "gpt-6-luna",
        inputTokens,
        outputTokens,
        totalTokens,
        latencyMs: aiLatencyMs,
        estimatedCostUsd:
          Number(estimatedCostUsd.toFixed(6)),
        evidenceCharacters:
          culinaryEvidence.length,
      })
    );

    if (!openAIResponse.ok) {
      console.error(
        "Chef Notes analysis failed:",
        responseBody
      );

      return {
        notes: [],
        confidence:
          calculateAnalysisConfidence(
            ingredients,
            steps,
            articleText,
            []
          ),
      };
    }

    const outputText =
      extractOutputText(responseBody);

    if (!outputText) {
      return {
        notes: [],
        confidence:
          calculateAnalysisConfidence(
            ingredients,
            steps,
            articleText,
            []
          ),
      };
    }

    const parsed: unknown =
      JSON.parse(outputText);

    const notes =
      isObject(parsed)
        ? cleanChefNotes(parsed["notes"])
        : [];

    return {
      notes,
      confidence:
        calculateAnalysisConfidence(
          ingredients,
          steps,
          articleText,
          notes
        ),
    };
  } catch (error) {
    console.error(
      "Chef Notes processing failed:",
      error
    );

    return {
      notes: [],
      confidence:
        calculateAnalysisConfidence(
          ingredients,
          steps,
          articleText,
          []
        ),
    };
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const url = body?.url;

    if (
      typeof url !== "string" ||
      !url.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please enter a valid recipe URL.",
        },
        { status: 400 }
      );
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(url);
    } catch {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please enter a valid recipe URL.",
        },
        { status: 400 }
      );
    }

    if (
      parsedUrl.protocol !== "http:" &&
      parsedUrl.protocol !== "https:"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please enter a valid HTTP or HTTPS recipe URL.",
        },
        { status: 400 }
      );
    }

    let response: Response;

    try {
      response = await fetch(url, {
        headers: {
          Accept:
            "text/html,application/xhtml+xml",
          "Accept-Language":
            "en-US,en;q=0.9",
          "User-Agent":
            "ST Recipe Importer",
        },
        redirect: "follow",
        cache: "no-store",
      });
    } catch (error) {
      console.error(
        "Recipe fetch failed:",
        error
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "ST couldn't connect to this recipe site.",
        },
        { status: 502 }
      );
    }

    if (!response.ok) {
      console.error(
        "Recipe fetch returned status:",
        response.status
      );

      if (response.status === 403) {
        return NextResponse.json(
          {
            success: false,
            error:
              "This recipe site isn't allowing SoffrittoTech to retrieve the page automatically.",
          },
          { status: 422 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error:
            `The recipe site returned HTTP ${response.status}.`,
        },
        { status: 422 }
      );
    }

    const html = await response.text();

    if (!html.trim()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "ST received an empty page from this recipe site.",
        },
        { status: 422 }
      );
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

          const found =
            findRecipe(parsed);

          if (found) {
            recipeData = found;
          }
        } catch {
          // Ignore malformed JSON-LD blocks.
        }
      }
    );

    let articleTitle = "";
    let articleDescription = "";
    let articleImage = "";
    let articleContent = "";

    try {
      const article =
        await extractFromHtml(
          html,
          url
        );

      if (article) {
        articleTitle =
          typeof article.title === "string"
            ? article.title.trim()
            : "";

        articleDescription =
          typeof article.description === "string"
            ? article.description.trim()
            : "";

        articleImage =
          typeof article.image === "string"
            ? article.image.trim()
            : "";

        articleContent =
          typeof article.content === "string"
            ? article.content.trim()
            : "";
      }
    } catch (error) {
      console.error(
        "Article fallback failed:",
        error
      );
    }

    let title = "";
    let description = "";
    let image = "";
    let ingredients: string[] = [];
    let steps: string[] = [];

    if (recipeData !== null) {
      const data: JsonObject =
        recipeData;

      title =
        getString(data["name"]);

      description =
        getString(
          data["description"]
        );

      image =
        getImage(data["image"]);

      ingredients =
        getIngredients(
          data["recipeIngredient"]
        );

      steps =
        getInstructions(
          data["recipeInstructions"]
        );
    }

    if (!title) {
      title = articleTitle;
    }

    if (!description) {
      description =
        articleDescription;
    }

    if (!image) {
      image = articleImage;
    }

    if (!title) {
      title =
        $("title")
          .first()
          .text()
          .trim() ||
        "Untitled Recipe";
    }

    if (!description) {
      description =
        $('meta[name="description"]')
          .attr("content")
          ?.trim() ||
        "";
    }

    if (!image) {
      image =
        $('meta[property="og:image"]')
          .attr("content")
          ?.trim() ||
        "";
    }

    ingredients = Array.from(
      new Set(
        ingredients
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );

    steps = Array.from(
      new Set(
        steps
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );

    const chefNotesAnalysis =
      await analyzeChefNotes(
        articleContent,
        title,
        ingredients,
        steps
      );

    return NextResponse.json({
      success: true,
      title,
      image,
      description,
      ingredients,
      steps,
      chefNotes:
        chefNotesAnalysis.notes,
      analysisConfidence:
        chefNotesAnalysis.confidence,
      url,
      extraction:
        recipeData !== null
          ? "recipe-json-ld"
          : "article-fallback",
    });
  } catch (error: unknown) {
    console.error(
      "Import URL route failed:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : String(error);

    return NextResponse.json(
      {
        success: false,
        error:
          message ||
          "Recipe import failed.",
      },
      { status: 500 }
    );
  }
}




