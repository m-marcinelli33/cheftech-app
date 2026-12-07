import { NextResponse } from "next/server";
import { extract } from "@extractus/article-extractor";
import * as cheerio from "cheerio";

function isIngredient(line: string) {
  const text = line.trim().toLowerCase();

  if (!text) return false;

  const ingredientPatterns = [
    /^\d/,
    /^salt$/,
    /^pepper$/,
    /^water/,
    /^stock/,
    /^oil/,
    /^butter/,
    /^garlic/,
    /^onion/,
    /^onions/,
  ];

  const measurementWords = [
    "cup",
    "cups",
    "tbsp",
    "tablespoon",
    "tablespoons",
    "tsp",
    "teaspoon",
    "teaspoons",
    "pound",
    "pounds",
    "ounce",
    "ounces",
    "oz",
    "gram",
    "grams",
    "kg",
    "ml",
    "liter",
    "liters",
  ];

  if (
    ingredientPatterns.some((p) =>
      p.test(text)
    )
  ) {
    return true;
  }

  if (
    measurementWords.some((w) =>
      text.includes(w)
    )
  ) {
    return true;
  }

  if (
    text.startsWith("step") ||
    text.includes("stir") ||
    text.includes("cook") ||
    text.includes("heat") ||
    text.includes("melt") ||
    text.includes("reduce") ||
    text.includes("cover") ||
    text.includes("remove") ||
    text.includes("combine")
  ) {
    return false;
  }

  return false;
}

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    const article = await extract(url);

    const html = article?.content || "";

    const $ = cheerio.load(html);

    const paragraphs: string[] = [];

    $("p").each((_, el) => {
      const text = $(el).text().trim();

      if (text.length > 0) {
        paragraphs.push(text);
      }
    });

    const ingredients = paragraphs.filter(
      isIngredient
    );

    const steps = paragraphs.filter((p) => {
      if (ingredients.includes(p))
        return false;

      const text = p.toLowerCase();

      if (text === "step") return false;

      if (/^\d+$/.test(text))
        return false;

      if (
        text.includes("private note") ||
        text.includes("user ratings") ||
        text.includes("your rating") ||
        text.includes("have you cooked") ||
        text.includes("private comment")
      ) {
        return false;
      }

      return true;
    });

    return NextResponse.json({
      success: true,
      title:
        article?.title ||
        "Untitled Recipe",
      image:
        article?.image || "",
      description:
        article?.description || "",
      ingredients,
      steps,
      content: paragraphs,
      url,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json({
      success: false,
      error: "Import failed",
    });
  }
}