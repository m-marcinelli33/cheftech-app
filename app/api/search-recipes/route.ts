import { NextResponse } from "next/server";

type SearchResult = {
  title: string;
  url: string;
  source: string;
  description: string;
};

type OpenAIOutput = {
  type?: string;
  content?: Array<{
    type?: string;
    text?: string;
  }>;
};

type OpenAIResponse = {
  output?: OpenAIOutput[];
};

function getOutputText(data: OpenAIResponse): string {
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

function parseResults(text: string): SearchResult[] {
  let cleaned = text.trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
  }

  const parsed: unknown = JSON.parse(cleaned);

  if (!Array.isArray(parsed)) {
    throw new Error("Search response was not an array.");
  }

  return parsed
    .filter((item): item is Record<string, unknown> => {
      return (
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>).title === "string" &&
        typeof (item as Record<string, unknown>).url === "string"
      );
    })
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

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Recipe search is not configured yet.",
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
          error: "Enter a dish or recipe to search for.",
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
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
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
      const errorText = await openAIResponse.text();

      console.error(
        "Recipe search OpenAI error:",
        openAIResponse.status,
        errorText
      );

      return NextResponse.json(
        {
          success: false,
          error: "Recipe search failed. Please try again.",
        },
        { status: 502 }
      );
    }

    const data =
      (await openAIResponse.json()) as OpenAIResponse;

    const text = getOutputText(data);

    if (!text) {
      throw new Error(
        "Recipe search returned no text."
      );
    }

    const results = parseResults(text);

    if (results.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No usable recipe results were found. Try a different search.",
        },
        { status: 422 }
      );
    }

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
