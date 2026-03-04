/**
 * Email Verification Pipeline (NeverBounce-style)
 *
 * Runs all verification steps in order:
 * 1. Syntax Validation (RFC 5322)
 * 2. Typo Detection (Levenshtein distance)
 * 3. Disposable Email Check (500+ domains)
 * 4. Role-Based Account Check
 * 5. Free Provider Check
 * 6. DNS/MX Record Lookup (DNS-over-HTTPS)
 * 7. SMTP Verification (port 25 — mailbox existence, full inbox, disabled account)
 * 8. Catch-All Detection
 * 9. Gmail/Outlook/Yahoo Accept-All Provider Detection
 * 10. Confidence Scoring
 */

import { validateSyntax } from "./syntax";
import { checkDisposable } from "./disposable";
import { checkDns, identifyProvider } from "./dns";
import { checkRoleBased } from "./role-based";
import { checkTypo } from "./typo";
import { checkSmtp } from "./smtp";
import { calculateScore } from "./scoring";
import { FREE_PROVIDERS } from "@/data/free-providers";
import type { VerificationOutput } from "@/types";
import type { SmtpDetailedStatus } from "./smtp";

export interface VerifyOptions {
  /** Whether to attempt SMTP verification (requires port 25 access). Default: true */
  enableSmtp?: boolean;
  /** Timeout for each email verification in ms. Default: 30000 */
  timeout?: number;
}

export async function verifyEmail(
  email: string,
  options: VerifyOptions = {}
): Promise<VerificationOutput> {
  const normalizedEmail = email.trim().toLowerCase();
  const { enableSmtp = true } = options;

  // Step 1: Syntax Validation
  const syntax = validateSyntax(normalizedEmail);
  if (!syntax.valid) {
    return makeResult(normalizedEmail, "invalid", 100, syntax.reason || "syntax_error");
  }

  // Step 2: Typo Detection
  const typo = checkTypo(normalizedEmail);

  // Step 3: Disposable Email Check
  const disposable = checkDisposable(normalizedEmail);
  if (disposable.isDisposable) {
    return makeResult(normalizedEmail, "disposable", 99, "disposable_domain", {
      isDisposable: true,
      suggestion: typo.suggestion,
    });
  }

  // Step 4: Role-Based Account Check
  const roleBased = checkRoleBased(normalizedEmail);

  // Step 5: Free Provider Check
  const domain = normalizedEmail.split("@")[1];
  const isFreeProvider = FREE_PROVIDERS.has(domain);

  // Step 6: DNS/MX Record Lookup
  const dns = await checkDns(normalizedEmail);

  if (!dns.mxFound && !dns.hasValidA) {
    return makeResult(normalizedEmail, "invalid", 98, "no_mx_record", {
      isFreeProvider,
      isRoleBased: roleBased.isRoleBased,
      suggestion: typo.suggestion,
    });
  }

  const smtpProvider = identifyProvider(dns.mxRecords);

  // Step 7 + 8: SMTP Verification + Catch-All Detection
  let smtpChecked = false;
  let smtpSuccess: boolean | null = null;
  let smtpCode: number | null = null;
  let isCatchAll = false;
  let detailedStatus: SmtpDetailedStatus | null = null;

  if (enableSmtp && dns.primaryMx) {
    smtpChecked = true;
    try {
      const smtp = await checkSmtp(normalizedEmail, dns.primaryMx);
      smtpSuccess = smtp.success;
      smtpCode = smtp.code;
      isCatchAll = smtp.isCatchAll;
      detailedStatus = smtp.detailedStatus;
    } catch (err) {
      console.error(`SMTP check failed for ${normalizedEmail}:`, err);
      smtpSuccess = null;
      smtpCode = null;
    }
  }

  // Step 9 + 10: Scoring with provider detection
  const score = calculateScore({
    syntaxValid: true,
    isDisposable: false,
    isRoleBased: roleBased.isRoleBased,
    isFreeProvider,
    mxFound: dns.mxFound,
    mxResolvesToIp: dns.hasValidA || dns.mxFound,
    smtpChecked,
    smtpSuccess,
    smtpCode,
    isCatchAll,
    hasTypo: typo.hasTypo,
    smtpProvider,
    detailedStatus,
  });

  return {
    email: normalizedEmail,
    result: score.result,
    confidence: score.confidence,
    subStatus: score.subStatus,
    isFreeProvider,
    isRoleBased: roleBased.isRoleBased,
    isCatchAll,
    isDisposable: false,
    mxFound: dns.mxFound,
    mxRecord: dns.primaryMx,
    smtpProvider,
    suggestion: typo.suggestion,
    verifiedAt: new Date().toISOString(),
  };
}

function makeResult(
  email: string,
  result: VerificationOutput["result"],
  confidence: number,
  subStatus: string | null,
  overrides: Partial<VerificationOutput> = {}
): VerificationOutput {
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

/**
 * Verify multiple emails in batch with concurrency control
 */
export async function verifyEmails(
  emails: string[],
  options: VerifyOptions = {},
  onProgress?: (processed: number, total: number) => void
): Promise<VerificationOutput[]> {
  const results: VerificationOutput[] = [];
  const total = emails.length;
  const batchSize = 5; // Lower concurrency for SMTP to avoid rate limiting

  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((email) => verifyEmail(email, options))
    );
    results.push(...batchResults);

    if (onProgress) {
      onProgress(Math.min(i + batchSize, total), total);
    }

    // Small delay between batches to avoid rate limiting
    if (i + batchSize < emails.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return results;
}
