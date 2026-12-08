import { NextResponse } from "next/server";
import { extract } from "@extractus/article-extractor";
import * as cheerio from "cheerio";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    let article = null;

try {
  article = await extract(url);
} catch (error) {
  console.error("Extract failed:", error);

  return NextResponse.json({
    success: false,
    error:
      "This recipe site blocks automated imports. Try a different recipe source.",
  });
}

    const html = article?.content || "";

    const $ = cheerio.load(html);

    const paragraphs: string[] = [];

    $("p").each((_, el) => {
      const text = $(el).text().trim();

      if (text.length > 0) {
        paragraphs.push(text);
      }
    });

    const cleanImage =
      typeof article?.image === "string"
        ? article.image
        : "";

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
        });

      const endIndex =
        stopIndex > -1
          ? stopIndex
          : paragraphs.length;

      steps = paragraphs
        .slice(stepIndex, endIndex)
        .filter((p) => {
          const text = p.toLowerCase();

          if (text === "step") return false;

          if (/^\d+$/.test(text))
            return false;

          if (
            text.includes("rate this recipe") ||
            text.includes(
              "mark this recipe as cooked"
            )
          ) {
            return false;
          }

          return true;
        });
    }

    return NextResponse.json({
      success: true,
      title:
        article?.title || "Untitled Recipe",
      image: cleanImage,
      description:
        article?.description || "",
      ingredients,
      steps,
      content: paragraphs,
      url,
    });
 } catch (error: any) {
  console.error(error);

  return NextResponse.json({
    success: false,
    error:
      error?.message ||
      String(error),
  });
}

}