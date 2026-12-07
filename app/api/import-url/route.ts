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

      if (text) {
        paragraphs.push(text);
      }
    });

    const stepIndex = paragraphs.findIndex(
      (p) => p.trim().toLowerCase() === "step"
    );

    let ingredients: string[] = [];
    let steps: string[] = [];

    if (stepIndex > -1) {
      ingredients = paragraphs
        .slice(0, stepIndex)
        .filter((p) => {
          const text = p.toLowerCase();

          return (
            !text.includes("substitution guide") &&
            !text.includes("edamam") &&
            !text.includes("nutrition")
          );
        });

      steps = paragraphs
        .slice(stepIndex)
        .filter((p) => {
          const text = p.toLowerCase();

          if (text === "step") return false;
          if (/^\d+$/.test(text)) return false;

          if (
            text.includes("private notes") ||
            text.includes("private comment") ||
            text.includes("user ratings") ||
            text.includes("your rating") ||
            text.includes("have you cooked") ||
            text.includes("out of 5")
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