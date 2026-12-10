export type CanonicalIngredientResolution = {
  observed: string;
  canonicalIngredient: string;
  normalizedCanonical: string;
  form: string[];
  qualifiers: string[];
  alternatives: string[];
  unresolved: boolean;
  issues: string[];
};

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function escapeRegExp(value: string) {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

export function normalizeCanonicalName(
  value: string
) {
  return normalizeWhitespace(
    value
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9À-ÿ]+/gi, " ")
  );
}

const leadingForms = [
  "cooked",
  "dried",
  "fresh",
  "ground",
  "raw shelled",
  "silken",
  "soft",
];

const leadingQualifiers = [
  "boneless, skinless",
  "cold unsalted",
  "extra virgin",
  "extra-virgin",
  "free-range",
  "full-fat",
  "higher-welfare",
  "large yellow",
  "low-sodium",
  "packed",
  "small",
  "medium",
  "large",
  "whole small",
];

const brandPatterns = [
  /^king arthur\b/i,
];

const explicitCanonicalAliases: Record<
  string,
  {
    canonical: string;
    form?: string[];
    qualifiers?: string[];
  }
> = {
  "garlic clove": {
    canonical: "garlic",
  },
  "onions": {
    canonical: "onion",
  },
  "zucchinis": {
    canonical: "zucchini",
  },
  "fresh ginger": {
    canonical: "ginger",
    form: ["fresh"],
  },
  "fresh lemon juice": {
    canonical: "lemon juice",
    form: ["fresh"],
  },
  "fresh lime juice": {
    canonical: "lime juice",
    form: ["fresh"],
  },
  "fresh parsley leaves": {
    canonical: "parsley",
    form: ["fresh"],
  },
  "ground cumin seeds": {
    canonical: "cumin seeds",
    form: ["ground"],
  },
  "cold unsalted butter": {
    canonical: "butter",
    qualifiers: ["cold", "unsalted"],
  },
  "free-range egg yolks": {
    canonical: "egg yolks",
    qualifiers: ["free-range"],
  },
  "higher-welfare pancetta": {
    canonical: "pancetta",
    qualifiers: ["higher-welfare"],
  },
  "lukewarm water": {
    canonical: "water",
    qualifiers: ["lukewarm"],
  },
  "packed light brown sugar": {
    canonical: "light brown sugar",
    qualifiers: ["packed"],
  },
  "raw shelled pumpkin seeds": {
    canonical: "pumpkin seeds",
    form: ["raw"],
    qualifiers: ["shelled"],
  },
  "whole small chickens": {
    canonical: "chicken",
    form: ["whole"],
    qualifiers: ["small"],
  },
  "extra virgin olive oil": {
    canonical: "olive oil",
    qualifiers: ["extra virgin"],
  },
  "extra-virgin olive oil": {
    canonical: "olive oil",
    qualifiers: ["extra virgin"],
  },
};

function splitAlternatives(value: string) {
  return value
    .split(/\s+or\s+/i)
    .map((part) => normalizeWhitespace(part))
    .filter(Boolean);
}

function looksCompound(value: string) {
  return /\s+and\s+/i.test(value);
}

function hasEmbeddedMeasurement(value: string) {
  return /\b\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?\s*(?:g|kg|oz|lb|ml|l|teaspoons?|tablespoons?|tsp|tbsp|cups?|cans?)\b/i.test(
    value
  );
}

function isBranded(value: string) {
  return brandPatterns.some((pattern) =>
    pattern.test(value)
  );
}

export function resolveCanonicalIngredient(
  observedValue: string
): CanonicalIngredientResolution {
  const observed =
    normalizeWhitespace(observedValue);

  const issues: string[] = [];
  const forms: string[] = [];
  const qualifiers: string[] = [];

  if (!observed) {
    return {
      observed,
      canonicalIngredient: "",
      normalizedCanonical: "",
      form: [],
      qualifiers: [],
      alternatives: [],
      unresolved: true,
      issues: ["empty ingredient"],
    };
  }

  if (looksCompound(observed)) {
    return {
      observed,
      canonicalIngredient: observed,
      normalizedCanonical:
        normalizeCanonicalName(observed),
      form: [],
      qualifiers: [],
      alternatives: [],
      unresolved: true,
      issues: [
        "compound ingredient phrase requires splitting",
      ],
    };
  }

  const alternatives =
    splitAlternatives(observed);

  if (alternatives.length > 1) {
    return {
      observed,
      canonicalIngredient: alternatives[0],
      normalizedCanonical:
        normalizeCanonicalName(
          alternatives[0]
        ),
      form: [],
      qualifiers: [],
      alternatives: alternatives.slice(1),
      unresolved: true,
      issues: [
        "ingredient contains alternatives requiring independent resolution",
      ],
    };
  }

  if (isBranded(observed)) {
    return {
      observed,
      canonicalIngredient: observed,
      normalizedCanonical:
        normalizeCanonicalName(observed),
      form: [],
      qualifiers: [],
      alternatives: [],
      unresolved: true,
      issues: [
        "branded ingredient requires generic canonical mapping",
      ],
    };
  }

  if (observed.includes("/")) {
    return {
      observed,
      canonicalIngredient: observed,
      normalizedCanonical:
        normalizeCanonicalName(observed),
      form: [],
      qualifiers: [],
      alternatives: [],
      unresolved: true,
      issues: [
        "slash-delimited ingredient name requires review",
      ],
    };
  }

  const lowerObserved =
    observed.toLowerCase();

  const explicit =
    explicitCanonicalAliases[lowerObserved];

  if (explicit) {
    return {
      observed,
      canonicalIngredient:
        explicit.canonical,
      normalizedCanonical:
        normalizeCanonicalName(
          explicit.canonical
        ),
      form: explicit.form ?? [],
      qualifiers:
        explicit.qualifiers ?? [],
      alternatives: [],
      unresolved: false,
      issues: [],
    };
  }

  let candidate = observed;

  for (const qualifier of leadingQualifiers) {
    const pattern = new RegExp(
      `^${escapeRegExp(qualifier)}\\s+`,
      "i"
    );

    if (pattern.test(candidate)) {
      qualifiers.push(
        qualifier === "extra-virgin"
          ? "extra virgin"
          : qualifier
      );

      candidate = candidate
        .replace(pattern, "")
        .trim();

      break;
    }
  }

  for (const form of leadingForms) {
    const pattern = new RegExp(
      `^${escapeRegExp(form)}\\s+`,
      "i"
    );

    if (pattern.test(candidate)) {
      forms.push(form);

      candidate = candidate
        .replace(pattern, "")
        .trim();

      break;
    }
  }

  if (hasEmbeddedMeasurement(candidate)) {
    issues.push(
      "ingredient name still contains measurement data"
    );
  }

  if (!candidate) {
    issues.push(
      "canonical ingredient was empty after normalization"
    );
  }

  return {
    observed,
    canonicalIngredient: candidate,
    normalizedCanonical:
      normalizeCanonicalName(candidate),
    form: forms,
    qualifiers,
    alternatives: [],
    unresolved: issues.length > 0,
    issues,
  };
}
