/**
 * Step 5: Typo Detection & Suggestion
 * Checks for common domain typos and suggests corrections
 */

import {
  TYPO_MAPPINGS,
  WELL_KNOWN_DOMAINS,
  levenshteinDistance,
} from "@/data/typo-mappings";

export interface TypoResult {
  hasTypo: boolean;
  suggestion: string | null;
  originalDomain: string;
  suggestedDomain: string | null;
}

export function checkTypo(email: string): TypoResult {
  const parts = email.split("@");
  const localPart = parts[0];
  const domain = parts[1]?.toLowerCase();

  if (!domain) {
    return {
      hasTypo: false,
      suggestion: null,
      originalDomain: "",
      suggestedDomain: null,
    };
  }

  // Check direct mapping first (exact typo matches)
  if (TYPO_MAPPINGS[domain]) {
    const suggestedDomain = TYPO_MAPPINGS[domain];
    return {
      hasTypo: true,
      suggestion: `${localPart}@${suggestedDomain}`,
      originalDomain: domain,
      suggestedDomain,
    };
  }

  // Fuzzy matching using Levenshtein distance
  let bestMatch: string | null = null;
  let bestDistance = Infinity;

  for (const knownDomain of WELL_KNOWN_DOMAINS) {
    // Skip if the domain is already correct
    if (domain === knownDomain) {
      return {
        hasTypo: false,
        suggestion: null,
        originalDomain: domain,
        suggestedDomain: null,
      };
    }

    const distance = levenshteinDistance(domain, knownDomain);

    // Only suggest if distance is 1 or 2 (very close match)
    if (distance <= 2 && distance < bestDistance) {
      bestDistance = distance;
      bestMatch = knownDomain;
    }
  }

  if (bestMatch) {
    return {
      hasTypo: true,
      suggestion: `${localPart}@${bestMatch}`,
      originalDomain: domain,
      suggestedDomain: bestMatch,
    };
  }

  return {
    hasTypo: false,
    suggestion: null,
    originalDomain: domain,
    suggestedDomain: null,
  };
}
