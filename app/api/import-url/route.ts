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
            "ChefTech Recipe Importer",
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
            "ChefTech couldn't connect to this recipe site.",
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
              "This recipe site isn't allowing ChefTech to retrieve the page automatically.",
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
            "ChefTech received an empty page from this recipe site.",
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

    return NextResponse.json({
      success: true,
      title,
      image,
      description,
      ingredients,
      steps,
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