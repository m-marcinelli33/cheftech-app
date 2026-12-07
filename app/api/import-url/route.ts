import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    const response = await fetch(url, {
      headers: {
        "User-Agent": "ChefTech Bot",
      },
    });

    const html = await response.text();

    const $ = cheerio.load(html);

    const title =
      $("h1").first().text().trim() ||
      $("title").text().trim();

    const image =
      $('meta[property="og:image"]').attr(
        "content"
      ) || "";

    const description =
      $('meta[name="description"]').attr(
        "content"
      ) || "";

    return NextResponse.json({
      success: true,
      title,
      image,
      description,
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