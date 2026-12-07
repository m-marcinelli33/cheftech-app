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

    let cleanImage = "";

    if (typeof article?.image === "string") {
      console.log("RAW IMAGE:", article.image);

      const hrefMatch = article.image.match(
        /href="([^"]+)"/i
      );

      if (hrefMatch?.[1]) {
        cleanImage = hrefMatch[1];
      } else {
        cleanImage = article.image;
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
        text.includes("or to mark this recipe as cooked")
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
            !text.includes("substitution guide") &&
            !text.includes("edamam") &&
            !text.includes("nutrition") &&
            !text.includes("grams carbs") &&
            !text.includes("cholesterol") &&
            !text.includes("calories") &&
            !text.includes("sodium") &&
            !text.includes("protein")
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
          if (/^\d+$/.test(text)) return false;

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
  } catch (error) {
    console.error(error);

    return NextResponse.json({
      success: false,
      error: "Import failed",
    });
  }
}