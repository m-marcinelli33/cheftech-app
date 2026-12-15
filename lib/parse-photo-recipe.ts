export type ParsedPhotoRecipe = {
  title: string;
  ingredients: string[];
  steps: string[];
  warnings: string[];
  originalText: string;
};

const instructionStart =
  /^(break|cut|place|process|transfer|stir|combine|mix|spread|coat|heat|cook|bake|roast|fry|saute|sauté|remove|drain|season|serve|preheat|bring|add|whisk|fold|pour|turn)\b/i;

const suspiciousMeasurement =
  /%|(?:^|\s)RAS\b|(?:^|\s)<a\b|(?:^|\s)\* inch\b|^\d+,\s*cup\b/i;

function joinWrappedLines(lines: string[]): string {
  let text = "";

  for (const line of lines) {
    const next = line.trim();
    if (!next) continue;

    if (!text) {
      text = next;
      continue;
    }

    if (/-$/.test(text) && /^[a-z]/.test(next)) {
      text = text.slice(0, -1) + next;
    } else {
      text += " " + next;
    }
  }

  return text.replace(/\s+/g, " ").trim();
}

function splitCookingSteps(text: string): string[] {
  const sentences =
    text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [];

  const cleaned = sentences
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  if (cleaned.length === 0) return [];

  const steps: string[] = [];
  let current: string[] = [];

  const newStep =
    /^(Transfer|Spread|Heat|Remove|Serve|Meanwhile|Next)\b/i;

  for (const sentence of cleaned) {
    if (newStep.test(sentence) && current.length > 0) {
      steps.push(current.join(" "));
      current = [];
    }

    current.push(sentence);
  }

  if (current.length > 0) {
    steps.push(current.join(" "));
  }

  return steps;
}

export function parsePhotoRecipe(
  rawText: string
): ParsedPhotoRecipe {
  const originalText = rawText ?? "";

  const lines = originalText
    .split(/\r\n|\n|\r/)
    .map((line) => line.trim());

  const warnings: string[] = [];
  const ingredients: string[] = [];
  const instructionLines: string[] = [];
  const titleLines: string[] = [];

  let section: "title" | "ingredients" | "instructions" =
    "title";

  let pendingIngredient = "";

  function flushIngredient() {
    if (!pendingIngredient) return;

    const ingredient = pendingIngredient.trim();

    if (suspiciousMeasurement.test(ingredient)) {
      warnings.push(
        `Verify measurement against photo: ${ingredient}`
      );
    }

    ingredients.push(ingredient);
    pendingIngredient = "";
  }

  for (const line of lines) {
    if (!line) {
      if (section === "ingredients") {
        flushIngredient();
      }
      continue;
    }

    if (/^ingredients\s*:?\s*$/i.test(line)) {
      section = "ingredients";
      continue;
    }

    if (/^(instructions|directions|method|preparation)\s*:?\s*$/i.test(line)) {
      flushIngredient();
      section = "instructions";
      continue;
    }

    if (section === "title") {
      titleLines.push(line);
      continue;
    }

    if (section === "ingredients") {
      if (instructionStart.test(line) && ingredients.length >= 3) {
        flushIngredient();
        section = "instructions";
        instructionLines.push(line);
        continue;
      }

      if (/^[a-z]{1,3}$/i.test(line)) {
        warnings.push(`Unrecognized OCR fragment: ${line}`);
        continue;
      }

      if (/^(than|to slightly less than)\b/i.test(line) && pendingIngredient) {
        pendingIngredient = joinWrappedLines([
          pendingIngredient,
          line,
        ]);
      } else {
        flushIngredient();
        pendingIngredient = line;
      }

      continue;
    }

    instructionLines.push(line);
  }

  flushIngredient();

  const title =
    joinWrappedLines(titleLines) || "Untitled Recipe";

  const paragraphs: string[][] = [];
  let paragraph: string[] = [];

  for (const line of instructionLines) {
    if (!line) {
      if (paragraph.length > 0) {
        paragraphs.push(paragraph);
        paragraph = [];
      }
    } else {
      paragraph.push(line);
    }
  }

  if (paragraph.length > 0) {
    paragraphs.push(paragraph);
  }

  const steps = splitCookingSteps(
    joinWrappedLines(instructionLines)
  );

  if (ingredients.length === 0) {
    warnings.push("No ingredients confidently identified.");
  }

  if (steps.length === 0) {
    warnings.push("No cooking instructions confidently identified.");
  }

  return {
    title,
    ingredients,
    steps,
    warnings,
    originalText,
  };
}