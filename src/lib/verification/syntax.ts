/**
 * Step 1: Email Syntax Validation (RFC 5322)
 */

export interface SyntaxResult {
  valid: boolean;
  reason?: string;
}

export function validateSyntax(email: string): SyntaxResult {
  if (!email || typeof email !== "string") {
    return { valid: false, reason: "Empty or invalid input" };
  }

  const trimmed = email.trim().toLowerCase();

  // Check total length (max 254 chars per RFC 5321)
  if (trimmed.length > 254) {
    return { valid: false, reason: "Email exceeds 254 characters" };
  }

  // Must have exactly one @
  const atIndex = trimmed.indexOf("@");
  if (atIndex === -1) {
    return { valid: false, reason: "Missing @ symbol" };
  }
  if (trimmed.indexOf("@", atIndex + 1) !== -1) {
    return { valid: false, reason: "Multiple @ symbols" };
  }

  const [localPart, domain] = trimmed.split("@");

  // Local part validation
  if (!localPart || localPart.length === 0) {
    return { valid: false, reason: "Empty local part" };
  }
  if (localPart.length > 64) {
    return { valid: false, reason: "Local part exceeds 64 characters" };
  }
  if (localPart.startsWith(".") || localPart.endsWith(".")) {
    return { valid: false, reason: "Local part starts or ends with dot" };
  }
  if (localPart.includes("..")) {
    return { valid: false, reason: "Local part contains consecutive dots" };
  }

  // Valid characters in local part: a-z, 0-9, ._%+-
  const localRegex = /^[a-z0-9._%+\-]+$/;
  if (!localRegex.test(localPart)) {
    return { valid: false, reason: "Invalid characters in local part" };
  }

  // Domain validation
  if (!domain || domain.length === 0) {
    return { valid: false, reason: "Empty domain" };
  }
  if (domain.length > 253) {
    return { valid: false, reason: "Domain exceeds 253 characters" };
  }
  if (domain.startsWith(".") || domain.endsWith(".")) {
    return { valid: false, reason: "Domain starts or ends with dot" };
  }
  if (domain.startsWith("-") || domain.endsWith("-")) {
    return { valid: false, reason: "Domain starts or ends with hyphen" };
  }
  if (domain.includes("..")) {
    return { valid: false, reason: "Domain contains consecutive dots" };
  }

  // Domain must have at least one dot (e.g., example.com)
  if (!domain.includes(".")) {
    return { valid: false, reason: "Domain must have at least one dot" };
  }

  // Domain labels validation
  const labels = domain.split(".");
  for (const label of labels) {
    if (label.length === 0) {
      return { valid: false, reason: "Empty domain label" };
    }
    if (label.length > 63) {
      return { valid: false, reason: "Domain label exceeds 63 characters" };
    }
    if (!/^[a-z0-9\-]+$/.test(label)) {
      return { valid: false, reason: "Invalid characters in domain" };
    }
  }

  // TLD must be at least 2 characters
  const tld = labels[labels.length - 1];
  if (tld.length < 2) {
    return { valid: false, reason: "TLD too short" };
  }

  // TLD should not be all numeric
  if (/^\d+$/.test(tld)) {
    return { valid: false, reason: "TLD cannot be all numbers" };
  }

  return { valid: true };
}
