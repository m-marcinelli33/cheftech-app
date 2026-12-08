import { NextResponse } from "next/server";
import { extract } from "@extractus/article-extractor";
import * as cheerio from "cheerio";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const url = body?.url;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid recipe URL.",
        },
        { status: 400 }
      );
    }

    let article;

    try {
      article = await extract(url);
    } catch (error) {
      console.error("Extract failed:", error);

      return NextResponse.json(
        {
          success: false,
          error:
            "We couldn't automatically import this recipe. The site may block automated access or use a format ChefTech can't read yet.",
        },
        { status: 422 }
      );
    }

    if (!article) {
      return NextResponse.json(
        {
          success: false,
          error:
            "ChefTech couldn't find readable recipe information at this URL.",
        },
        { status: 422 }
      );
    }

    const html =
      typeof article.content === "string"
        ? article.content
        : "";

    const $ = cheerio.load(html);

    const paragraphs: string[] = [];

    $("p").each((_, el) => {
      const text = $(el).text().trim();

      if (text.length > 0) {
        paragraphs.push(text);
      }
    });

    let cleanImage = "";

    if (typeof article.image === "string") {
      const rawImage = article.image.trim();

      if (
        rawImage.startsWith("http://") ||
        rawImage.startsWith("https://")
      ) {
        cleanImage = rawImage;
      } else {
        const hrefMatch = rawImage.match(
          /href=["']([^"']+)["']/i
        );

        const srcMatch = rawImage.match(
          /src=["']([^"']+)["']/i
        );

        cleanImage =
          hrefMatch?.[1] ||
          srcMatch?.[1] ||
          "";
      }
    }

    const stepIndex = paragraphs.findIndex(
      (p) => p.trim().toLowerCase() === "step"
    );

    const stopIndex = paragraphs.findIndex((p) => {
      const text = p.toLowerCase();

      return (
        text.includes("private notes") ||
        text.includes("your rating") ||
        text.includes("have you cooked") ||
        text.includes("or to rate this recipe") ||
        text.includes("or to mark this recipe as cooked") ||
        text.includes("user ratings")
      );
    });

    let ingredients: string[] = [];
    let steps: string[] = [];

    if (stepIndex > -1) {
      ingredients = paragraphs
        .slice(0, stepIndex)
        .filter((p) => {
          const text = p.toLowerCase();

          return (
            !text.startsWith("yield:") &&
            !text.includes("substitution guide") &&
            !text.includes("edamam") &&
            !text.includes("nutrition") &&
            !text.includes("grams carbs") &&
            !text.includes("cholesterol") &&
            !text.includes("calories") &&
            !text.includes("sodium") &&
            !text.includes("protein") &&
            !text.includes("monounsaturated") &&
            !text.includes("polyunsaturated") &&
            !text.includes("saturated fat")
          );
        })
        .map((ingredient) => ingredient.trim())
        .filter(Boolean);

      const endIndex =
        stopIndex > stepIndex
          ? stopIndex
          : paragraphs.length;

      steps = paragraphs
        .slice(stepIndex, endIndex)
        .filter((p) => {
          const text = p.toLowerCase().trim();

          if (text === "step") {
            return false;
          }

          if (/^\d+$/.test(text)) {
            return false;
          }

          if (
            text.includes("rate this recipe") ||
            text.includes("mark this recipe as cooked") ||
            text.includes("private notes") ||
            text.includes("your rating") ||
            text.includes("user ratings")
          ) {
            return false;
          }

          return true;
        })
        .map((step) => step.trim())
        .filter(Boolean);
    }

    const title =
      typeof article.title === "string" &&
      article.title.trim().length > 0
        ? article.title.trim()
        : "Untitled Recipe";

    const description =
      typeof article.description === "string"
        ? article.description.trim()
        : "";

    return NextResponse.json({
      success: true,
      title,
      image: cleanImage,
      description,
      ingredients,
      steps,
      content: paragraphs,
      url,
    });
  } catch (error: unknown) {
    console.error("Import URL route failed:", error);

    const message =
      error instanceof Error
        ? error.message
        : String(error);

    return NextResponse.json(
      {
        success: false,
        error: message || "Recipe import failed.",
      },
      { status: 500 }
    );
  }
}