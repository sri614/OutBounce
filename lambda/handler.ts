/**
 * AWS Lambda Handler for Email Verification
 *
 * IMPORTANT: This Lambda handles the non-SMTP verification steps.
 * SMTP verification (port 25) is BLOCKED on Lambda.
 *
 * For SMTP checks, you need either:
 * 1. An EC2 instance with port 25 open (recommended)
 * 2. A VPS (Hetzner, OVH) with port 25 open
 *
 * This Lambda runs: syntax → disposable → DNS/MX → role-based → typo → scoring
 */

import * as dns from "dns";

// ---- Types ----
interface VerifyEvent {
  action: "verify_single" | "verify_batch";
  emails?: string[];
  email?: string;
}

interface VerificationResult {
  email: string;
  result: "valid" | "invalid" | "disposable" | "catch_all" | "unknown" | "risky";
  confidence: number;
  subStatus: string | null;
  isFreeProvider: boolean;
  isRoleBased: boolean;
  isCatchAll: boolean;
  isDisposable: boolean;
  mxFound: boolean;
  mxRecord: string | null;
  smtpProvider: string | null;
  suggestion: string | null;
  verifiedAt: string;
}

// ---- Disposable Domains (subset — full list in main app) ----
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com",
  "throwaway.email", "yopmail.com", "trashmail.com", "fakeinbox.com",
  "dispostable.com", "sharklasers.com", "guerrillamailblock.com",
  "grr.la", "maildrop.cc", "temp-mail.org", "temp-mail.ru",
  "mohmal.com", "burnermail.io", "mailnesia.com", "spamgourmet.com",
]);

const ROLE_PREFIXES = new Set([
  "admin", "abuse", "billing", "contact", "help", "hostmaster", "info",
  "jobs", "legal", "marketing", "noreply", "no-reply", "office",
  "postmaster", "press", "sales", "security", "support", "webmaster",
]);

const FREE_PROVIDERS = new Set([
  "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com",
  "icloud.com", "protonmail.com", "proton.me", "live.com", "msn.com",
  "mail.com", "zoho.com", "yandex.com", "gmx.com",
]);

const TYPO_MAP: Record<string, string> = {
  "gmial.com": "gmail.com", "gmal.com": "gmail.com", "gmai.com": "gmail.com",
  "gamil.com": "gmail.com", "gnail.com": "gmail.com", "gmail.co": "gmail.com",
  "gmail.con": "gmail.com", "yaho.com": "yahoo.com", "yahoo.co": "yahoo.com",
  "hotmal.com": "hotmail.com", "hotmial.com": "hotmail.com",
  "outlok.com": "outlook.com", "outlook.co": "outlook.com",
};

// ---- Verification Steps ----

function validateSyntax(email: string): { valid: boolean; reason?: string } {
  if (!email || typeof email !== "string") return { valid: false, reason: "Empty" };
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length > 254) return { valid: false, reason: "Too long" };

  const atIdx = trimmed.indexOf("@");
  if (atIdx === -1) return { valid: false, reason: "No @" };
  if (trimmed.indexOf("@", atIdx + 1) !== -1) return { valid: false, reason: "Multiple @" };

  const [local, domain] = trimmed.split("@");
  if (!local || local.length > 64) return { valid: false, reason: "Bad local part" };
  if (!domain || !domain.includes(".")) return { valid: false, reason: "Bad domain" };
  if (!/^[a-z0-9._%+\-]+$/.test(local)) return { valid: false, reason: "Invalid chars" };

  const labels = domain.split(".");
  for (const label of labels) {
    if (!label || label.length > 63 || !/^[a-z0-9\-]+$/.test(label)) {
      return { valid: false, reason: "Invalid domain" };
    }
  }

  return { valid: true };
}

function checkDisposable(domain: string): boolean {
  return DISPOSABLE_DOMAINS.has(domain);
}

function checkRoleBased(local: string): boolean {
  return ROLE_PREFIXES.has(local);
}

function checkFreeProvider(domain: string): boolean {
  return FREE_PROVIDERS.has(domain);
}

function checkTypo(domain: string): string | null {
  return TYPO_MAP[domain] || null;
}

async function checkMx(domain: string): Promise<{
  found: boolean;
  records: Array<{ exchange: string; priority: number }>;
  provider: string | null;
}> {
  return new Promise((resolve) => {
    dns.resolveMx(domain, (err, records) => {
      if (err || !records || records.length === 0) {
        resolve({ found: false, records: [], provider: null });
        return;
      }

      const sorted = records.sort((a, b) => a.priority - b.priority);
      const primary = sorted[0].exchange.toLowerCase();

      let provider: string | null = null;
      if (primary.includes("google") || primary.includes("gmail")) provider = "Google";
      else if (primary.includes("outlook") || primary.includes("microsoft")) provider = "Microsoft";
      else if (primary.includes("yahoo")) provider = "Yahoo";
      else if (primary.includes("zoho")) provider = "Zoho";
      else if (primary.includes("protonmail") || primary.includes("proton")) provider = "ProtonMail";

      resolve({
        found: true,
        records: sorted.map((r) => ({ exchange: r.exchange, priority: r.priority })),
        provider,
      });
    });
  });
}

async function verifyEmail(email: string): Promise<VerificationResult> {
  const normalized = email.trim().toLowerCase();
  const [local, domain] = normalized.split("@");

  // Step 1: Syntax
  const syntax = validateSyntax(normalized);
  if (!syntax.valid) {
    return makeResult(normalized, "invalid", 100, syntax.reason || "syntax_error");
  }

  // Step 2: Disposable
  if (checkDisposable(domain)) {
    return makeResult(normalized, "disposable", 99, "disposable_domain", { isDisposable: true });
  }

  // Step 3: Role-based
  const isRoleBased = checkRoleBased(local);

  // Step 4: Free provider
  const isFreeProvider = checkFreeProvider(domain);

  // Step 5: Typo
  const typoSuggestion = checkTypo(domain);

  // Step 6: DNS/MX
  const mx = await checkMx(domain);

  if (!mx.found) {
    return makeResult(normalized, "invalid", 98, "no_mx_record", {
      isFreeProvider,
      isRoleBased,
      suggestion: typoSuggestion ? `${local}@${typoSuggestion}` : null,
    });
  }

  // Scoring (no SMTP available on Lambda)
  let confidence = 70;
  let result: VerificationResult["result"] = "valid";
  let subStatus: string | null = "smtp_not_checked";

  if (isRoleBased) {
    result = "risky";
    confidence = 55;
    subStatus = "role_based";
  } else if (typoSuggestion) {
    result = "risky";
    confidence = 40;
    subStatus = "possible_typo";
  } else if (isFreeProvider) {
    confidence = 65;
  }

  return makeResult(normalized, result, confidence, subStatus, {
    isFreeProvider,
    isRoleBased,
    mxFound: true,
    mxRecord: mx.records[0]?.exchange || null,
    smtpProvider: mx.provider,
    suggestion: typoSuggestion ? `${local}@${typoSuggestion}` : null,
  });
}

function makeResult(
  email: string,
  result: VerificationResult["result"],
  confidence: number,
  subStatus: string | null,
  overrides: Partial<VerificationResult> = {}
): VerificationResult {
  return {
    email,
    result,
    confidence,
    subStatus,
    isFreeProvider: false,
    isRoleBased: false,
    isCatchAll: false,
    isDisposable: false,
    mxFound: false,
    mxRecord: null,
    smtpProvider: null,
    suggestion: null,
    verifiedAt: new Date().toISOString(),
    ...overrides,
  };
}

// ---- Lambda Handler ----

export const handler = async (event: VerifyEvent) => {
  try {
    if (event.action === "verify_single" && event.email) {
      const result = await verifyEmail(event.email);
      return {
        statusCode: 200,
        body: JSON.stringify(result),
      };
    }

    if (event.action === "verify_batch" && event.emails) {
      const results = await Promise.all(
        event.emails.map((email) => verifyEmail(email))
      );
      return {
        statusCode: 200,
        body: JSON.stringify({ results }),
      };
    }

    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Invalid action. Use verify_single or verify_batch" }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error instanceof Error ? error.message : "Internal error",
      }),
    };
  }
};
