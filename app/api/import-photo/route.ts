import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILES = 6;
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_TOTAL_SIZE = 24 * 1024 * 1024;

const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

type RecipeAnalysis = {
  title: string;
  description: string;
  ingredients: string[];
  steps: string[];
  confidence: number;
  reviewNotes: string[];
};

type OpenAIOutputItem = {
  type?: string;
  content?: Array<{
    type?: string;
    text?: string;
    refusal?: string;
  }>;
};

type OpenAIResponse = {
  status?: string;
  output_text?: string;
  output?: OpenAIOutputItem[];
  error?: {
    message?: string;
  };
  incomplete_details?: {
    reason?: string;
  };
};

function cleanString(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function cleanStringArray(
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
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function clampConfidence(
  value: unknown
): number {
  if (
    typeof value !== "number" ||
    Number.isNaN(value)
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(value))
  );
}

function normalizeRecipe(
  value: unknown
): RecipeAnalysis {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(
      "The photo analysis did not return a valid recipe."
    );
  }

  const object = value as Record<
    string,
    unknown
  >;

  return {
    title:
      cleanString(object.title) ||
      "Untitled Recipe",

    description: cleanString(
      object.description
    ),

    ingredients: cleanStringArray(
      object.ingredients
    ),

    steps: cleanStringArray(
      object.steps
    ),

    confidence: clampConfidence(
      object.confidence
    ),

    reviewNotes: cleanStringArray(
      object.reviewNotes
    ),
  };
}

function extractOutputText(
  response: OpenAIResponse
): string {
  if (
    typeof response.output_text ===
      "string" &&
    response.output_text.trim()
  ) {
    return response.output_text.trim();
  }

  const textParts: string[] = [];

  for (
    const outputItem of
    response.output ?? []
  ) {
    for (
      const contentItem of
      outputItem.content ?? []
    ) {
      if (
        contentItem.type ===
          "output_text" &&
        typeof contentItem.text ===
          "string"
      ) {
        textParts.push(
          contentItem.text
        );
      }

      if (
        contentItem.type ===
          "refusal" &&
        typeof contentItem.refusal ===
          "string"
      ) {
        throw new Error(
          contentItem.refusal
        );
      }
    }
  }

  return textParts.join("").trim();
}

function calculateConfidence(
  recipe: RecipeAnalysis
): number {
  let score = recipe.confidence;

  if (!recipe.title) {
    score -= 20;
  }

  if (
    recipe.title ===
    "Untitled Recipe"
  ) {
    score -= 15;
  }

  if (
    recipe.ingredients.length === 0
  ) {
    score -= 35;
  }

  if (recipe.steps.length === 0) {
    score -= 35;
  }

  if (
    recipe.ingredients.length >= 5
  ) {
    score += 3;
  }

  if (recipe.steps.length >= 3) {
    score += 3;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(score))
  );
}

export async function POST(
  request: Request
) {
  try {
    const apiKey =
      process.env.OPENAI_API_KEY;

    if (!apiKey) {
      console.error(
        "OPENAI_API_KEY is missing."
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Photo analysis is not configured yet.",
        },
        { status: 500 }
      );
    }

    const formData =
      await request.formData();

    const files = formData
      .getAll("images")
      .filter(
        (item): item is File =>
          item instanceof File
      );

    if (files.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Select at least one recipe photo.",
        },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        {
          success: false,
          error:
            `Select no more than ${MAX_FILES} photos at once.`,
        },
        { status: 400 }
      );
    }

    let totalSize = 0;

    for (const file of files) {
      if (
        !SUPPORTED_IMAGE_TYPES.has(
          file.type
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              `${file.name} is not a supported image format.`,
          },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          {
            success: false,
            error:
              `${file.name} is larger than 8 MB.`,
          },
          { status: 400 }
        );
      }

      totalSize += file.size;
    }

    if (
      totalSize > MAX_TOTAL_SIZE
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The selected images exceed the 24 MB total upload limit.",
        },
        { status: 400 }
      );
    }

    const imageInputs = await Promise.all(
      files.map(async (file) => {
        const bytes =
          await file.arrayBuffer();

        const base64 =
          Buffer.from(bytes).toString(
            "base64"
          );

        return {
          type: "input_image",
          image_url:
            `data:${file.type};base64,${base64}`,
          detail: "high",
        };
      })
    );

    const prompt = [
      "Analyze all attached images as pages belonging to one recipe.",
      "The images may be cookbook pages, screenshots, recipe cards, handwritten notes, or multiple pages of the same recipe.",
      "Read the images in the order provided and merge repeated or split content into one coherent recipe.",
      "Preserve ingredient quantities, units, temperatures, times, yields, and culinary wording exactly when they are legible.",
      "Keep each ingredient as one complete string.",
      "Keep each instruction step as one complete string.",
      "Do not invent missing ingredients, quantities, temperatures, times, or instructions.",
      "If text is uncertain or cut off, include a short explanation in reviewNotes instead of guessing.",
      "Exclude headers, footers, advertisements, navigation text, page numbers, nutrition tables, unrelated captions, and publisher boilerplate.",
      "Use an empty string or empty array when information is not visible.",
      "Set confidence from 0 to 100 based on legibility and completeness of the recipe extraction.",
    ].join(" ");

    const openAIResponse =
      await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            Authorization:
              `Bearer ${apiKey}`,
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",

            input: [
              {
                role: "user",
                content: [
                  {
                    type: "input_text",
                    text: prompt,
                  },
                  ...imageInputs,
                ],
              },
            ],

            text: {
              format: {
                type: "json_schema",
                name: "recipe_photo_analysis",
                strict: true,

                schema: {
                  type: "object",
                  additionalProperties:
                    false,

                  properties: {
                    title: {
                      type: "string",
                    },

                    description: {
                      type: "string",
                    },

                    ingredients: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },

                    steps: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },

                    confidence: {
                      type: "number",
                      minimum: 0,
                      maximum: 100,
                    },

                    reviewNotes: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },
                  },

                  required: [
                    "title",
                    "description",
                    "ingredients",
                    "steps",
                    "confidence",
                    "reviewNotes",
                  ],
                },
              },
            },
          }),
        }
      );

    const responseBody =
      (await openAIResponse.json()) as
        OpenAIResponse;

    if (!openAIResponse.ok) {
      console.error(
        "OpenAI photo analysis failed:",
        responseBody
      );

      return NextResponse.json(
        {
          success: false,
          error:
            responseBody.error?.message ||
            "Photo analysis failed.",
        },
        {
          status:
            openAIResponse.status,
        }
      );
    }

    if (
      responseBody.status ===
      "incomplete"
    ) {
      console.error(
        "OpenAI response incomplete:",
        responseBody
          .incomplete_details
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Photo analysis was incomplete. Try fewer or clearer photos.",
        },
        { status: 422 }
      );
    }

    const outputText =
      extractOutputText(
        responseBody
      );

    if (!outputText) {
      console.error(
        "OpenAI returned no recipe text:",
        responseBody
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "No recipe information could be extracted from these photos.",
        },
        { status: 422 }
      );
    }

    let parsedRecipe: unknown;

    try {
      parsedRecipe =
        JSON.parse(outputText);
    } catch (error) {
      console.error(
        "Failed to parse structured recipe:",
        error,
        outputText
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Modern Monsù received an unreadable analysis response.",
        },
        { status: 502 }
      );
    }

    const recipe =
      normalizeRecipe(parsedRecipe);

    recipe.confidence =
      calculateConfidence(recipe);

    if (
      recipe.ingredients.length ===
        0 &&
      recipe.steps.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Modern Monsù could not find a readable ingredient list or instructions in these photos.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      title: recipe.title,
      description:
        recipe.description,
      ingredients:
        recipe.ingredients,
      steps: recipe.steps,
      confidence:
        recipe.confidence,
      reviewNotes:
        recipe.reviewNotes,
      sourceType: "photo",
      fileCount: files.length,
    });
  } catch (error: unknown) {
    console.error(
      "Import photo route failed:",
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
          "Photo analysis failed.",
      },
      { status: 500 }
    );
  }
}

