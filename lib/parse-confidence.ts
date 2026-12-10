export type ParseConfidenceInput = {
  hasRecipeSchema: boolean;
  ingredientCount: number;
  stepCount: number;
};

export function calculateParseConfidence({
  hasRecipeSchema,
  ingredientCount,
  stepCount,
}: ParseConfidenceInput): number {
  if (!hasRecipeSchema) {
    return 0;
  }

  let score = 40;

  if (ingredientCount >= 5) {
    score += 30;
  } else if (ingredientCount > 0) {
    score += 15;
  }

  if (stepCount >= 3) {
    score += 30;
  } else if (stepCount > 0) {
    score += 15;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(score))
  );
}
