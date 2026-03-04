/**
 * Step 7: Confidence Scoring
 * Aggregates all verification signals into a final confidence score (0-100)
 * Mirrors NeverBounce categories: Valid, Invalid, Disposable, Accept-All, Unknown, Risky
 *
 * Enhanced with:
 * - Gmail/Outlook/Yahoo accept-all provider detection
 * - Detailed SMTP message parsing (mailbox_full, account_disabled, etc.)
 */

import type { VerificationResult } from "@/types";
import type { SmtpDetailedStatus } from "./smtp";

/** Providers that always return SMTP 250 regardless of mailbox existence */
const ACCEPT_ALL_PROVIDERS = new Set(["Google", "Microsoft", "Yahoo"]);

export interface ScoringInput {
  syntaxValid: boolean;
  isDisposable: boolean;
  isRoleBased: boolean;
  isFreeProvider: boolean;
  mxFound: boolean;
  mxResolvesToIp: boolean;
  smtpChecked: boolean;
  smtpSuccess: boolean | null; // null if SMTP not checked
  smtpCode: number | null;
  isCatchAll: boolean;
  hasTypo: boolean;
  /** The SMTP provider identified from MX records (Google, Microsoft, Yahoo, etc.) */
  smtpProvider: string | null;
  /** Detailed status parsed from SMTP response message text */
  detailedStatus: SmtpDetailedStatus | null;
}

export interface ScoringOutput {
  result: VerificationResult;
  confidence: number;
  subStatus: string | null;
}

export function calculateScore(input: ScoringInput): ScoringOutput {
  // Syntax invalid → immediately invalid
  if (!input.syntaxValid) {
    return { result: "invalid", confidence: 100, subStatus: "syntax_error" };
  }

  // Disposable → immediately disposable
  if (input.isDisposable) {
    return { result: "disposable", confidence: 99, subStatus: "disposable_domain" };
  }

  // No MX records AND no A record → invalid domain
  if (!input.mxFound && !input.mxResolvesToIp) {
    return { result: "invalid", confidence: 98, subStatus: "no_mx_record" };
  }

  // MX found but doesn't resolve to IP
  if (input.mxFound && !input.mxResolvesToIp) {
    return { result: "invalid", confidence: 85, subStatus: "mx_no_resolve" };
  }

  // ---- SMTP was checked ----
  if (input.smtpChecked && input.smtpCode !== null) {

    // Check detailed status FIRST (parsed from message text, more specific than code)
    if (input.detailedStatus) {
      switch (input.detailedStatus) {
        case "mailbox_full":
          // Mailbox exists but is full — email will bounce
          return { result: "risky", confidence: 70, subStatus: "mailbox_full" };

        case "account_disabled":
          // Account exists but disabled — email will bounce
          return { result: "invalid", confidence: 95, subStatus: "account_disabled" };

        case "user_unknown":
          // Mailbox does not exist
          return { result: "invalid", confidence: 97, subStatus: "mailbox_not_found" };

        case "spam_blocked":
          // Our verification IP is blocked — can't determine validity
          return { result: "unknown", confidence: 35, subStatus: "spam_blocked" };

        case "rate_limited":
          // Server rate-limited us — can't determine validity
          return { result: "unknown", confidence: 40, subStatus: "rate_limited" };

        case "greylisted":
          // Greylisting even after retries — can't determine validity
          return { result: "unknown", confidence: 40, subStatus: "greylisting" };

        case "policy_rejection":
          // Policy rejection — can't determine validity
          return { result: "unknown", confidence: 35, subStatus: "policy_rejection" };
      }
    }

    // ---- Gmail/Outlook/Yahoo accept-all detection ----
    // These providers ALWAYS return 250 for ANY address (even fake ones).
    // We can't trust the SMTP result — mark as accept-all provider.
    if (input.smtpProvider && ACCEPT_ALL_PROVIDERS.has(input.smtpProvider)) {
      if (input.smtpSuccess) {
        let confidence = 65; // Lower than normal "valid" because we can't truly verify
        let subStatus = "accept_all_provider";

        if (input.isRoleBased) {
          return { result: "risky", confidence: 55, subStatus: "role_based_accept_all" };
        }
        if (input.hasTypo) {
          return { result: "risky", confidence: 45, subStatus: "possible_typo_accept_all" };
        }
        if (input.isFreeProvider) {
          confidence = 60;
          subStatus = "free_provider_accept_all";
        }

        // MX exists, provider is legitimate, but can't confirm individual mailbox
        return { result: "valid", confidence, subStatus };
      }
    }

    // Catch-all domain (non-Gmail/Outlook/Yahoo — real catch-all)
    if (input.isCatchAll) {
      let conf = 50;
      if (input.smtpSuccess) conf = 55;
      if (input.isRoleBased) conf = 40;
      return { result: "catch_all", confidence: conf, subStatus: "catch_all_domain" };
    }

    // SMTP 250/251 = mailbox exists (for non accept-all providers, this is reliable)
    if (input.smtpCode === 250 || input.smtpCode === 251) {
      let confidence = 97;
      let subStatus: string | null = null;

      if (input.isRoleBased) {
        return { result: "risky", confidence: 80, subStatus: "role_based_valid" };
      }
      if (input.hasTypo) {
        return { result: "risky", confidence: 75, subStatus: "possible_typo" };
      }
      if (input.isFreeProvider) confidence = 96;

      return { result: "valid", confidence, subStatus };
    }

    // SMTP 252 = can't verify, will attempt delivery
    if (input.smtpCode === 252) {
      return { result: "unknown", confidence: 45, subStatus: "cannot_verify" };
    }

    // SMTP 550/551/553 = mailbox not found (if detailedStatus didn't catch it above)
    if (input.smtpCode === 550 || input.smtpCode === 551 || input.smtpCode === 553) {
      return { result: "invalid", confidence: 97, subStatus: "mailbox_not_found" };
    }

    // SMTP 552/452 = storage full (if detailedStatus didn't catch it above)
    if (input.smtpCode === 552 || input.smtpCode === 452) {
      return { result: "risky", confidence: 70, subStatus: "mailbox_full" };
    }

    // SMTP 450/451 = temporary failure (greylisting, rate limit)
    if (input.smtpCode === 450 || input.smtpCode === 451) {
      return { result: "unknown", confidence: 40, subStatus: "greylisting" };
    }

    // SMTP 554 = transaction failed
    if (input.smtpCode === 554) {
      return { result: "unknown", confidence: 30, subStatus: "transaction_failed" };
    }

    // SMTP 5xx other = generally invalid
    if (input.smtpCode >= 500) {
      return { result: "invalid", confidence: 85, subStatus: `smtp_${input.smtpCode}` };
    }

    // SMTP 4xx other = temporary issue
    if (input.smtpCode >= 400) {
      return { result: "unknown", confidence: 35, subStatus: `smtp_${input.smtpCode}` };
    }
  }

  // ---- SMTP checked but connection failed (port blocked, timeout, etc.) ----
  if (input.smtpChecked && input.smtpCode === null) {
    if (input.mxFound) {
      if (input.isRoleBased) {
        return { result: "risky", confidence: 55, subStatus: "role_based_smtp_failed" };
      }
      return { result: "unknown", confidence: 50, subStatus: "smtp_connection_failed" };
    }
  }

  // ---- SMTP not checked (Lambda mode / fallback) ----
  if (!input.smtpChecked) {
    if (input.mxFound && input.mxResolvesToIp) {
      if (input.isRoleBased) {
        return { result: "risky", confidence: 55, subStatus: "role_based" };
      }
      if (input.hasTypo) {
        return { result: "risky", confidence: 40, subStatus: "possible_typo" };
      }
      // MX exists and resolves — likely valid but unconfirmed
      return { result: "valid", confidence: 70, subStatus: "smtp_not_checked" };
    }
  }

  // Default: unknown
  return { result: "unknown", confidence: 20, subStatus: "inconclusive" };
}
