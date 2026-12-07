import { NextResponse } from "next/server";
import { extract } from "@extractus/article-extractor";
import * as cheerio from "cheerio";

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

    const ingredients = paragraphs.filter((p) => {
      const lower = p.toLowerCase();

      return (
        lower.includes("cup") ||
        lower.includes("cups") ||
        lower.includes("tbsp") ||
        lower.includes("tablespoon") ||
        lower.includes("teaspoon") ||
        lower.includes("tsp") ||
        lower.includes("pound") ||
        lower.includes("ounce") ||
        lower.includes("ounces") ||
        lower.includes("oz")
      );
    });

    const steps = paragraphs.filter(
      (p) => !ingredients.includes(p)
    );

    console.log("PARAGRAPHS:", paragraphs.length);
    console.log("INGREDIENTS:", ingredients.length);
    console.log("STEPS:", steps.length);

    return NextResponse.json({
      success: true,
      title: article?.title || "Untitled Recipe",
      image: article?.image || "",
      description: article?.description || "",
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